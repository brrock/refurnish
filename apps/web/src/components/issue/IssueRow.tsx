import type { EnvironmentIssueEntry } from "@t3tools/client-runtime/issue-list";
import { T } from "gt-react";
import { MessageSquareIcon } from "~/classicIcons";
import { memo } from "react";

import { cn } from "~/lib/utils";

import {
  PULL_REQUEST_PAGE_ROW_CLASS,
  PULL_REQUEST_ROW_CLASS,
  PULL_REQUEST_ROW_NUMBER_CLASS,
  PullRequestRowAuthor,
  PullRequestRowLines,
} from "../pullRequest/PullRequestListRow";
import {
  PullRequestActorAvatar,
  PullRequestLabelChip,
} from "../pullRequest/pullRequestPresentation";
import { IssueStateGlyph, issueTrackerPresentation } from "./issuePresentation";

export type IssueRowTarget = Pick<
  EnvironmentIssueEntry,
  "environmentId" | "projectId" | "tracker" | "host" | "scope" | "key" | "url"
>;

/** Whether an open issue is assigned to the signed-in account the tracker named. */
export function issueAssignedToViewer(
  entry: Pick<EnvironmentIssueEntry, "state" | "assignees">,
  viewer: string | null | undefined,
): boolean {
  const login = viewer?.trim().toLowerCase();
  if (!login || entry.state.category !== "open") return false;
  return entry.assignees.some((assignee) => assignee.login.toLowerCase() === login);
}

/**
 * The page row in the pull-request list's shape: state mark, then title and key over who, where
 * and labels. The right side says when it is assigned to you, or its state when that is more than
 * plainly open.
 */
function IssueRowImpl({
  entry,
  assignedToYou = false,
  selected,
  showScope,
  showTracker,
  environmentLabel,
  onSelect,
  onIntent,
}: {
  entry: EnvironmentIssueEntry;
  /** Assigned to the viewer, where the tracker said who the viewer is. */
  assignedToYou?: boolean;
  selected: boolean;
  /** Only when the list spans more than one scope, where the key alone is ambiguous. */
  showScope: boolean;
  /** Only when the list spans more than one tracker or host. */
  showTracker: boolean;
  /** Names the server this row was read from, where the list spans more than one. */
  environmentLabel?: string | undefined;
  onSelect: (entry: IssueRowTarget) => void;
  onIntent?: (entry: IssueRowTarget | null) => void;
}) {
  const tracker = issueTrackerPresentation(entry.tracker);
  const plainOpen =
    entry.state.category === "open" && entry.state.name.trim().toLowerCase() === "open";
  return (
    <div
      data-issue-row={assignedToYou ? "needs" : "quiet"}
      className={cn(
        "group/pr-row flex items-center rounded-lg transition-colors duration-(--duration-hover) [content-visibility:auto] [contain-intrinsic-block-size:56px]",
        // The browser anchors scrolling on the selected row; a write that moves it to the top
        // would drag the list there with it.
        selected
          ? "bg-fill-active [overflow-anchor:none] forced-colors:outline-2 forced-colors:outline-solid forced-colors:-outline-offset-2"
          : "hover:bg-fill-hover",
      )}
    >
      <button
        type="button"
        aria-current={selected ? "true" : undefined}
        onClick={() => onSelect(entry)}
        onPointerEnter={() => onIntent?.(entry)}
        onPointerLeave={(event) => {
          if (event.currentTarget !== document.activeElement) onIntent?.(null);
        }}
        onFocus={() => onIntent?.(entry)}
        onBlur={(event) => {
          if (!event.currentTarget.matches(":hover")) onIntent?.(null);
        }}
        className={cn(PULL_REQUEST_ROW_CLASS, PULL_REQUEST_PAGE_ROW_CLASS)}
      >
        <span className="mt-px inline-flex shrink-0 self-start">
          <IssueStateGlyph state={entry.state} />
        </span>
        <PullRequestRowLines
          layout="page"
          number={<span className={PULL_REQUEST_ROW_NUMBER_CLASS}>{entry.displayKey}</span>}
          title={entry.title}
          status={
            <>
              {entry.assignees.length > 0 ? (
                <span className="flex items-center -space-x-1">
                  {entry.assignees.slice(0, 3).map((assignee) => (
                    <PullRequestActorAvatar
                      key={assignee.login}
                      actor={assignee}
                      className="ring-1 ring-background"
                    />
                  ))}
                </span>
              ) : null}
              {entry.commentCount > 0 ? (
                <span className="inline-flex items-center gap-1 text-ink-muted tabular-nums">
                  <MessageSquareIcon aria-hidden className="size-3" />
                  {entry.commentCount}
                </span>
              ) : null}
            </>
          }
          meta={
            <>
              <PullRequestRowAuthor actor={entry.author} className="max-w-40" />
              {showTracker ? (
                <span className="inline-flex shrink-0">
                  <tracker.Icon aria-hidden className="size-3" />
                  <span className="sr-only">{tracker.providerName}</span>
                </span>
              ) : null}
              {showScope ? <span className="truncate">{entry.scope}</span> : null}
              {environmentLabel ? <span className="truncate">{environmentLabel}</span> : null}
              {entry.labels.length > 0 ? (
                <span className="hidden min-w-0 items-center gap-1 @min-[42.75rem]/issue-list:flex">
                  {entry.labels.slice(0, 3).map((label, index) => (
                    <PullRequestLabelChip key={label.name} label={label}>
                      {index === 2 && entry.labels.length > 3 ? (
                        <span className="shrink-0">+{entry.labels.length - 3}</span>
                      ) : null}
                    </PullRequestLabelChip>
                  ))}
                </span>
              ) : null}
            </>
          }
          metaStatus={
            assignedToYou ? (
              <span className="truncate text-ink">
                <T>Assigned to you</T>
              </span>
            ) : plainOpen ? null : (
              <span className="truncate">{entry.state.name}</span>
            )
          }
          updatedAt={entry.updatedAt}
        />
      </button>
    </div>
  );
}

export const IssueRow = memo(IssueRowImpl);
