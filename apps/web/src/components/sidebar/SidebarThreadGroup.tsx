import { useAtomValue } from "@effect/atom-react";
import { scopedThreadKey, scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import {
  threadGroupPullRequestCount,
  threadGroups,
} from "@t3tools/client-runtime/state/thread-groups";
import { canSnooze } from "@t3tools/client-runtime/state/thread-settled";
import {
  hasUnseenCompletion,
  resolveThreadListRowStatus,
  type ThreadListStatus,
} from "@t3tools/client-runtime/state/thread-status";
import type { TimestampFormat } from "@t3tools/contracts/settings";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import * as Schema from "effect/Schema";
import { useEffect, useLayoutEffect, useState } from "react";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { observeResize } from "~/lib/observeResize";
import { allReachableShellsLiveAtom } from "../../state/shell";
import { useUiStateStore } from "../../uiStateStore";
import {
  pickSnoozePreset,
  resolveSnoozePresets,
  snoozeWakeLabel,
  type SnoozePreset,
} from "../Sidebar.snooze";
import { requestCustomSnooze } from "../customSnoozeDialogStore";
import type { ProjectIconColor, ScopedProjectRef, ThreadGroup } from "@t3tools/contracts";
import { T, useGT, useMessages } from "gt-react";
import {
  AlarmClockOffIcon,
  ClockIcon,
  ChevronDownIcon,
  CircleCheckIcon,
  EllipsisIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  SquarePenIcon,
  Undo2Icon,
  UngroupIcon,
} from "~/classicIcons";
import { cn } from "~/lib/utils";
import { textDirection } from "~/textDirection";
import { ThreadGroupIcon } from "../ProjectFavicon";
import { projectIconTintClassName } from "../../projectIconColors";
import {
  animateSidebarLayoutChanges,
  initialPinnedGroupIds,
  resolveThreadLastVisitedAt,
  type SidebarGroupEntry,
  type SidebarSection,
  type ThreadGroupDestination,
} from "../Sidebar.logic";
import {
  INBOX_ATTENTION_STATUSES,
  InboxRowMark,
  SIDEBAR_GROUP_DRAG_OFFSET,
  SIDEBAR_SORTABLE_DRAG_DISABLED,
  SIDEBAR_SORTABLE_DRAG_ENABLED,
  TopStatusIcon,
  resolveThreadStatusPresentation,
} from "./SidebarThreadRow";
import { isListedUnread, isMarkedUnread, useUnreadExpiredBefore } from "./unreadExpiry";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
  MenuSub,
  MenuSubTrigger,
  MenuSubPopup,
  MenuItemDetail,
} from "../ui/menu";

type Thread = EnvironmentThreadShell;
interface Outline {
  readonly id: string;
  readonly group: ThreadGroup;
  /** The threads under the heading, in order. Its actions, mark and count cover all of them. */
  readonly members: readonly Thread[];
  /** The Settled page lists only some of the group's loaded settled threads. */
  readonly partial: boolean;
  readonly section: SidebarSection;
  readonly active: boolean;
  readonly collapsed: boolean;
  readonly sharedWakeAt: string | null;
}

// Lower is more urgent. A status left out, like offline, leaves the heading its count.
const HEADING_STATUS_RANK: Partial<Record<ThreadListStatus, number>> = {
  input: 0,
  approval: 1,
  action: 2,
  request: 2,
  limited: 2,
  failed: 3,
  preparing: 4,
  working: 4,
  waiting: 5,
};
const UNREAD_DONE_RANK = 6;

/** The status of the member whose row status is most urgent, or null when none has one. */
function resolveHeadingStatus(
  members: readonly Thread[],
  localLastVisitedAtById: Readonly<Record<string, string>>,
  unreadExpiredBefore: number,
) {
  let best: { status: ThreadListStatus; unread: boolean; goal: boolean; rank: number } | null =
    null;
  for (const thread of members) {
    const lastVisitedAt = resolveThreadLastVisitedAt(
      thread.lastVisitedAt,
      localLastVisitedAtById[scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id))],
    );
    const row = { ...thread, lastVisitedAt };
    const status = resolveThreadListRowStatus(row);
    const completedAt = row.latestRun?.completedAt;
    const unread =
      status === "ready" &&
      hasUnseenCompletion(row) &&
      (isMarkedUnread(lastVisitedAt, completedAt) ||
        isListedUnread(completedAt, unreadExpiredBefore));
    const rank =
      status === "ready" ? (unread ? UNREAD_DONE_RANK : undefined) : HEADING_STATUS_RANK[status];
    if (rank !== undefined && (best === null || rank < best.rank)) {
      best = { status, unread, goal: thread.goal?.status === "active", rank };
    }
  }
  return best;
}

function headingMarkKind(status: ThreadListStatus | undefined) {
  if (status === "ready") return "unread";
  if (status === "failed") return "failed";
  return status !== undefined && INBOX_ATTENTION_STATUSES.has(status) ? "needs" : "quiet";
}

/** The mark of the closed Groups heading: the most urgent state of the threads it hides. */
export function SidebarGroupsMark(props: { threads: readonly Thread[] }) {
  const gt = useGT();
  const localLastVisitedAtById = useUiStateStore((state) => state.threadLastVisitedAtById);
  const heading = resolveHeadingStatus(
    props.threads,
    localLastVisitedAtById,
    useUnreadExpiredBefore(),
  );
  const status = heading ? resolveThreadStatusPresentation(gt, { ...heading, woke: false }) : null;
  if (heading === null || status === null) return null;
  return (
    <>
      <span className="ms-1.5 inline-flex w-2.5 items-center justify-center">
        <InboxRowMark
          kind={headingMarkKind(heading.status)}
          activity={heading.status === "waiting" ? "waiting" : "working"}
          label={undefined}
        />
      </span>
      <span className="sr-only">{status.label}</span>
    </>
  );
}

/** The group of a heading's row id. Undefined for a thread row. */
export const outlineGroupId = (rowId: string) => /^group:[a-z]+:(.+)$/.exec(rowId)?.[1];
/** The section a heading's row id lists in. */
export const outlineSection = (rowId: string) => /^group:([a-z]+):/.exec(rowId)?.[1];

// Snoozed and Settled hold threads set aside, so their groups start collapsed.
const startsCollapsed = (section: SidebarSection) => section === "snoozed" || section === "settled";

// A saved key is a group toggled away from how its section starts. Pinned and Active cannot
// list the same group together, so sharing the bare group id preserves the state across
// pin/unpin and keeps existing saved entries working. Parked shelves keep section-scoped keys
// so toggling there never collapses or expands the same group above the viewport.
function collapseKey(section: SidebarSection, groupId: string) {
  return startsCollapsed(section) ? `${section}:${groupId}` : groupId;
}

const threadKeyOf = (thread: Thread) =>
  scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id));

const COLLAPSED_GROUPS_KEY = "t3code:sidebar:collapsed-groups";
const CollapsedGroupIds = Schema.Array(Schema.String);
const MAX_COLLAPSED_GROUPS = 200;
const NO_COLLAPSED_GROUPS: ReadonlyArray<string> = [];

const PINNED_GROUPS_KEY = "classic:sidebar:pinned-groups";
const PinnedGroupIds = Schema.NullOr(Schema.Array(Schema.String));
const MAX_PINNED_GROUPS = 200;

/**
 * The ids of the groups pinned as groups, in their order. This browser keeps them; a server knows
 * thread pins only. Until the first save they follow `initialPinnedGroupIds`.
 */
export function useSidebarPinnedGroups(threads: readonly Thread[], now: string) {
  const [stored, setStored] = useLocalStorage<
    ReadonlyArray<string> | null,
    ReadonlyArray<string> | null
  >(PINNED_GROUPS_KEY, null, PinnedGroupIds);
  const shellsLive = useAtomValue(allReachableShellsLiveAtom);
  const pinnedGroupIds = stored ?? initialPinnedGroupIds(threads, now);
  const setPinnedGroupIds = (ids: readonly string[]) => setStored(ids.slice(0, MAX_PINNED_GROUPS));
  const unsaved = stored === null && shellsLive ? pinnedGroupIds : null;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- saves the pinned groups derived from older thread pins once every machine has listed its threads
  useEffect(() => {
    if (unsaved !== null) setPinnedGroupIds(unsaved);
  }, [setPinnedGroupIds, unsaved]);
  return { pinnedGroupIds, setPinnedGroupIds };
}

/**
 * The sidebar's group outlines and the collapse state they depend on. This is a hook so that
 * its maps are frozen for the sidebar: a map built in the sidebar's render and read on both
 * sides of a hook call stops the compiler from caching the drag callbacks.
 */
export function useSidebarOutlines(input: {
  /** The pinned groups and the others, in order. */
  readonly pinnedGroups: readonly SidebarGroupEntry<Thread>[];
  readonly groups: readonly SidebarGroupEntry<Thread>[];
  /** Sections that gather their own threads into groups. */
  readonly sections: ReadonlyArray<readonly [SidebarSection, readonly Thread[]]>;
  readonly routeKey: string | null;
  /** Every thread key the sections list, in order. */
  readonly threadKeys: readonly string[];
  /** Every loaded settled thread, to tell a group the Settled page shows in part. */
  readonly settledThreads: readonly Thread[];
  /** Every loaded thread, so a heading finds its group's icon in a closed section. */
  readonly loadedThreads: readonly Thread[];
}) {
  const { routeKey, threadKeys } = input;
  const [stored, setStored] = useLocalStorage(
    COLLAPSED_GROUPS_KEY,
    NO_COLLAPSED_GROUPS,
    CollapsedGroupIds,
  );
  // The open thread keeps its row, so folding a group that lists no other would hide nothing. Such a
  // group reads as open, and its heading does nothing.
  const listsOnlyRoute = (members: readonly Thread[]) =>
    members.length === 1 && threadKeyOf(members[0]!) === routeKey;
  const toggleGroup = ({ section, group, members }: Outline) => {
    if (listsOnlyRoute(members)) return;
    const key = collapseKey(section, group.id);
    // The list can hide a group's threads, so ids it does not show stay saved. The cap bounds storage.
    setStored((ids) =>
      ids.includes(key)
        ? ids.filter((id) => id !== key)
        : [...ids, key].slice(-MAX_COLLAPSED_GROUPS),
    );
  };

  const toggled = new Set(stored);
  const settledGroups = threadGroups(input.settledThreads);
  // A group's icon lives on its members; the first that has one shows in every section.
  const groupIcons = new Map<string, NonNullable<ThreadGroup["icon"]>>();
  for (const thread of input.loadedThreads) {
    if (thread.group?.icon && !groupIcons.has(thread.group.id))
      groupIcons.set(thread.group.id, thread.group.icon);
  }
  const outlineOf = (
    section: SidebarSection,
    { group, members }: SidebarGroupEntry<Thread>,
  ): Outline => {
    const icon = groupIcons.get(group.id);
    const wakeAt = members[0]!.snoozedUntil;
    return {
      id: `group:${section}:${group.id}`,
      group: icon ? { ...group, icon } : group,
      section,
      members,
      partial: section === "settled" && (settledGroups.get(group.id)?.length ?? 0) > members.length,
      active: routeKey !== null && members.some((thread) => threadKeyOf(thread) === routeKey),
      collapsed:
        toggled.has(collapseKey(section, group.id)) !== startsCollapsed(section) &&
        !listsOnlyRoute(members),
      sharedWakeAt:
        section === "snoozed" && members.every((thread) => thread.snoozedUntil === wakeAt)
          ? (wakeAt ?? null)
          : null,
    };
  };
  const pinnedOutlines = input.pinnedGroups.map((entry) => outlineOf("pinned", entry));
  const activeOutlines = input.groups.map((entry) => outlineOf("active", entry));
  const listed = [
    ...pinnedOutlines,
    ...activeOutlines,
    ...input.sections.flatMap(([section, threads]) =>
      [...threadGroups(threads).values()].map((members) =>
        outlineOf(section, { group: members[0]!.group!, members }),
      ),
    ),
  ];
  const outlines = new Map(
    listed.flatMap((outline) =>
      outline.members.map((thread) => [threadKeyOf(thread), outline] as const),
    ),
  );
  return {
    /** By the key of each thread listed under a heading. */
    outlines,
    pinnedOutlines,
    activeOutlines,
    /** By heading row id. */
    groupOutlines: new Map(listed.map((outline) => [outline.id, outline])),
    /** By group id. A group with rows in two sections has two outlines; either names it. */
    groupOutlinesByGroup: new Map(listed.map((outline) => [outline.group.id, outline])),
    toggleGroup,
    // A collapsed group still shows the open thread's row, so settling it finds the thread after it.
    orderedThreadKeys: threadKeys.filter(
      (key) => key === routeKey || !outlines.get(key)?.collapsed,
    ),
  };
}

export function SidebarThreadGroup(props: {
  outline: Outline;
  canEdit: boolean;
  canSettle: boolean;
  canPin: boolean;
  /** Pins the group, or unpins it in Pinned. */
  onPin: (outlineId: string) => void;
  /** Dragging the heading moves the group. */
  draggable: boolean;
  /** The drag left the list, so the heading stays in place. */
  contextDrag: boolean;
  onToggle: () => void;
  onSettle: () => void;
  timestampFormat: TimestampFormat;
  snoozeNow: string;
  onSnooze: (choice: Pick<SnoozePreset, "snoozedUntil">) => void;
  onWake: () => void;
  onEdit: (action: "rename" | "dissolve") => void;
  /** Read when the menu opens: the projects and machines a new thread in the group can start in. */
  newThreadDestinations: () => readonly ThreadGroupDestination[];
  onNewThread: (projectRef: ScopedProjectRef) => void;
  tint: ProjectIconColor | undefined;
  /** Compact rows hang from a branching line; the default rows are only set in. */
  branches: boolean;
}) {
  const gt = useGT();
  const { group, active, collapsed, members, id, section } = props.outline;
  const settled = section === "settled";
  const snoozed = section === "snoozed";
  // Pinning promotes snoozed and settled threads, so those sections do not offer it.
  const pinnable = !settled && !snoozed;
  const m = useMessages();
  const [presets, setPresets] = useState<readonly SnoozePreset[]>([]);
  const [destinations, setDestinations] = useState<readonly ThreadGroupDestination[]>([]);
  const { environmentId } = members[0]!;
  const [menuOpen, setMenuOpen] = useState(false);
  // Right click opens the menu at the pointer; the ⋯ button opens it under the button.
  const [menuPoint, setMenuPoint] = useState<{ x: number; y: number } | null>(null);
  const prepareMenu = () => {
    setDestinations(props.newThreadDestinations());
    if (!snoozed)
      setPresets(resolveSnoozePresets(new Date(), props.timestampFormat, environmentId, m));
  };
  const sharedWake = props.outline.sharedWakeAt
    ? snoozeWakeLabel(props.outline.sharedWakeAt, { now: props.snoozeNow }, m)
    : null;
  const localLastVisitedAtById = useUiStateStore((state) => state.threadLastVisitedAtById);
  const unreadExpiredBefore = useUnreadExpiredBefore();
  // An open group leaves an unread mark to the row that shows it.
  const memberStatus = resolveHeadingStatus(members, localLastVisitedAtById, unreadExpiredBefore);
  const headingStatus = collapsed || memberStatus?.unread !== true ? memberStatus : null;
  const status = headingStatus
    ? resolveThreadStatusPresentation(gt, { ...headingStatus, woke: false })
    : null;
  // Default rows show their own state, so only a folded group shows one beside its count.
  const showsMark = !props.branches && collapsed && status !== null;
  const markStatus = showsMark ? headingStatus?.status : undefined;
  const pullRequestCount = threadGroupPullRequestCount(members);
  const pullRequestLabel = `${pullRequestCount}${props.outline.partial ? "+" : ""}`;
  const { listeners, node, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled: props.draggable ? SIDEBAR_SORTABLE_DRAG_ENABLED : SIDEBAR_SORTABLE_DRAG_DISABLED,
    animateLayoutChanges: animateSidebarLayoutChanges,
  });
  const [cutOffName, setCutOffName] = useState<string | null>(null);
  const dragging = isDragging && !props.contextDrag;
  const offset = dragging ? (transform?.y ?? 0) : null;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- publishes the lifted heading's offset to its member rows, so they move in the same frame
  useLayoutEffect(() => {
    const keys = new Set(
      members.map((t) => scopedThreadKey(scopeThreadRef(t.environmentId, t.id))),
    );
    for (
      let row = node.current?.nextElementSibling;
      row instanceof HTMLElement && keys.has(row.dataset.threadItem ?? "");
      row = row.nextElementSibling
    ) {
      if (offset === null) row.style.removeProperty(SIDEBAR_GROUP_DRAG_OFFSET);
      else row.style.setProperty(SIDEBAR_GROUP_DRAG_OFFSET, `${offset}px`);
    }
  }, [members, node, offset]);
  return (
    <li
      ref={setNodeRef}
      // The gap above is padding: the drag preview sums row heights and ignores margins.
      className={cn(
        "group/thread-group relative flex shrink-0 list-none items-center",
        props.branches ? "h-10 pt-1" : "h-9",
        props.tint &&
          cn(
            "isolate before:absolute before:inset-x-0 before:bottom-0 before:-z-10 before:rounded-t-md",
            props.branches ? "before:top-1" : "before:top-0",
            collapsed && "before:rounded-b-md",
            projectIconTintClassName(props.tint),
          ),
        dragging &&
          "z-20 rounded-md bg-sidebar text-sidebar-foreground shadow-sm ring-1 ring-inset ring-sidebar-foreground/15",
      )}
      style={{
        transform: props.contextDrag ? undefined : CSS.Translate.toString(transform),
        transition,
        visibility: !dragging && transform?.scaleY === 0 ? "hidden" : undefined,
      }}
      // React bubbles events from the portaled menu here; only the heading's own DOM counts.
      onPointerDown={(event) => {
        if (event.currentTarget.contains(event.target as Node)) listeners?.onPointerDown?.(event);
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        if (!event.currentTarget.contains(event.target as Node)) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        // The keyboard menu key reports no pointer position.
        setMenuPoint(
          event.clientX === 0 && event.clientY === 0
            ? { x: bounds.left, y: bounds.bottom }
            : { x: event.clientX, y: event.clientY },
        );
        prepareMenu();
        setMenuOpen(true);
      }}
    >
      <button
        type="button"
        data-sidebar-row={id}
        data-sidebar-parent={`shelf:${section === "active" ? "groups" : section}`}
        aria-expanded={!collapsed}
        onClick={props.onToggle}
        className={cn(
          // The count ends where the rows' status icons end. A touch screen shows the menu button beside it.
          "flex h-full min-w-0 flex-1 cursor-pointer items-center rounded-md any-pointer-coarse:pe-9 text-left font-medium outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          props.branches ? "ps-1.5 pe-2.5" : "ps-2 pe-2",
          "gap-2 text-inbox-title hover:bg-sidebar-row-hover",
          active
            ? "text-sidebar-foreground"
            : "text-sidebar-foreground/75 hover:text-sidebar-foreground",
        )}
      >
        <span
          className={cn(
            "flex shrink-0 items-center justify-center",
            // The chevron takes the place of a row's mark, so names line up with row titles.
            props.branches ? "w-3" : "w-2.5",
          )}
        >
          <ChevronDownIcon
            className={cn("size-3 shrink-0 text-icon-muted", collapsed && "-rotate-90")}
          />
        </span>
        {group.icon ? <ThreadGroupIcon icon={group.icon} className="size-4 shrink-0" /> : null}
        <SharedTooltipTrigger
          render={
            <span
              ref={(name) => {
                if (name === null) return;
                return observeResize(name, () =>
                  setCutOffName(name.scrollWidth > name.clientWidth ? group.name : null),
                );
              }}
              className={"min-w-0 flex-1 truncate"}
              dir={textDirection(group.name)}
            />
          }
          label={group.name}
          align="start"
          disabled={cutOffName !== group.name || isDragging || menuOpen}
        >
          {group.name}
        </SharedTooltipTrigger>
        {sharedWake ? (
          <span className="flex shrink-0 items-center gap-1 text-xs font-normal text-info-foreground">
            <ClockIcon className="size-3" />
            {sharedWake}
          </span>
        ) : null}
        {pullRequestCount > 0 ? (
          <span className="sr-only">{gt`Pull requests: ${{ count: pullRequestLabel }}`}</span>
        ) : null}
        <span
          className={cn(
            "flex min-w-3 items-center gap-1 text-xs font-normal text-secondary-label tabular-nums",
            props.branches ? "justify-center" : "justify-end",
            // The menu button takes the count's place.
            "not-any-pointer-coarse:group-has-[[data-sidebar-action-for]:focus-visible]/thread-group:opacity-0 not-any-pointer-coarse:group-any-hover/thread-group:opacity-0",
            menuOpen && "not-any-pointer-coarse:opacity-0",
          )}
        >
          {showsMark ? members.length : null}
          {showsMark ? (
            <>
              <span className="flex w-2.5 shrink-0 items-center justify-center">
                <InboxRowMark
                  kind={headingMarkKind(markStatus)}
                  activity={markStatus === "waiting" ? "waiting" : "working"}
                  label={undefined}
                />
              </span>
              <span className="sr-only">{status.label}</span>
            </>
          ) : props.branches && status ? (
            <>
              <TopStatusIcon
                icon={status.icon}
                className={cn(
                  "size-3",
                  status.icon === "waiting" ? "text-info-foreground" : status.className,
                )}
              />
              <span className="sr-only">{status.label}</span>
            </>
          ) : (
            <>
              {members.length}
              {props.outline.partial ? "+" : null}
            </>
          )}
        </span>
      </button>
      <Menu
        open={menuOpen}
        onOpenChange={(open) => {
          if (open) {
            setMenuPoint(null);
            prepareMenu();
          }
          setMenuOpen(open);
        }}
      >
        {/* Sits over the count, which hides while this shows. The open menu takes the hover. */}
        <span
          className={cn(
            "absolute right-0.5 bottom-0 flex items-center opacity-0 group-any-hover/thread-group:opacity-100 has-[:focus-visible]:opacity-100 any-pointer-coarse:opacity-100 sm:right-1",
            props.branches ? "top-1" : "top-0",
            menuOpen && "opacity-100",
          )}
        >
          <MenuTrigger
            render={
              <Button
                data-sidebar-action-for={id}
                size="icon-xs"
                variant="ghost-muted"
                aria-label={gt`Group actions for ${{ name: group.name }}`}
              />
            }
          >
            <EllipsisIcon />
          </MenuTrigger>
        </span>
        <MenuPopup
          align={menuPoint ? "start" : "end"}
          {...(menuPoint
            ? {
                sideOffset: 0,
                anchor: {
                  getBoundingClientRect: () =>
                    DOMRect.fromRect({ x: menuPoint.x, y: menuPoint.y, width: 0, height: 0 }),
                },
              }
            : {})}
        >
          {destinations.length > 1 ? (
            <MenuSub>
              <MenuSubTrigger>
                <SquarePenIcon />
                <T>New thread in group</T>
              </MenuSubTrigger>
              <MenuSubPopup>
                {destinations.map(({ projectRef, projectLabel, environmentLabel }) => (
                  <MenuItem
                    key={`${projectRef.environmentId}:${projectRef.projectId}`}
                    onClick={() => props.onNewThread(projectRef)}
                  >
                    {projectLabel}
                    {environmentLabel ? <MenuItemDetail>{environmentLabel}</MenuItemDetail> : null}
                  </MenuItem>
                ))}
              </MenuSubPopup>
            </MenuSub>
          ) : (
            <MenuItem
              disabled={destinations.length === 0}
              onClick={() => {
                const [destination] = destinations;
                if (destination) props.onNewThread(destination.projectRef);
              }}
            >
              <SquarePenIcon />
              <T>New thread in group</T>
            </MenuItem>
          )}
          <MenuSeparator />
          {pinnable ? (
            <MenuItem disabled={!props.canPin} onClick={() => props.onPin(id)}>
              {section === "pinned" ? <PinOffIcon /> : <PinIcon />}
              {section === "pinned" ? <T>Unpin group</T> : <T>Pin group</T>}
            </MenuItem>
          ) : null}
          <MenuItem disabled={!props.canSettle} onClick={props.onSettle}>
            {settled ? <Undo2Icon /> : <CircleCheckIcon />}
            {settled ? <T>Reopen group</T> : <T>Settle group</T>}
          </MenuItem>
          {snoozed ? (
            <MenuItem disabled={!props.canSettle} onClick={props.onWake}>
              <AlarmClockOffIcon />
              <T>Wake group</T>
            </MenuItem>
          ) : (
            <MenuSub>
              <MenuSubTrigger
                disabled={
                  !props.canSettle || !members.every((t) => canSnooze(t, { now: props.snoozeNow }))
                }
              >
                <ClockIcon />
                <T>Snooze group</T>
              </MenuSubTrigger>
              <MenuSubPopup>
                {presets.map((preset) => (
                  <MenuItem
                    key={preset.id}
                    onClick={() => {
                      const choice = pickSnoozePreset(
                        presets,
                        preset.id,
                        props.timestampFormat,
                        environmentId,
                        m,
                      );
                      if (choice) props.onSnooze(choice);
                    }}
                  >
                    {preset.label}
                    <MenuItemDetail>{preset.whenLabel}</MenuItemDetail>
                  </MenuItem>
                ))}
                {presets.length ? <MenuSeparator /> : null}
                <MenuItem
                  onClick={async () => {
                    const choice = await requestCustomSnooze();
                    if (choice) props.onSnooze(choice);
                  }}
                >
                  <T>Custom…</T>
                </MenuItem>
              </MenuSubPopup>
            </MenuSub>
          )}
          <MenuSeparator />
          <MenuItem disabled={!props.canEdit} onClick={() => props.onEdit("rename")}>
            <PencilIcon />
            <T>Edit group</T>
          </MenuItem>
          <MenuItem disabled={!props.canEdit} onClick={() => props.onEdit("dissolve")}>
            <UngroupIcon />
            <T>Ungroup threads</T>
          </MenuItem>
        </MenuPopup>
      </Menu>
    </li>
  );
}
