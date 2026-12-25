import { toServerClock } from "@t3tools/client-runtime/clock";
import { threadKey } from "@t3tools/client-runtime/state/entities";
import type { ThreadStructureVisibleTurnItem } from "@t3tools/client-runtime/state/shell";
import { formatSubagentDisplayTitle } from "@t3tools/client-runtime/state/subagent-display";
import {
  promptTitle,
  waitingOnSubagentsLabel,
} from "@t3tools/client-runtime/state/subagentRuntime";
import type { ThreadCheckpointSummary } from "@t3tools/client-runtime/state/thread-checkpoints";
import { turnChanges } from "@t3tools/client-runtime/state/thread-repositories";
import { deriveThreadSubagentsOverview } from "@t3tools/client-runtime/state/thread-subagents";
import { isCompleteTurnItemRow } from "@t3tools/client-runtime/state/threads";
import { turnItemIsWorkspacePreparation } from "@t3tools/client-runtime/state/turn-item-presentation";
import { commandDisplayText } from "@t3tools/client-runtime/work-log/command-label";
import { formatDuration } from "@t3tools/shared/orchestrationTimingCopy";
import type { EnvironmentId, RunId } from "@t3tools/contracts";
import { msg, useGT, useMessages } from "gt-react";
import {
  ArrowDownIcon,
  BotIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  CircleAlertIcon,
  FileDiffIcon,
  MessageCircleQuestionMarkIcon,
  TerminalIcon,
  ShieldIcon,
  ActivityIcon,
  XIcon,
} from "~/classicIcons";
import {
  type ComponentProps,
  memo,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { tickTextContent } from "~/lib/tickTextContent";
import { projectedWorkEntry } from "~/session-logic";
import { useHiddenThreadKeys } from "~/state/entities";
import { textDirection } from "~/textDirection";
import { Button, InlineButton } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { Spinner } from "../ui/spinner";
import { approvalTitle, PendingApprovalCard } from "./TimelinePendingApprovalRow";
import { ThreadNow, type ThreadNowItem } from "./ThreadNow";
import { AgentElapsed } from "./AgentElapsed";
import type { BackgroundCommandOutputTarget } from "./backgroundWorkItem";
import { CommandOutputPanel, useCommandOutputStreaming } from "./CommandOutputPanel";
import type { ComposerBannerStackItem } from "./ComposerBannerStack";
import { ComposerPendingUserInputPanel } from "./ComposerPendingUserInputPanel";
import { type ComposerVoiceStep, ComposerVoiceStepFace } from "./ComposerSpeechButton";
import { ProviderInstanceIcon } from "./ProviderInstanceIcon";
import {
  ComposerThreadRequestView,
  ComposerThreadRequestIcon,
  composerThreadRequestLabel,
} from "./ComposerThreadRequest";
import { toSubagentElapsedInput } from "./threadSubagentsPanel.logic";
import { stepLabel } from "./turnDetailAnnouncement";
import type { ComposerLimitNotice } from "./UsageLimitRecoveryBanner";
import { ActivitySpinner, measurePill } from "./ComposerActivityPillParts";
import "./ComposerActivityPill.css";

export interface ComposerActivity {
  environmentId: EnvironmentId;
  agents: Parameters<typeof deriveThreadSubagentsOverview>[0] | null;
  runId: RunId | null;
  work: ThreadNowItem | null;
  attention: ThreadNowItem | null;
  startup: string | null;
  working: boolean;
  compacting: boolean;
  startedAt: string | null;
  completedAt: string | null;
  items: readonly ThreadStructureVisibleTurnItem[];
  workspaceRoot: string | undefined;
  checkpoints: readonly ThreadCheckpointSummary[];
  onAgents: () => void;
  onChanges: (() => void) | undefined;
  scroll: { summary: string | null; onClick: () => void } | null;
}

// Keyed by turn and label so a new tool burst always starts quietly.
function SustainedStep({ step, fallback }: { step: string; fallback: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- publish only steps that outlast the dwell time
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 1500);
    return () => window.clearTimeout(timer);
  }, []);
  return ready ? <span data-activity="step">{step}</span> : fallback;
}

function ActivityTime({ start, environmentId }: { start: number; environmentId: EnvironmentId }) {
  const m = useMessages();
  return (
    <span
      data-activity="elapsed"
      className="truncate text-muted-foreground tabular-nums"
      ref={tickTextContent((now) => {
        const duration = Math.max(
          0,
          Math.floor((toServerClock(environmentId, now) - start) / 1000),
        );
        return duration === 0 ? "0s" : formatDuration(duration * 1000, m);
      }, true)}
    />
  );
}

function Diff({ totals }: { totals: ReturnType<typeof turnChanges>["totals"] }) {
  return (
    <span className="flex shrink-0 gap-1 tabular-nums" dir="ltr">
      <span className="text-success">+{totals.additions}</span>
      <span className="text-destructive">−{totals.deletions}</span>
    </span>
  );
}

function BackgroundCommandOutput({
  environmentId,
  outputs,
  preview,
}: {
  environmentId: EnvironmentId;
  outputs: ReadonlyArray<BackgroundCommandOutputTarget>;
  preview: string;
}) {
  const gt = useGT();
  const m = useMessages();
  const streamsOutput = useCommandOutputStreaming(environmentId);
  const viewable = streamsOutput
    ? outputs
    : outputs.filter((entry) => entry.fallbackOutput !== null && entry.fallbackOutput.length > 0);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [outputOpen, setOutputOpen] = useState(true);
  const active =
    viewable.find((entry) => entry.taskId === selectedTaskId) ??
    viewable.findLast((entry) => entry.active) ??
    viewable.at(-1);

  if (!active) {
    return (
      <div data-activity="command">
        <code dir="ltr" className="truncate">
          {preview}
        </code>
      </div>
    );
  }

  const commandText = active.command ? commandDisplayText(active.command) : active.label;
  return (
    <div data-activity="bg-output-card">
      {viewable.length > 1 && (
        <div data-activity="bg-output-tabs" role="tablist" aria-label={gt`Background commands`}>
          {viewable.map((entry) => {
            const label = entry.command ? commandDisplayText(entry.command) : entry.label;
            const selected = entry.taskId === active.taskId;
            return (
              <button
                key={entry.taskId}
                type="button"
                role="tab"
                aria-selected={selected}
                data-selected={selected ? "true" : undefined}
                onClick={() => setSelectedTaskId(entry.taskId)}
              >
                <code dir="ltr" className="truncate">
                  {label}
                </code>
              </button>
            );
          })}
        </div>
      )}
      <div data-activity="bg-output-header">
        <span aria-hidden className="font-mono text-muted-foreground select-none">
          $
        </span>
        <SharedTooltipTrigger
          render={
            <code dir="ltr" className="min-w-0 flex-1 truncate select-text">
              {commandText}
            </code>
          }
          label={
            <code className="line-clamp-6 whitespace-pre-wrap wrap-anywhere">{commandText}</code>
          }
        />
        <button
          type="button"
          data-activity="bg-output-toggle"
          aria-expanded={outputOpen}
          onClick={() => setOutputOpen((value) => !value)}
        >
          <span>{outputOpen ? gt`Hide output` : gt`Output`}</span>
          <ChevronDownIcon
            aria-hidden
            className={outputOpen ? "rotate-180 transition-transform" : "transition-transform"}
          />
        </button>
      </div>
      {outputOpen && (
        <div role="region" aria-label={m(msg("Output"))} data-activity="bg-output-body">
          {streamsOutput ? (
            <CommandOutputPanel
              key={active.itemId}
              environmentId={environmentId}
              threadId={active.threadId}
              itemId={active.itemId}
              resizable="pill"
              emptyRunningLabel={gt`Waiting for output…`}
            />
          ) : (
            <div className="max-h-44 overflow-auto text-muted-foreground">
              {active.fallbackOutput}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** A delegated child's question, asked and answered in its parent's pill. */
export interface ComposerChildQuestion {
  key: string;
  title: string;
  index: number;
  count: number;
  onStep: (delta: 1 | -1) => void;
  onOpen: (event: React.MouseEvent) => void;
  panel: ComponentProps<typeof ComposerPendingUserInputPanel>;
}

/** Who is asking, how many children wait, and the way into the child. */
function ChildAsker({ asker }: { asker: ComposerChildQuestion }) {
  const gt = useGT();
  return (
    <div data-activity="asker">
      <BotIcon aria-hidden />
      <span className="truncate" dir={textDirection(asker.title)}>
        {asker.title}
      </span>
      {asker.count > 1 && (
        <span data-activity="stepper">
          <button
            type="button"
            aria-label={gt`Previous waiting question`}
            onClick={() => asker.onStep(-1)}
          >
            <ChevronLeftIcon aria-hidden className="rtl:rotate-180" />
          </button>
          <span className="tabular-nums" dir="ltr">
            {asker.index + 1}/{asker.count}
          </span>
          <button
            type="button"
            aria-label={gt`Next waiting question`}
            onClick={() => asker.onStep(1)}
          >
            <ChevronRightIcon aria-hidden className="rtl:rotate-180" />
          </button>
        </span>
      )}
      <InlineButton tone="muted" onClick={asker.onOpen}>{gt`Open question`}</InlineButton>
    </div>
  );
}

type Notice = ComposerBannerStackItem;

/** What the pill's face shows. Only one at a time; whatever loses it stays in the panel. */
export type ComposerPillFace =
  | { readonly kind: "request" | "voice" | "limit" | "child" | "activity" | "none" }
  | { readonly kind: "notice"; readonly notice: Notice };

function isAlert(notice: Notice): boolean {
  return notice.variant === "error" || notice.variant === "warning";
}

function noticeRank(notice: Notice): number {
  if (notice.variant === "error") return 0;
  if (notice.variant === "warning") return 1;
  return notice.live ? 2 : 3;
}

/** The machine's notices first, then the rest, each group in the order it was given. */
function inFixedOrder(notices: ReadonlyArray<Notice>): Notice[] {
  return [
    ...notices.filter((notice) => notice.group === "environment"),
    ...notices.filter((notice) => notice.group !== "environment"),
  ];
}

/**
 * The pill's one priority order: the thread's own question or approval, a voice step, a reached
 * usage limit, a server update or restart in progress, a held send, a waiting subagent's
 * question, read aloud, any other notice that needs you (errors, then warnings), then the
 * thread's working state, and last a passive fact on its own.
 */
export function composerPillFace(input: {
  readonly request: boolean;
  readonly voice: boolean;
  readonly limit: boolean;
  readonly notices: ReadonlyArray<Notice>;
  readonly child: boolean;
  readonly activity: boolean;
  readonly passive: Notice | null;
}): ComposerPillFace {
  const blocking = inFixedOrder(input.notices.filter((notice) => !notice.passive));
  const slot = (name: Notice["pillSlot"]) => blocking.find((notice) => notice.pillSlot === name);
  const other = blocking
    .filter((notice) => notice.pillSlot === undefined)
    .reduce<Notice | undefined>(
      (best, notice) =>
        best === undefined || noticeRank(notice) < noticeRank(best) ? notice : best,
      undefined,
    );
  const asNotice = (notice: Notice | null | undefined) =>
    notice ? ({ kind: "notice", notice } as const) : null;
  return (
    (input.request ? { kind: "request" } : null) ??
    (input.voice ? { kind: "voice" } : null) ??
    (input.limit ? { kind: "limit" } : null) ??
    asNotice(slot("update")) ??
    asNotice(slot("held-send")) ??
    (input.child ? { kind: "child" } : null) ??
    asNotice(slot("read-aloud")) ??
    asNotice(other) ??
    (input.activity ? { kind: "activity" } : null) ??
    asNotice(input.passive) ?? { kind: "none" }
  );
}

function plainText(notice: Notice): string {
  return [notice.title, notice.description]
    .filter((value): value is string => typeof value === "string" && value.length > 0)
    .join(". ");
}

/**
 * What screen readers hear about the composer's notices, whatever the pill shows: each warning
 * or error as an alert when it appears, and a toast-like notice politely. Mounted with the form,
 * so a notice is announced even while the composer menu hides the pill.
 */
export function ComposerNoticeAnnouncements({
  notices,
}: {
  readonly notices: ReadonlyArray<Notice>;
}) {
  return (
    <>
      <div className="sr-only">
        {inFixedOrder(notices.filter(isAlert)).map((notice) => (
          <div key={notice.id} role="alert">
            {plainText(notice)}
          </div>
        ))}
      </div>
      <div role="status" className="sr-only">
        {notices
          .filter((notice) => notice.announcement)
          .map((notice) => (
            <p key={notice.id}>{notice.announcement}</p>
          ))}
      </div>
    </>
  );
}

function NoticeIcon({ notice }: { notice: Notice }) {
  return (
    <span aria-hidden data-activity="notice-icon" data-variant={notice.variant}>
      {notice.icon}
    </span>
  );
}

/** A notice's own actions and its dismiss, as the pill's buttons. */
function NoticeControls({ notice }: { notice: Notice }) {
  const gt = useGT();
  if (!notice.actions && !notice.onDismiss) return null;
  return (
    <span data-activity="controls" data-notice-actions="">
      {notice.actions}
      {notice.onDismiss ? (
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={notice.dismissLabel ?? gt`Dismiss warning`}
          onClick={notice.onDismiss}
        >
          <XIcon />
        </Button>
      ) : null}
    </span>
  );
}

/**
 * A notice holding the pill: its label on the left, its actions as the pill's buttons, and a
 * toggle into the panel when it has more. The label is not a button, since a notice's title
 * or description can hold its own controls.
 */
function NoticeFace({
  notice,
  open,
  detail,
  onToggle,
}: {
  notice: Notice;
  open: boolean;
  detail: boolean;
  onToggle: () => void;
}) {
  const gt = useGT();
  return (
    <>
      {notice.leading ? <span data-activity="leading">{notice.leading}</span> : null}
      <span data-activity="main" data-notice-face="">
        {notice.leading ? null : <NoticeIcon notice={notice} />}
        <span data-activity="notice-label">
          <span className="truncate">{notice.title}</span>
          {/* Open, the panel above holds the full text. */}
          {notice.description && !open ? (
            <span className="truncate text-muted-foreground">{notice.description}</span>
          ) : null}
        </span>
      </span>
      <NoticeControls notice={notice} />
      {detail ? (
        <button
          type="button"
          data-activity="toggle"
          aria-expanded={open}
          aria-label={open ? gt`Hide details` : gt`Show details`}
          onPointerDown={(event) => event.preventDefault()}
          onClick={onToggle}
        >
          {open ? <ChevronDownIcon aria-hidden /> : <ChevronUpIcon aria-hidden />}
        </button>
      ) : null}
    </>
  );
}

/** A notice in the panel, behind whatever holds the pill, with everything it offers. */
function NoticeRow({ notice }: { notice: Notice }) {
  return (
    <div
      data-activity="notice"
      role={notice.toolbarLabel ? "toolbar" : undefined}
      aria-label={notice.toolbarLabel}
    >
      <div data-activity="process">
        {notice.leading ?? <NoticeIcon notice={notice} />}
        <span data-activity="notice-copy">
          <span data-activity="notice-title">{notice.title}</span>
          {notice.description ? (
            <>
              {" "}
              <span className="text-muted-foreground">{notice.description}</span>
            </>
          ) : null}
        </span>
        <NoticeControls notice={notice} />
      </div>
      {notice.children ? <div data-activity="notice-body">{notice.children}</div> : null}
    </div>
  );
}

/** The pill's face. It stays as it was while the pill fades out, instead of turning into another. */
const PillFace = memo(
  function PillFace({ children }: { readonly children: ReactNode; readonly leaving: boolean }) {
    return children;
  },
  (_shown, next) => next.leaving,
);

const NO_NOTICES: ReadonlyArray<Notice> = [];

export function ComposerActivityPill({
  activity,
  approval: approvalRequest,
  question: ownQuestion,
  childQuestion = null,
  card = null,
  limit: limitInput = null,
  voice: voiceInput,
  notices = NO_NOTICES,
  stashButton,
  stashPanel,
  parked = false,
}: {
  activity: ComposerActivity | undefined;
  approval: ComponentProps<typeof PendingApprovalCard> | null;
  question: ComponentProps<typeof ComposerPendingUserInputPanel> | null;
  /** Shown with the same question UI when this thread has no request of its own. */
  childQuestion?: ComposerChildQuestion | null;
  /** A request this viewer can answer here; the timeline leaves it to the pill. */
  card?: ComponentProps<typeof ComposerThreadRequestView> | null;
  /**
   * A run stopped by a usage limit. It takes the pill after the thread's own request and a voice
   * step, ahead of a child's question and the thread's working state.
   */
  limit?: ComposerLimitNotice | null;
  /**
   * Dictation into this composer. From Starting until its last note clears it holds the pill's
   * face, then the thread's own state returns. Its steps follow each other within seconds, so
   * handing the pill back between them would only make it flicker.
   */
  voice: ComposerVoiceStep | null;
  /**
   * What the app says about this composer: a server update, a held send, read aloud, a prompt
   * too long to send and the like. Each takes the pill in `composerPillFace`'s order; a passive
   * one rides beside whatever the pill shows instead.
   */
  notices?: ReadonlyArray<ComposerBannerStackItem>;
  stashButton?: React.ReactNode;
  stashPanel?: React.ReactNode;
  /** Hidden while the composer menu covers it, but still mounted to preserve partially filled requests. */
  parked?: boolean;
}) {
  const gt = useGT();
  const m = useMessages();
  const voice = parked ? null : voiceInput;
  // The thread's own request always wins the pill. A usage limit waits behind it.
  const ownRequest = !!ownQuestion || !!approvalRequest || !!card;
  const limit = ownRequest ? null : limitInput;
  const hidden = useHiddenThreadKeys();
  const source = activity?.agents;
  const runId = activity?.runId;
  const agents = source
    ? deriveThreadSubagentsOverview({
        ...source,
        resolve: m,
        isThreadHidden: (threadId) =>
          hidden.has(threadKey({ environmentId: activity.environmentId, threadId })),
      }).rows.filter(
        (row) =>
          row.active ||
          (row.subagent &&
            (runId != null || source.projection?.runs.length === 0) &&
            row.subagent.runId === runId),
      )
    : [];
  // The limit stands in for the thread's attention, which only returns once the limit clears.
  const attention = limit ? null : (activity?.attention ?? null);
  const work = activity?.work ?? null;
  const status = attention ?? work;
  const runningAgents = agents.filter((row) => row.active).length;
  // What the thread itself is doing, apart from a request that waits on you.
  const busy = !!activity?.working || !!activity?.compacting || runningAgents > 0 || !!status;
  const scroll = activity?.scroll;
  const checkpoint = activity?.checkpoints.findLast(
    (entry) => entry.runId === runId && entry.status !== "stale",
  );
  const changes = checkpoint ? turnChanges(checkpoint) : null;
  const totals = changes?.totals.count ? changes.totals : null;
  // Only celebrate a turn observed live. Opening old threads must not resurface old results.
  const liveRun = useRef<RunId | null>(null);
  const [recent, setRecent] = useState<RunId | null>(null);
  const completed = activity?.completedAt;
  const finished =
    (!!totals || agents.length > 0) && !!runId && recent === runId && !busy && !!completed;
  // Passive notices in the order they arrived, so the newest is the one beside the pill's state.
  const passive = notices.filter((notice) => notice.passive);
  const passiveKey = passive.map((notice) => notice.id).join("\n");
  const [arrival, setArrival] = useState<{ key: string; ids: readonly string[] }>({
    key: "",
    ids: [],
  });
  if (arrival.key !== passiveKey) {
    const kept = arrival.ids.filter((id) => passive.some((notice) => notice.id === id));
    setArrival({
      key: passiveKey,
      ids: [...kept, ...passive.flatMap((notice) => (kept.includes(notice.id) ? [] : [notice.id]))],
    });
  }
  const newestPassive =
    passive.find((notice) => notice.id === arrival.ids.at(-1)) ?? passive.at(-1) ?? null;
  const face = composerPillFace({
    request: ownRequest,
    voice: voice !== null,
    limit: limit !== null,
    notices,
    child: childQuestion !== null,
    activity: busy || finished,
    passive: newestPassive,
  });
  const faceNotice = face.kind === "notice" ? face.notice : null;
  const voiceFace = face.kind === "voice";
  const asker = face.kind === "child" ? childQuestion : null;
  const questionRequest = ownQuestion ?? asker?.panel ?? null;
  // One request shows at a time. A question or approval keeps its place when a card arrives;
  // focusing the card keeps it in front. The other stays one click away.
  const [cardPick, setCardPick] = useState<{ id: string; view: "card" | "other" } | null>(null);
  const other = questionRequest ?? approvalRequest;
  const cardView = card
    ? cardPick?.id === card.request.key
      ? cardPick.view
      : other
        ? "other"
        : "card"
    : null;
  const cardShown = card && (cardView === "card" || !other) ? card : null;
  const pickCard = (view: "card" | "other") => {
    if (card && (cardPick?.id !== card.request.key || cardPick.view !== view)) {
      setCardPick({ id: card.request.key, view });
    }
  };
  const question = cardShown ? null : questionRequest;
  const approval = cardShown ? null : approvalRequest;
  const working = !!approval || busy;
  const request = question?.pendingUserInputs[0];
  const questionId = request && question ? request.requestId + "-" + question.questionIndex : null;
  const key =
    questionId ??
    cardShown?.request.key ??
    approval?.approval.requestId ??
    limit?.id ??
    faceNotice?.id ??
    attention?.id ??
    runId ??
    "active";
  const [toggle, setToggle] = useState<{ key: string; open: boolean } | null>(null);
  // Switching between a card and an approval keeps the pill open. A notice opens only on request.
  const expanded =
    toggle?.key === key
      ? toggle.open
      : !faceNotice && (!!questionId || !!cardShown || !!attention || (!!approval && !!card));
  const background = work?.background;
  const current =
    activity?.working && runId
      ? activity.items.findLast(({ item }) => item.runId === runId && item.status === "running")
      : null;
  const command =
    current?.item.type === "command_execution" &&
    !turnItemIsWorkspacePreparation(current.item) &&
    !activity?.compacting
      ? commandDisplayText(current.item.input)
      : null;
  const task = activity?.compacting
    ? gt`Compacting context`
    : command
      ? gt`Working`
      : current?.item.type === "subagent"
        ? null
        : current?.item.type === "reasoning"
          ? gt`Thinking`
          : current?.item.type === "assistant_message"
            ? gt`Writing`
            : current &&
                isCompleteTurnItemRow(current) &&
                !turnItemIsWorkspacePreparation(current.item)
              ? stepLabel(
                  projectedWorkEntry(current, m),
                  activity?.workspaceRoot,
                  !!activity?.workspaceRoot?.includes("\\"),
                  m,
                )
              : null;
  // Keep short tool bursts in details. Only promote a step that has stayed put.
  const step =
    activity?.working &&
    !command &&
    !activity.compacting &&
    !approval &&
    !attention &&
    !question &&
    !cardShown
      ? (task ?? (current ? null : activity.startup))
      : null;
  // A task list updates in an instant, so its progress stays in the panel between updates.
  const taskList = activity?.working
    ? activity.items.findLast(({ item }) => item.runId === runId && item.type === "todo_list")
    : undefined;
  const tasksLabel =
    taskList?.item.type === "todo_list" &&
    isCompleteTurnItemRow(taskList) &&
    taskList.item.steps.some((entry) => entry.status !== "completed")
      ? stepLabel(
          projectedWorkEntry(taskList, m),
          activity?.workspaceRoot,
          !!activity?.workspaceRoot?.includes("\\"),
          m,
        )
      : null;
  // The pill's face already says what a waiting subagent needs, and the line above names it.
  const attentionLine = attention?.childThreadIds
    ? { ...attention, title: attention.description, description: undefined }
    : attention;
  const listedAgents = agents.filter(
    (row) => !row.childShell || !attention?.childThreadIds?.includes(row.childShell.id),
  );
  // The newest passive fact rides beside the pill's state; the rest wait in the panel.
  const suffix =
    newestPassive && faceNotice !== newestPassive && face.kind !== "none" ? newestPassive : null;
  // Whatever lost the pill stays one click away in its panel.
  const voiceBelow = face.kind === "request" ? voice : null;
  const limitBelow = ownRequest ? limitInput : null;
  const childBelow = asker ? null : childQuestion;
  const activityBelow = !!faceNotice && (busy || finished);
  const noticesBelow = [
    ...inFixedOrder(notices.filter((notice) => !notice.passive)),
    ...passive,
  ].filter((notice) => notice !== faceNotice);
  const below =
    !!voiceBelow || !!limitBelow || !!childBelow || activityBelow || noticesBelow.length > 0;
  const detail =
    (faceNotice
      ? !!faceNotice.description || !!faceNotice.children
      : !!limit ||
        !!approval ||
        !!cardShown ||
        !!step ||
        !!tasksLabel ||
        !!question ||
        !!status ||
        !!command ||
        agents.length > 0 ||
        !!totals) || below;
  // Stash temporarily takes the expanded surface without changing the underlying request's toggle.
  const stashOpen = !parked && !!stashPanel;
  const showVoice = voiceFace || (stashOpen && !!voice);
  const open =
    !parked &&
    !stashOpen &&
    expanded &&
    detail &&
    (!voiceFace || (!!attention && !question && !cardShown));
  // What someone opened to look at closes on a press anywhere else. A question, an approval or a
  // request stays, so reading the thread never hides what waits for an answer.
  const frameRef = useRef<HTMLDivElement>(null);
  const closesOnOutsidePress = open && !questionId && !cardShown && !approval && !attention;
  const closeOnOutsidePress = useEffectEvent((event: PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || frameRef.current?.contains(target)) return;
    // Its own menus and tooltips render in portals.
    if (target.closest("[data-base-ui-portal]")) return;
    setToggle({ key, open: false });
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- listens for presses outside the open panel
  useEffect(() => {
    const ownerDocument = frameRef.current?.ownerDocument;
    if (!closesOnOutsidePress || !ownerDocument) return;
    ownerDocument.addEventListener("pointerdown", closeOnOutsidePress, true);
    return () => ownerDocument.removeEventListener("pointerdown", closeOnOutsidePress, true);
  }, [closesOnOutsidePress]);
  const dictating = voice !== null;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the timer retires a finished turn after its last live event
  useLayoutEffect(() => {
    if (working && runId) liveRun.current = runId;
    if (working || !runId || !completed || liveRun.current !== runId) return;
    setRecent(runId);
    if (open || questionId || dictating) return;
    const timer = window.setTimeout(() => {
      liveRun.current = null;
      setRecent(null);
    }, 12000);
    return () => window.clearTimeout(timer);
  }, [working, runId, completed, open, questionId, dictating]);
  const done = finished && !approval;

  // An older shell can outlive its turn. Its age must never label a new turn.
  const foreground = activity?.working || activity?.compacting;
  const backgroundOnly = !foreground && !attention && !!background;
  const started = backgroundOnly
    ? background.startedAtMs
    : activity?.startedAt && foreground
      ? Date.parse(activity.startedAt)
      : null;
  const fallback =
    runningAgents > 0 && !current ? waitingOnSubagentsLabel(runningAgents, m) : gt`Working`;
  const fileLabel =
    totals?.count === 1 ? gt`1 file changed` : gt`${{ count: totals?.count ?? 0 }} files changed`;
  const activityLabel = done
    ? totals
      ? fileLabel
      : agents.length === 1
        ? gt`1 agent`
        : gt`${{ count: agents.length }} agents`
    : (attention?.title ??
      (background ? null : work?.title) ??
      (activity?.compacting ? task : null) ??
      (backgroundOnly ? background.summary : fallback));
  const label = cardShown
    ? composerThreadRequestLabel(cardShown.request, m)
    : question
      ? asker
        ? gt`Question from ${{ title: asker.title }}`
        : gt`Question waiting`
      : ((approval ? m(approvalTitle(approval.approval)) : null) ?? activityLabel);
  const elapsed =
    working && !approval && activity && started !== null && Number.isFinite(started) ? (
      <ActivityTime start={started} environmentId={activity.environmentId} />
    ) : null;
  const activityIcon = done ? (
    totals ? (
      <FileDiffIcon />
    ) : (
      <BotIcon />
    )
  ) : attention ? (
    attention.icon
  ) : (
    <ActivitySpinner />
  );
  const shown = face.kind !== "none";
  const prompt = question && request?.questions[question.questionIndex];
  const compactQuestion =
    prompt &&
    prompt.question.length <= 94 &&
    prompt.options.every((o) => o.label.length <= 22 && !o.preview && !o.description);
  const paired = shown || !!stashButton;
  const visible = paired || !!scroll;
  const [faded, setFaded] = useState(true);
  if (visible && faded) setFaded(false);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the timer drops the held face once the 140ms fade is over; no event fires when motion is off
  useEffect(() => {
    if (visible || faded) return;
    const timer = window.setTimeout(() => setFaded(true), 160);
    return () => window.clearTimeout(timer);
  }, [visible, faded]);
  const activityRows = (
    <>
      <ThreadNow attention={attentionLine} work={background ? null : work} goal={null} />
      {tasksLabel && (
        <div data-activity="command">
          <ActivityIcon aria-hidden />
          <span className="truncate">{tasksLabel}</span>
        </div>
      )}
      {step && step !== tasksLabel && (
        <div data-activity="command">
          <ActivityIcon aria-hidden />
          <span className="truncate">{step}</span>
        </div>
      )}
      {command && command !== background?.preview && (
        <div data-activity="command">
          <TerminalIcon aria-hidden />
          <SharedTooltipTrigger
            render={
              <code dir="ltr" className="truncate">
                {command}
              </code>
            }
            label={
              <code className="line-clamp-6 whitespace-pre-wrap wrap-anywhere">{command}</code>
            }
          />
        </div>
      )}
      {background && (
        <div data-activity="background">
          <div data-activity="process">
            {work?.icon}
            <span className="truncate font-medium">{gt`Background`}</span>
            {!backgroundOnly && background.startedAtMs !== null && activity && (
              <ActivityTime start={background.startedAtMs} environmentId={activity.environmentId} />
            )}
            <span data-activity="controls">{background.controls}</span>
          </div>
          {activity && background.outputs && background.outputs.length > 0 ? (
            <BackgroundCommandOutput
              environmentId={activity.environmentId}
              outputs={background.outputs}
              preview={background.preview}
            />
          ) : (
            <div data-activity="command">
              {background.command ? (
                <code dir="ltr" className="truncate">
                  {background.preview}
                </code>
              ) : (
                <span className="truncate">{background.preview}</span>
              )}
            </div>
          )}
        </div>
      )}
      {totals && (
        <button
          type="button"
          data-activity="row"
          disabled={!activity?.onChanges}
          onClick={activity?.onChanges}
        >
          <FileDiffIcon />
          <span className="truncate">
            {totals.count === 1 ? (changes?.rootFiles[0]?.path ?? fileLabel) : fileLabel}
          </span>
          <span className="ms-auto">
            <Diff totals={totals} />
          </span>
        </button>
      )}
      {listedAgents.slice(0, listedAgents.length > 4 ? 3 : 4).map((row) => {
        const agent = row.subagent;
        const title = formatSubagentDisplayTitle(
          row.workflowGroup?.workflow.workflowName ||
            row.childShell?.title?.trim() ||
            agent?.title?.trim() ||
            (agent?.prompt.trim() && promptTitle(agent.prompt)) ||
            gt`Subagent`,
        );
        return (
          <button key={row.key} type="button" data-activity="row" onClick={activity?.onAgents}>
            {agent?.driver ? (
              <ProviderInstanceIcon
                driverKind={agent.driver}
                displayName={agent.driver}
                showBadge={false}
                size="compact"
              />
            ) : (
              <BotIcon />
            )}
            <span className="truncate">{title}</span>
            <span className="ms-auto shrink-0 text-2xs text-muted-foreground">
              <AgentElapsed agent={toSubagentElapsedInput(row)} />
            </span>
            {row.active ? (
              <Spinner size="xs" />
            ) : row.status === "completed" ? (
              <CheckIcon />
            ) : (
              <CircleAlertIcon aria-label={row.status} />
            )}
          </button>
        );
      })}
      {listedAgents.length > 4 && (
        <button
          type="button"
          data-activity="row"
          className="text-muted-foreground"
          onClick={activity?.onAgents}
        >{gt`View all ${{ count: agents.length }} agents`}</button>
      )}
    </>
  );
  const scrollTitle = [gt`Scroll to end`, scroll?.summary].filter(Boolean).join(" · ");
  return (
    <div
      data-activity="anchor"
      data-reserve-space={(!parked && paired) || undefined}
      data-chat-composer-dictation-pill={showVoice ? "true" : undefined}
      style={parked ? { display: "none" } : undefined}
    >
      <div
        ref={frameRef}
        data-activity="frame"
        data-expanded={open || stashOpen}
        inert={!visible || parked}
      >
        <div
          ref={measurePill}
          data-activity="inner"
          style={{
            width: stashOpen
              ? "min(308px,100cqi)"
              : open
                ? limit ||
                  faceNotice ||
                  approval ||
                  attention ||
                  cardShown ||
                  (background?.outputs?.length ?? 0) > 0 ||
                  (question && !compactQuestion)
                  ? "min(460px,100cqi)"
                  : background || command
                    ? "min(352px,100cqi)"
                    : "min(308px,100cqi)"
                : "max-content",
          }}
        >
          {stashOpen && stashPanel}
          {card && (
            // Mounted while hidden, so a collapsed pill or a question in front keeps what was typed.
            <div
              key={card.request.key}
              hidden={!open || !cardShown}
              data-activity="question"
              onFocus={() => pickCard("card")}
            >
              <ComposerThreadRequestView {...card} />
            </div>
          )}
          {questionRequest ? (
            <div hidden={!open || !!cardShown} data-activity="question">
              {asker && <ChildAsker asker={asker} />}
              <ComposerPendingUserInputPanel
                {...questionRequest}
                pillCollapsed={!open || !!cardShown}
              />
            </div>
          ) : approval && open ? (
            <div data-activity="question">
              <PendingApprovalCard {...approval} inPill />
            </div>
          ) : limit && open ? (
            <div data-activity="details">
              <div data-activity="limit">
                <span data-activity="limit-title">{limit.title}</span>
                <span data-activity="limit-description">{limit.description}</span>
                {limit.more && <span data-activity="limit-more">{limit.more}</span>}
              </div>
            </div>
          ) : faceNotice && open ? (
            faceNotice.description || faceNotice.children ? (
              <div data-activity="details">
                {faceNotice.description ? (
                  <div data-activity="limit">
                    <span data-activity="limit-description">{faceNotice.description}</span>
                  </div>
                ) : null}
                {faceNotice.children ? (
                  <div data-activity="notice-body">{faceNotice.children}</div>
                ) : null}
              </div>
            ) : null
          ) : open && !cardShown ? (
            <div data-activity="details">{activityRows}</div>
          ) : null}
          {open && card && other && (
            <div data-activity="details">
              <button
                type="button"
                data-activity="row"
                onClick={() => pickCard(cardShown ? "other" : "card")}
              >
                {!cardShown ? (
                  <ComposerThreadRequestIcon request={card.request} />
                ) : questionRequest ? (
                  <MessageCircleQuestionMarkIcon />
                ) : (
                  <ShieldIcon />
                )}
                <span className="truncate">
                  {!cardShown
                    ? composerThreadRequestLabel(card.request, m)
                    : questionRequest
                      ? gt`Question waiting`
                      : approvalRequest
                        ? m(approvalTitle(approvalRequest.approval))
                        : null}
                </span>
              </button>
            </div>
          )}
          {open && below && (
            <div data-activity="details" data-pill-below="">
              {activityBelow && (
                <>
                  <div data-activity="process">
                    {activityIcon}
                    <span className="truncate font-medium">{activityLabel}</span>
                    {elapsed}
                  </div>
                  {activityRows}
                </>
              )}
              {voiceBelow && (
                <div data-activity="process">
                  <ComposerVoiceStepFace step={voiceBelow} working={!!activity?.working} />
                </div>
              )}
              {limitBelow && (
                <div data-activity="process">
                  <span data-activity="limit-icon" aria-hidden>
                    {limitBelow.icon}
                  </span>
                  <span className="truncate font-medium">{limitBelow.title}</span>
                  {limitBelow.actions && (
                    <span data-activity="controls" data-limit-actions="">
                      {limitBelow.actions}
                    </span>
                  )}
                </div>
              )}
              {childBelow && <ChildAsker asker={childBelow} />}
              {noticesBelow.map((notice) => (
                <NoticeRow key={notice.id} notice={notice} />
              ))}
            </div>
          )}
          <div
            data-activity="summary"
            data-paired={paired && !!scroll ? "" : undefined}
            role={!stashOpen && faceNotice?.toolbarLabel ? "toolbar" : undefined}
            aria-label={stashOpen ? undefined : faceNotice?.toolbarLabel}
          >
            <PillFace leaving={!visible && !faded}>
              {showVoice && voice ? (
                <ComposerVoiceStepFace step={voice} working={!!activity?.working} />
              ) : stashOpen ? null : face.kind === "limit" && limit ? (
                <>
                  <button
                    type="button"
                    data-activity="main"
                    aria-expanded={open}
                    onClick={() => setToggle({ key, open: !open })}
                  >
                    <span data-activity="limit-icon" aria-hidden>
                      {limit.icon}
                    </span>
                    <span data-activity="limit-label">
                      <span className="truncate">{limit.title}</span>
                      <span className="truncate text-muted-foreground">{limit.description}</span>
                    </span>
                  </button>
                  {limit.actions && (
                    <span data-activity="controls" data-limit-actions="">
                      {limit.actions}
                    </span>
                  )}
                </>
              ) : faceNotice ? (
                <NoticeFace
                  // One face per notice, so a notice taking the pill enters like a new state.
                  key={faceNotice.id}
                  notice={faceNotice}
                  open={open}
                  detail={detail}
                  onToggle={() => setToggle({ key, open: !open })}
                />
              ) : shown ? (
                <button
                  type="button"
                  data-activity="main"
                  disabled={!detail}
                  aria-expanded={detail ? open : undefined}
                  data-pending-user-input-toggle={
                    question ? (open ? "expanded" : "collapsed") : undefined
                  }
                  onClick={() => setToggle({ key, open: !open })}
                >
                  {cardShown ? (
                    <ComposerThreadRequestIcon
                      request={cardShown.request}
                      className="text-warning"
                    />
                  ) : question ? (
                    <MessageCircleQuestionMarkIcon className="text-warning" />
                  ) : approval ? (
                    <ShieldIcon className="text-warning" />
                  ) : (
                    activityIcon
                  )}
                  <span
                    key={typeof label === "string" ? label : status?.id}
                    aria-live={attention || approval || cardShown || asker ? "polite" : undefined}
                    className="max-w-72 truncate"
                  >
                    {step && !open && label === fallback ? (
                      <SustainedStep key={runId + ":" + step} step={step} fallback={fallback} />
                    ) : (
                      label
                    )}
                  </span>
                  {!question && !cardShown && (done && totals ? <Diff totals={totals} /> : elapsed)}
                  {(question || approval || cardShown) &&
                    (open ? (
                      <ChevronDownIcon aria-hidden className="text-muted-foreground" />
                    ) : (
                      <ChevronUpIcon aria-hidden className="text-muted-foreground" />
                    ))}
                </button>
              ) : stashButton ? null : (
                <button
                  type="button"
                  aria-label={scrollTitle}
                  data-scroll-to-end={scroll ? "true" : undefined}
                  disabled={!scroll}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={scroll?.onClick}
                  data-activity="main"
                >
                  <ChevronDownIcon />
                  <span className="truncate">{scrollTitle}</span>
                </button>
              )}
              {!stashOpen && suffix && (
                <span data-activity="suffix">
                  <span className="truncate">{suffix.title}</span>
                </span>
              )}
              {stashButton}
            </PillFace>
          </div>
        </div>
        {paired && (
          <button
            type="button"
            aria-label={scrollTitle}
            data-scroll-to-end={scroll ? "true" : undefined}
            aria-hidden={!scroll}
            disabled={!scroll}
            onPointerDown={(event) => event.preventDefault()}
            onClick={scroll?.onClick}
            data-activity="arrow"
          >
            <ArrowDownIcon />
          </button>
        )}
      </div>
    </div>
  );
}
