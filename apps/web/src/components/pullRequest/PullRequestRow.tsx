import type { PullRequestAction } from "@t3tools/contracts";
import { contextMenuSourceOf } from "../../contextMenuSource";
import { sourceControlClients } from "@t3tools/client-runtime/source-control-clients";
import { T, useMessages } from "gt-react";
import { EyeIcon, SearchIcon, type LucideIcon } from "~/classicIcons";
import { PullRequestChangeBreakdownStat } from "./PullRequestChangeBreakdownStat";
import { PullRequestStackPopover } from "./PullRequestStackPopover";
import {
  PullRequestNeedAction,
  PullRequestSpeedActions,
  type PullRequestSpeedActionResult,
} from "./PullRequestSpeedActions";
import { memo, type ReactNode, type RefCallback } from "react";

import type { MessageResolver } from "~/i18n/messages";
import { cn } from "~/lib/utils";
import { getSourceControlPresentationForKind } from "~/sourceControlPresentation";

import { PullRequestChecksPopover } from "./PullRequestChecksPopover";
import { pullRequestPanelReference } from "./usePullRequestDetail";
import type { EnvironmentPullRequestEntry, PullRequestNeed } from "./pullRequestList.logic";
import { openOnHostLabel, showPullRequestLinkContextMenu } from "./pullRequestLinkContextMenu";
import {
  PULL_REQUEST_PAGE_ROW_CLASS,
  PULL_REQUEST_ROW_CLASS,
  PULL_REQUEST_ROW_NUMBER_CLASS,
  PullRequestRowAuthor,
  PullRequestRowGlyph,
  PullRequestRowLines,
} from "./PullRequestListRow";
import { PullRequestPrivateMark } from "./PullRequestDetailLayout";
import type { PullRequestGlyphIcon } from "./pullRequestIcons";
import {
  PullRequestLabelChip,
  PullRequestReviewDecisionGlyph,
  pullRequestNeedReason,
  resolvePullRequestConflict,
  resolvePullRequestState,
} from "./pullRequestPresentation";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

// Rows measure the list, not themselves: a size container inside a content-visibility row crashes
// Chromium when the list resizes. A row's second line is 6.75rem narrower than the list.
const LABEL_SLOTS = [
  { overflow: "@min-[42.75rem]/pr-list:hidden" },
  { overflow: "@min-[54.75rem]/pr-list:hidden" },
  { overflow: "" },
] as const;

function PullRequestRowLabels({ labels }: { labels: EnvironmentPullRequestEntry["labels"] }) {
  if (labels.length === 0) return null;
  return (
    <span className="flex min-w-0 items-center gap-1">
      {LABEL_SLOTS.map((slot, index) => {
        const label = labels[index];
        if (!label) return null;
        const remaining = labels.length - index - 1;
        return (
          <PullRequestLabelChip
            key={label.name}
            label={label}
            className={
              index === 0
                ? ""
                : index === 1
                  ? "hidden @min-[42.75rem]/pr-list:inline-flex"
                  : "hidden @min-[54.75rem]/pr-list:inline-flex"
            }
          >
            {remaining > 0 ? (
              <span className={cn("shrink-0", slot.overflow)}>+{remaining}</span>
            ) : null}
          </PullRequestLabelChip>
        );
      })}
    </span>
  );
}

/**
 * The words of a row's status: why it needs the viewer when it does, otherwise the first thing it
 * waits on. Failing checks come first, then conflicts, requested changes, a draft, your review,
 * running checks, a missing review, and last ready or passing. `about` says which of the two
 * marks beside the words they belong to.
 */
function pullRequestRowStatusWords(
  entry: EnvironmentPullRequestEntry,
  need: PullRequestNeed | null,
  resolve: MessageResolver,
): {
  readonly words: ReactNode;
  readonly about?: "checks" | "review";
  readonly Icon?: LucideIcon | PullRequestGlyphIcon;
  readonly toneClassName?: string;
} | null {
  if (need !== null) {
    const words = pullRequestNeedReason(need, entry.baseBranch, resolve);
    if (need.kind === "review") return { words, about: "review" };
    if (need.kind === "merge" || need.checksFailing) return { words, about: "checks" };
    if (need.changesRequested) return { words, about: "review" };
    const conflict = resolvePullRequestConflict({ ...entry, isDraft: false }, resolve);
    return conflict
      ? { words, Icon: conflict.Icon, toneClassName: conflict.toneClassName }
      : { words };
  }
  if (entry.state !== "open") {
    return { words: resolvePullRequestState(entry, resolve).label };
  }
  if (entry.checksState === "failing") {
    return { words: <T>Checks failing</T>, about: "checks" };
  }
  // A draft's conflict outranks the draft here; the shared resolver hides it for other callers.
  const conflict = resolvePullRequestConflict({ ...entry, isDraft: false }, resolve);
  if (conflict) {
    return { words: conflict.label, Icon: conflict.Icon, toneClassName: conflict.toneClassName };
  }
  if (entry.reviewDecision === "changes-requested") {
    return { words: <T>Changes requested</T>, about: "review" };
  }
  if (entry.isDraft) return { words: resolvePullRequestState(entry, resolve).label };
  if (entry.viewerReviewRequested) return { words: <T>Your review</T>, about: "review" };
  if (entry.checksState === "pending") {
    return { words: <T>Checks running</T>, about: "checks" };
  }
  if (entry.reviewDecision === "review-required") {
    return { words: <T>Review required</T>, about: "review" };
  }
  if (entry.reviewDecision === "approved") {
    return entry.checksState === undefined
      ? { words: <T>Approved</T>, about: "review" }
      : { words: <T>Ready to merge</T>, about: "checks" };
  }
  return entry.checksState === undefined ? null : { words: <T>Checks passing</T>, about: "checks" };
}

/** Checks and review each keep their mark, and the one the words are about sits beside them. */
function PullRequestRowStatus({
  entry,
  need,
}: {
  entry: EnvironmentPullRequestEntry;
  need: PullRequestNeed | null;
}) {
  const resolve = useMessages();
  const status = pullRequestRowStatusWords(entry, need, resolve);
  const open = entry.state === "open";
  const words = status ? (
    <span
      className={cn(
        "truncate @max-2xl/pr-list:line-clamp-2 @max-2xl/pr-list:whitespace-normal",
        need !== null && "text-ink",
      )}
    >
      {status.words}
    </span>
  ) : null;
  const checks =
    open && entry.checksState !== undefined ? (
      <PullRequestChecksPopover
        checksState={entry.checksState}
        environmentId={entry.environmentId}
        reference={{
          ...pullRequestPanelReference({ ...entry, host: entry.host.toLowerCase() }),
          allowStale: false,
        }}
        {...(status?.about === "checks" ? { label: words } : {})}
      />
    ) : null;
  const review =
    open && entry.reviewDecision !== undefined ? (
      // Its words follow, so a screen reader needs them once.
      <span
        className="inline-flex shrink-0"
        aria-hidden={need === null && status?.about === "review"}
      >
        <PullRequestReviewDecisionGlyph decision={entry.reviewDecision} />
      </span>
    ) : status?.about === "review" ? (
      <EyeIcon aria-hidden className="size-3.5 shrink-0" />
    ) : null;
  if (status?.about === "checks" && checks !== null) {
    return (
      <span className="flex min-w-0 items-center gap-1.5">
        {review}
        {checks}
      </span>
    );
  }
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      {checks}
      {review}
      {status?.Icon ? (
        <status.Icon aria-hidden className={cn("size-3.5 shrink-0", status.toneClassName)} />
      ) : null}
      {words}
    </span>
  );
}

export type PullRequestRowTarget = Pick<
  EnvironmentPullRequestEntry,
  "environmentId" | "projectId" | "host" | "repository" | "number"
>;

function PullRequestRowImpl({
  entry,
  need,
  selected,
  showProjectTitle,
  showProvider,
  environmentLabel,
  matchedElsewhere,
  statsKey,
  statsRef,
  onSelect,
  onIntent,
  hostActions,
  onActed,
  closing = false,
  sweeping = false,
  onCloseSweepStart,
}: {
  entry: EnvironmentPullRequestEntry;
  /** Why it needs the viewer; its row says so in full and offers the action. */
  need: PullRequestNeed | null;
  selected: boolean;
  showProjectTitle: boolean;
  showProvider: boolean;
  environmentLabel?: string;
  matchedElsewhere?: boolean;
  /** Visibility key for deferred line-count reads. */
  statsKey?: string;
  statsRef?: RefCallback<HTMLDivElement>;
  onSelect: (entry: PullRequestRowTarget) => void;
  /** The row the pointer or focus rests on, or null when it leaves. */
  onIntent?: (entry: PullRequestRowTarget | null) => void;
  hostActions: ReadonlySet<PullRequestAction>;
  onActed: (result: PullRequestSpeedActionResult) => void;
  closing?: boolean;
  sweeping?: boolean;
  onCloseSweepStart?: (entry: EnvironmentPullRequestEntry, event: PointerEvent) => void;
}) {
  const m = useMessages();
  const { Icon, providerName, terminology } = getSourceControlPresentationForKind(entry.provider);
  const reference = {
    projectId: entry.projectId,
    host: entry.host,
    repository: entry.repository,
    number: entry.number,
  };
  return (
    <div
      ref={statsRef}
      data-pull-request-stats-key={statsKey}
      data-pull-request-key={statsKey}
      data-pull-request-row={need === null ? "quiet" : "needs"}
      className={cn(
        "group/pr-row relative flex items-center rounded-lg transition-colors duration-(--duration-hover) [content-visibility:auto] [contain-intrinsic-block-size:56px]",
        selected
          ? "bg-fill-active forced-colors:outline-2 forced-colors:outline-solid forced-colors:-outline-offset-2"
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
        <PullRequestRowGlyph
          state={entry.state}
          isDraft={entry.isDraft}
          mergeability={entry.mergeability}
          baseBranch={entry.baseBranch}
          className="mt-px self-start"
        />
        <PullRequestRowLines
          layout="page"
          number={
            <span
              className={PULL_REQUEST_ROW_NUMBER_CLASS}
              onContextMenu={(event) => {
                event.preventDefault();
                event.stopPropagation();
                void showPullRequestLinkContextMenu({
                  url: entry.url,
                  openLabel: openOnHostLabel(sourceControlClients.get(entry.provider), m),
                  position: { x: event.clientX, y: event.clientY },
                  source: contextMenuSourceOf(event),
                });
              }}
            >
              #{entry.number}
            </span>
          }
          title={entry.title}
          signals={
            entry.visibility === "private" ? (
              <PullRequestPrivateMark className="size-3 text-muted-foreground" />
            ) : null
          }
          status={
            <>
              {entry.stack ? (
                <PullRequestStackPopover
                  environmentId={entry.environmentId}
                  reference={reference}
                  membership={entry.stack}
                  onSelect={(target) =>
                    onSelect({ ...target, host: entry.host, environmentId: entry.environmentId })
                  }
                />
              ) : null}
              <PullRequestChangeBreakdownStat
                environmentId={entry.environmentId}
                reference={reference}
                additions={entry.additions}
                deletions={entry.deletions}
                className="font-mono"
              />
            </>
          }
          meta={
            <>
              {matchedElsewhere ? (
                <SharedTooltipTrigger
                  render={
                    <span className="flex min-w-6 items-center gap-1 overflow-hidden rounded-full border border-border/60 px-1 text-3xs" />
                  }
                  label={<T>Matched in the description</T>}
                >
                  <span className="sr-only">
                    <T>matched in the description</T>
                  </span>
                  <SearchIcon aria-hidden className="size-3 shrink-0" />
                  <span aria-hidden className="hidden truncate @min-[26.75rem]/pr-list:block">
                    <T>matched in the description</T>
                  </span>
                </SharedTooltipTrigger>
              ) : null}
              {showProvider ? (
                <SharedTooltipTrigger
                  render={<span className="inline-flex shrink-0" />}
                  label={providerName}
                >
                  <Icon aria-label={providerName} className="size-3" />
                </SharedTooltipTrigger>
              ) : null}
              <PullRequestRowAuthor
                actor={entry.author}
                className="min-w-3.5 max-w-40"
                labelClassName="sr-only @min-[26.75rem]/pr-list:not-sr-only @min-[26.75rem]/pr-list:truncate"
              />
              {showProjectTitle ? <span className="truncate">{entry.repository}</span> : null}
              {environmentLabel ? (
                <span className="min-w-0 max-w-32 truncate">{environmentLabel}</span>
              ) : null}
              <PullRequestRowLabels labels={entry.labels} />
            </>
          }
          metaStatus={<PullRequestRowStatus entry={entry} need={need} />}
          updatedAt={entry.updatedAt}
        />
      </button>
      {need !== null ? (
        <span
          data-pull-request-need-action
          className="absolute right-2 bottom-1.5 opacity-0 transition-opacity duration-(--duration-hover) group-hover/pr-row:opacity-100 group-focus-within/pr-row:opacity-100"
        >
          <PullRequestNeedAction
            entry={entry}
            kind={need.kind}
            hostActions={hostActions}
            terminology={terminology}
            onActed={onActed}
            onOpen={() => onSelect(entry)}
            busy={closing || sweeping}
          />
        </span>
      ) : null}
      {hostActions.size > 0 ? (
        <PullRequestSpeedActions
          entry={entry}
          hostActions={hostActions}
          terminology={terminology}
          onActed={onActed}
          closing={closing}
          sweeping={sweeping}
          {...(onCloseSweepStart ? { onCloseSweepStart } : {})}
        />
      ) : null}
    </div>
  );
}

export const PullRequestRow = memo(PullRequestRowImpl);
