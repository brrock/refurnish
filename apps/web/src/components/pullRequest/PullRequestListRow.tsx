import type {
  PullRequestActor,
  PullRequestMergeability,
  PullRequestState,
} from "@t3tools/contracts";
import type { ReactNode } from "react";

import { cn } from "~/lib/utils";
import { textDirection } from "~/textDirection";
import { RelativeTime } from "~/components/RelativeTime";

import { MiddleTruncate } from "../ui/middle-truncate";
import {
  PullRequestActorAvatar,
  PullRequestConflictGlyph,
  PullRequestStateGlyph,
} from "./pullRequestPresentation";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

export const PULL_REQUEST_ROW_CLASS =
  "group/pr-row flex w-full items-center gap-2 rounded-md py-1 pr-1 text-left";

export const PULL_REQUEST_PAGE_ROW_CLASS =
  "min-w-0 flex-1 cursor-pointer rounded-lg px-3 py-2.5 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring";

export const PULL_REQUEST_ROW_NUMBER_CLASS =
  "shrink-0 font-mono text-xs tabular-nums text-muted-foreground";

export function PullRequestRowGlyph({
  state,
  isDraft,
  mergeability,
  baseBranch,
  below,
  className,
}: {
  state: PullRequestState;
  isDraft: boolean;
  mergeability?: PullRequestMergeability | undefined;
  baseBranch?: string | undefined;
  below?: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("flex w-4 shrink-0 flex-col items-center gap-0.5", className)}>
      <span className="relative inline-flex">
        <PullRequestStateGlyph state={state} isDraft={isDraft} />
        {/* Offset the wrapper to keep the badge-sized tooltip trigger anchored. This frontend's
            triangle has no fill of its own, so the disc behind it keeps the state mark from
            showing through. */}
        <span className="absolute -right-1.5 -bottom-1.5 inline-flex rounded-full bg-background p-px empty:hidden">
          <PullRequestConflictGlyph
            state={state}
            isDraft={isDraft}
            {...(mergeability === undefined ? {} : { mergeability })}
            {...(baseBranch === undefined ? {} : { baseBranch })}
            className="size-3"
          />
        </span>
      </span>
      {below ? <span className="inline-flex text-2xs">{below}</span> : null}
    </span>
  );
}

export function PullRequestRowLines({
  number,
  title,
  status,
  signals,
  meta,
  metaStatus,
  updatedAt,
  layout = "panel",
}: {
  number: ReactNode;
  title: string;
  status?: ReactNode;
  signals?: ReactNode;
  meta?: ReactNode;
  /** Right of a page row's second line, before the time: what the item is waiting on. */
  metaStatus?: ReactNode;
  updatedAt?: string | null | undefined;
  /** Page rows read title first with the number after it; narrow panels lead with the number. */
  layout?: "panel" | "page";
}) {
  const page = layout === "page";
  return (
    <span className="min-w-0 flex-1">
      <span
        className={cn(
          "flex min-w-0 items-center gap-1.5",
          // A narrow list gives the title its own line or two; the number and counts follow it.
          page &&
            "@max-md/issue-list:flex-wrap @max-md/issue-list:gap-y-0.5 @max-md/pr-list:flex-wrap @max-md/pr-list:gap-y-0.5",
        )}
      >
        {page ? null : number}
        <span
          className={cn(
            "min-w-0 truncate",
            page
              ? "text-body text-ink @max-md/issue-list:w-full @max-md/issue-list:line-clamp-2 @max-md/issue-list:whitespace-normal @max-md/issue-list:wrap-anywhere @max-md/pr-list:w-full @max-md/pr-list:line-clamp-2 @max-md/pr-list:whitespace-normal @max-md/pr-list:wrap-anywhere"
              : "text-sm",
          )}
          dir={textDirection(title)}
        >
          {title}
        </span>
        {page ? number : null}
        {signals ? (
          <span className="flex shrink-0 items-center gap-1 text-2xs">{signals}</span>
        ) : null}
        {status ? (
          <span
            className={cn("ml-auto flex shrink-0 items-center gap-1.5 text-2xs", page && "pl-2")}
          >
            {status}
          </span>
        ) : null}
      </span>
      <span
        className={cn(
          "flex min-w-0 items-center gap-1.5 overflow-hidden",
          // The status keeps its words: when both do not fit, it takes a line of its own.
          page
            ? "mt-0.5 flex-wrap gap-x-3 gap-y-0.5 text-xs text-ink-muted"
            : "text-2xs text-muted-foreground",
        )}
      >
        {page ? (
          <span className="flex min-w-0 flex-1 basis-40 items-center gap-1.5 overflow-hidden">
            {meta}
          </span>
        ) : (
          meta
        )}
        {metaStatus || updatedAt ? (
          <span
            className={cn(
              "ml-auto flex shrink-0 items-center whitespace-nowrap",
              page && "max-w-full min-w-0 gap-2",
              // A list beside a panel always gives the status its own line, from the title's edge.
              page &&
                metaStatus &&
                "@max-2xl/issue-list:basis-full @max-2xl/issue-list:justify-between @max-2xl/pr-list:basis-full @max-2xl/pr-list:justify-between",
            )}
          >
            {metaStatus}
            {updatedAt ? (
              <span
                className={cn(
                  "shrink-0 tabular-nums",
                  // A row that needs the viewer shows its action here while hovered or focused.
                  page &&
                    "min-w-14 text-right group-has-[[data-pull-request-need-action]]/pr-row:group-focus-within/pr-row:invisible group-has-[[data-pull-request-need-action]]/pr-row:group-hover/pr-row:invisible",
                )}
              >
                <RelativeTime timestamp={updatedAt} />
              </span>
            ) : null}
          </span>
        ) : null}
      </span>
    </span>
  );
}

export function PullRequestRowAuthor({
  actor,
  className,
  labelClassName,
}: {
  actor: PullRequestActor | null;
  className?: string;
  labelClassName?: string;
}) {
  const login = actor?.login ?? "ghost";
  return (
    <SharedTooltipTrigger
      render={<span className={cn("inline-flex min-w-0 items-center gap-1", className)} />}
      label={actor?.name && actor.name !== login ? `${actor.name} (@${login})` : login}
    >
      <PullRequestActorAvatar actor={actor} className="size-3.5" />
      <span className={cn("truncate", labelClassName)}>{login}</span>
    </SharedTooltipTrigger>
  );
}

export function PullRequestRowBranches({ head, base }: { head: string; base: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1 font-mono">
      {/* Cap-aligned so the mono branches sit on the sans author's baseline. */}
      <MiddleTruncate value={head} variant="cap-aligned" />
      <span className="shrink-0 [text-box:trim-both_cap_alphabetic]">→</span>
      <MiddleTruncate value={base} variant="cap-aligned" className="max-w-[45%] shrink-0" />
    </span>
  );
}
