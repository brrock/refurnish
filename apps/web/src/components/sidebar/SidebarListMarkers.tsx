import { CollapsibleSectionHeader } from "../ui/collapsible-section-header";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { type ReactNode, useLayoutEffect } from "react";
import { cn } from "~/lib/utils";
import {
  animateSidebarLayoutChanges,
  sidebarMarkerId,
  type SidebarListMarker,
} from "../Sidebar.logic";
import { SIDEBAR_SORTABLE_DRAG_DISABLED } from "./SidebarThreadRow";

function SortableSidebarMarker(props: {
  marker: SidebarListMarker;
  className?: string;
  children?: ReactNode;
  revealOverflow?: boolean;
  "data-testid"?: string;
}) {
  const { node, setNodeRef, transform, transition } = useSortable({
    id: sidebarMarkerId(props.marker),
    disabled: SIDEBAR_SORTABLE_DRAG_DISABLED,
    animateLayoutChanges: animateSidebarLayoutChanges,
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- keeps the projected drop box inside the scroll viewport as drag transforms move it
  useLayoutEffect(() => {
    if (props.revealOverflow && transform?.y !== undefined) {
      node.current?.firstElementChild?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [node, props.revealOverflow, transform?.y]);
  return (
    <li
      ref={setNodeRef}
      data-thread-selection-safe
      data-testid={props["data-testid"]}
      className={cn("list-none", props.className)}
      style={{
        transform: CSS.Translate.toString(transform),
        transition: props.marker.endsWith("-placeholder") ? "none" : transition,
        visibility: transform?.scaleY === 0 ? "hidden" : undefined,
      }}
    >
      {props.children}
    </li>
  );
}

export function SidebarSectionPlaceholder(props: {
  marker: "active-placeholder" | "settled-placeholder";
  label: string;
  showHint: boolean;
  isDropTarget: boolean;
}) {
  return (
    <SortableSidebarMarker
      marker={props.marker}
      data-testid={`sidebar-${props.marker}`}
      className="relative mx-0.5 -mb-px h-0"
      // Revealing on every drag scrolls the list out from under the pointer.
      revealOverflow={
        props.marker === "settled-placeholder" && props.showHint && props.isDropTarget
      }
    >
      {props.showHint ? (
        <div
          className={cn(
            "absolute inset-x-0 top-0 flex h-9 items-center justify-center rounded-md border border-dashed border-sidebar-border/80 bg-sidebar-foreground/[0.03] text-inbox-detail font-medium text-muted-foreground transition-colors",
            props.isDropTarget &&
              "border-primary/50 bg-sidebar-foreground/10 text-sidebar-foreground",
          )}
        >
          {props.label}
        </div>
      ) : null}
    </SortableSidebarMarker>
  );
}

export function SidebarDragBoundary(props: {
  marker: "pinned-header" | "pinned-divider";
  /** Leaves room between the sections and the rest. */
  gap?: boolean;
  /** Draws the line in that room; only while a row is carried, so no row moves. */
  divider?: boolean;
}) {
  return (
    <SortableSidebarMarker
      marker={props.marker}
      data-testid={`sidebar-${props.marker}`}
      className={cn(
        "pointer-events-none relative mx-2 -mb-px",
        props.gap ? "h-[calc(1rem+2px)]" : "h-0",
      )}
    >
      {props.marker === "pinned-divider" && (
        <span
          aria-hidden
          data-drag-boundary
          className={cn(
            "absolute inset-x-0 top-1/2 h-px -translate-y-1/2",
            props.divider && "bg-sidebar-border",
          )}
        />
      )}
    </SortableSidebarMarker>
  );
}

/** Unsent drafts: a heading and its rows as one block, since draft rows are never sorted. */
export function SidebarDraftsSection(props: {
  label: string;
  count: number;
  toggle: { expanded: boolean; onToggle: () => void };
  children: ReactNode;
}) {
  return (
    <SortableSidebarMarker marker="drafts" data-testid="sidebar-drafts" className="relative">
      <div className="mx-0.5 mb-px h-8">
        <CollapsibleSectionHeader
          data-sidebar-row="shelf:drafts"
          aria-label={`${props.label} ${props.count}`}
          onClick={props.toggle.onToggle}
          expanded={props.toggle.expanded}
          data-testid="sidebar-drafts-shelf-toggle"
        >
          {props.label}
          <span className="ms-1.5 inline-flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-sidebar-foreground/[0.07] px-1.5 text-3xs font-medium leading-none tabular-nums text-sidebar-muted-foreground">
            {props.count}
          </span>
        </CollapsibleSectionHeader>
      </div>
      <ul role="presentation" className="flex flex-col gap-px">
        {props.children}
      </ul>
    </SortableSidebarMarker>
  );
}

export function SidebarSectionHeader(props: {
  marker:
    | "pinned-header"
    | "groups-header"
    | "needs-header"
    | "done-header"
    | "working-header"
    | "idle-header"
    | "snoozed-header"
    | "settled-header";
  label: string;
  /** Shown beside the label so every section keeps its divider. */
  count: number;
  /** Shown after the count. */
  mark?: ReactNode;
  className?: string;
  dragging?: boolean;
  isDropTarget?: boolean;
  toggle: { expanded: boolean; onToggle: () => void };
}) {
  const shelf = props.marker.replace("-header", "");
  const tone = props.isDropTarget
    ? "accent"
    : props.dragging
      ? "emphasized"
      : props.marker === "needs-header"
        ? "warning"
        : props.marker === "done-header"
          ? "success"
          : props.marker === "working-header"
            ? "info"
            : "muted";
  const countClassName =
    props.marker === "needs-header"
      ? "bg-warning/15 text-warning-foreground"
      : props.marker === "done-header"
        ? "bg-success/15 text-success-foreground"
        : props.marker === "working-header"
          ? "bg-info/15 text-info-foreground"
          : "bg-sidebar-foreground/[0.07] text-sidebar-muted-foreground";
  return (
    <SortableSidebarMarker
      marker={props.marker}
      data-testid={`sidebar-${props.marker}`}
      className={cn(
        "relative mx-0.5 h-8",
        // The Pinned and Groups headings are also drag boundaries, which the drag preview measures
        // one pixel short. A pixel taller with the boundary's negative margin, they sit as the others do.
        (props.marker === "pinned-header" || props.marker === "groups-header") &&
          "-mb-px h-[calc(2rem+1px)]",
        props.className,
      )}
    >
      <CollapsibleSectionHeader
        data-sidebar-row={`shelf:${shelf}`}
        // A mark names its own state, so the content names the button.
        aria-label={props.mark ? undefined : `${props.label} ${props.count}`}
        onClick={props.toggle.onToggle}
        expanded={props.toggle.expanded}
        tone={tone}
        data-testid={`sidebar-${shelf}-shelf-toggle`}
      >
        {props.label}
        <span
          className={cn(
            "ms-1.5 inline-flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full px-1.5 text-3xs font-medium leading-none tabular-nums",
            countClassName,
          )}
        >
          {props.count}
        </span>
        {props.mark}
      </CollapsibleSectionHeader>
    </SortableSidebarMarker>
  );
}
