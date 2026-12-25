import {
  isDefaultSidebarRowLayout as isDefaultSharedSidebarRowLayout,
  resolveSidebarRowLayout as resolveSharedSidebarRowLayout,
  storedSidebarRowLayout as storedSharedSidebarRowLayout,
  type SidebarRowLayout,
  type SidebarRowToken,
  type StoredSidebarRowLayout,
} from "@t3tools/client-runtime/thread-row-layout";
import { SIDEBAR_ROW_LINES } from "@t3tools/shared/sidebarRowLayout";

export * from "@t3tools/client-runtime/thread-row-layout";

/**
 * Only the default layout gets inbox rows: a title and a status or age, with a second line only
 * for an ask, an error or an unread reply. Everything else waits in the layout setting, and saved
 * layouts retain their original cards.
 */
export const DESKTOP_DEFAULT_STORED_LAYOUT: NonNullable<
  Parameters<typeof resolveSharedSidebarRowLayout>[1]
> = {
  top: ["title", "time"],
  middle: [],
  bottom: [],
  hidden: [
    "projectIcon",
    "projectName",
    "environment:wide",
    "branch:wide",
    "agents",
    "terminals",
    "subagents",
    "pullRequest",
    "issues",
  ],
};

// Older saved layouts can omit items. Keep their original fallback positions so a missing
// project name doesn't create a new line and a missing project icon doesn't disappear.
const savedCardDefaults: typeof DESKTOP_DEFAULT_STORED_LAYOUT = {
  top: ["projectIcon", "title", "time"],
  middle: [],
  bottom: ["environment:wide", "spacer", "terminals", "subagents", "pullRequest", "issues"],
  hidden: ["projectName", "branch:wide", "agents"],
};

export function resolveSidebarRowLayout(stored: StoredSidebarRowLayout): SidebarRowLayout {
  const saved = SIDEBAR_ROW_LINES.some((line) => (stored[line]?.length ?? 0) > 0);
  return resolveSharedSidebarRowLayout(
    stored,
    saved ? savedCardDefaults : DESKTOP_DEFAULT_STORED_LAYOUT,
  );
}

export function isDefaultSidebarRowLayout(layout: SidebarRowLayout) {
  return isDefaultSharedSidebarRowLayout(layout, DESKTOP_DEFAULT_STORED_LAYOUT);
}

export function storedSidebarRowLayout(layout: SidebarRowLayout): StoredSidebarRowLayout {
  return storedSharedSidebarRowLayout(layout, DESKTOP_DEFAULT_STORED_LAYOUT);
}

export const DEFAULT_SIDEBAR_ROW_LAYOUT = resolveSidebarRowLayout({});

// Rows ask on every render, and a layout object lives as long as its settings do.
const inboxStyleByLayout = new WeakMap<SidebarRowLayout, boolean>();

/** Only default rows use the compact inbox presentation. */
export function sidebarRowUsesInboxStyle(layout: SidebarRowLayout): boolean {
  let inbox = inboxStyleByLayout.get(layout);
  if (inbox === undefined) {
    inbox = isDefaultSidebarRowLayout(layout);
    inboxStyleByLayout.set(layout, inbox);
  }
  return inbox;
}

// Default rows are two lines: the title, then a muted line that truncates.
export const SIDEBAR_INBOX_ROW_HEIGHT_REM = (8 + 20 + 18 + 8) / 16;

const SHARED_TEXT_CLASS_NAME = "min-w-0 max-w-max basis-0 grow-[100]";

/**
 * Text items split a crowded line evenly and give back what they don't need, so a short branch
 * keeps its full width beside a long project name. Spacers get only what the text leaves over.
 */
export function sidebarRowItemFlexClassName(token: SidebarRowToken, titleStretches: boolean) {
  switch (token.id) {
    case "spacer":
      return "min-w-0 flex-1";
    case "title":
      // A crowded line still leaves the title a few characters.
      return titleStretches
        ? "min-w-12 basis-0 grow-[100]"
        : "min-w-12 max-w-max basis-0 grow-[100]";
    case "projectName":
      return SHARED_TEXT_CLASS_NAME;
    case "branch":
    case "environment":
      return token.form === "compact" ? "shrink-0" : SHARED_TEXT_CLASS_NAME;
    default:
      return "shrink-0";
  }
}
