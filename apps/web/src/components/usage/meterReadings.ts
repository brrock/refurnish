import type { ServerProviderUsageWindow } from "@t3tools/contracts";
import {
  displayLimitWindows,
  remainingPercent,
  usageLimitDisplayPercent,
  type LimitAccount,
  type LimitPool,
  type LimitPoolWindow,
} from "@t3tools/shared/usageLimits";

import {
  limitReading,
  limitTone,
  type LimitReading,
  type UsageTone,
} from "../chat/ThreadDetailsUsage.logic";

export function accountInitials(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  return `${local[0] ?? ""}${domain[0] ?? ""}`.toUpperCase() || "?";
}

/** The short name a segment carries: the account's own name, else its email initials. */
export function accountTag(account: LimitAccount): string | null {
  return account.displayName ?? (account.email ? accountInitials(account.email) : null);
}

export interface MeterSegment {
  readonly key: string;
  readonly account: LimitAccount;
  /** Null for an account that reads no percentage in this window, such as a $0 spend cap. */
  readonly window: ServerProviderUsageWindow | null;
  readonly tag: string | null;
  readonly left: number;
  readonly displayed: number;
  readonly tone: UsageTone;
}

export interface MeterRow {
  readonly key: string;
  readonly pool: LimitPool;
  /** The window that runs out first; the row's number, segments, pace tick and reset read it. */
  readonly binding: LimitPoolWindow;
  readonly reading: LimitReading;
  readonly segments: readonly MeterSegment[];
  /** Every window the provider reports, binding one included, in display order. */
  readonly windows: readonly LimitPoolWindow[];
}

/**
 * A window scoped to some models (Claude's per model allowance) binds only those models.
 * Antigravity meters Claude and GPT apart from its own Gemini models, in "3p-" windows.
 */
function isScoped(window: LimitPoolWindow) {
  const member = window.members[0];
  return (
    member?.window.modelIds !== undefined ||
    member?.window.providerIds !== undefined ||
    (member?.account.driver === "antigravity" && window.id.startsWith("3p-"))
  );
}

/**
 * The provider's binding window: the lowest reading among its windows, using the same reading
 * and thresholds as the model picker and the thread details panel. Windows scoped to some models
 * bind the provider only when it reports nothing else.
 */
export function bindingWindow(
  windows: readonly LimitPoolWindow[],
  now: number,
  showUsed: boolean,
): { readonly window: LimitPoolWindow; readonly reading: LimitReading } | null {
  const general = windows.filter((window) => !isScoped(window));
  let best: { window: LimitPoolWindow; reading: LimitReading } | null = null;
  for (const window of general.length > 0 ? general : windows) {
    const reading = limitReading(window, now, showUsed);
    // Windows come shortest first; on a tie the longer one binds, since a spent weekly window
    // is what holds a session at zero.
    if (best === null || reading.left <= best.reading.left) best = { window, reading };
  }
  return best;
}

export function meterSegments(window: LimitPoolWindow, showUsed: boolean): readonly MeterSegment[] {
  return window.columns.flatMap((column): MeterSegment[] => {
    const tag = accountTag(column.account);
    if (column.window === null) {
      return window.kind === "monthly" && column.account.limits.zeroSpendCap
        ? [
            {
              key: column.account.key,
              account: column.account,
              window: null,
              tag,
              left: 0,
              displayed: 0,
              tone: null,
            },
          ]
        : [];
    }
    const left = remainingPercent(column.window);
    return [
      {
        key: column.account.key,
        account: column.account,
        window: column.window,
        tag,
        left,
        displayed: usageLimitDisplayPercent(left, showUsed),
        tone: limitTone(left, false),
      },
    ];
  });
}

/** One row per provider, however many accounts it pools. */
export function meterRows(
  pools: readonly LimitPool[],
  now: number,
  showUsed: boolean,
): readonly MeterRow[] {
  return pools.flatMap((pool) => {
    const windows = displayLimitWindows(pool);
    const binding = bindingWindow(windows, now, showUsed);
    if (binding === null) return [];
    return [
      {
        key: pool.driver,
        pool,
        binding: binding.window,
        reading: binding.reading,
        segments: meterSegments(binding.window, showUsed),
        windows,
      },
    ];
  });
}

/** Where the even pace tick sits on a meter, in the same direction as its fill. */
export function paceTickPercent(reading: LimitReading, showUsed: boolean): number | null {
  return reading.timeLeft === null ? null : usageLimitDisplayPercent(reading.timeLeft, showUsed);
}
