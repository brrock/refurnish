import { RegistryContext } from "@effect/atom-react";
import {
  EnvironmentId,
  ProviderDriverKind,
  ProviderInstanceId,
  USAGE_CONTRACT_VERSION,
  UsageLimitSourceId,
  type UsageProviderKind,
  type UsageSummary,
} from "@t3tools/contracts";
import { formatDayShort } from "@t3tools/shared/usageFormat";
import type { LimitPresentations } from "@t3tools/shared/usageLimits";
import { AsyncResult, Atom } from "effect/reactivity";
import { useState } from "react";
import { expect, it, vi } from "vite-plus/test";
import { commands, page, userEvent } from "vite-plus/test/browser";

import "~/index.css";
import { render } from "../../../test/render";

const state = vi.hoisted(() => ({
  mutateProviderInstance: vi.fn(),
  config: null as unknown,
}));

vi.mock(import("../../state/server"), async (original) => {
  const actual = await original();
  return {
    ...actual,
    serverEnvironment: {
      ...actual.serverEnvironment,
      configValueAtom: (() => state.config) as never,
      mutateProviderInstance: "mutateProviderInstance" as never,
    },
  };
});
vi.mock(import("../../state/use-atom-command"), async (original) => ({
  ...(await original()),
  useAtomCommand: ((command: "mutateProviderInstance") => state[command]) as never,
}));

import { appAtomRegistry } from "../../rpc/atomRegistry";
import { mergeAnsweredUsage, type EnvironmentUsageStatus } from "../../state/usage";
import { UsageAccessQuestion, type UsageAccessPrompt } from "./UsageAccessDialog";
import { UsageMeters } from "./UsageMeters";
import { UsageSpend } from "./UsageSpend";
import type { SpendMetric } from "./UsageSpendChart";
import "./UsagePane.css";

const environmentId = EnvironmentId.make("primary");
const prompt = (driver: string): UsageAccessPrompt => ({
  environmentId,
  environmentLabel: "cups",
  instanceId: ProviderInstanceId.make(driver),
  driver: ProviderDriverKind.make(driver),
});

it("says what each agent's access reads and saves only the agents left on", async () => {
  state.config = Atom.make({ settings: { providerInstances: {} } });
  state.mutateProviderInstance.mockReset().mockResolvedValue(AsyncResult.success(undefined));
  await using screen = await render(
    <RegistryContext.Provider value={appAtomRegistry}>
      <UsageAccessQuestion prompts={[prompt("claudeAgent"), prompt("codex")]} />
    </RegistryContext.Provider>,
  );
  await expect.element(screen.getByText("Session history and sign-in")).toBeVisible();
  await expect.element(screen.getByText("Session history", { exact: true })).toBeVisible();

  await screen.getByRole("switch", { name: /Codex/ }).click();
  await screen.getByRole("button", { name: "Allow", exact: true }).click();
  await vi.waitFor(() => expect(state.mutateProviderInstance).toHaveBeenCalledTimes(2));

  const saved = state.mutateProviderInstance.mock.calls.map(
    ([call]) => call.input.providerInstanceMutation.instance,
  );
  expect(saved).toEqual([
    { driver: "claudeAgent", usageAccess: "allowed" },
    { driver: "codex", usageAccess: "denied" },
  ]);
});

// Limits as meters, with hub accounts standing in for real logins: one row per provider however
// many accounts it pools, the picker's 20% and 10% thresholds, a card per segment.
const NOW = Date.parse("2026-12-16T12:00:00.000Z");
const hours = (count: number) => new Date(NOW + count * 3_600_000).toISOString();
const weekly = (left: number, resetHours: number) => ({
  id: "weekly",
  kind: "weekly" as const,
  label: "Weekly",
  usedPercent: 100 - left,
  windowDurationMins: 7 * 24 * 60,
  resetsAt: hours(resetHours),
});
const session = (left: number) => ({
  id: "session",
  kind: "session" as const,
  label: "Session",
  usedPercent: 100 - left,
  windowDurationMins: 5 * 60,
  resetsAt: hours(3),
});
type Account = readonly [email: string, left: number, resetHours: number];
const limitFixture = (providers: Record<string, readonly Account[]>): LimitPresentations =>
  new Map([
    [
      environmentId,
      {
        entry: { target: { label: "cups" } },
        serverConfig: {
          providers: [],
          usageLimitSources: [
            {
              id: UsageLimitSourceId.make("hub"),
              kind: "cliproxy" as const,
              label: "hub",
              checkedAt: new Date(NOW).toISOString(),
              accounts: Object.entries(providers).flatMap(([driver, accounts]) =>
                accounts.map(([email, left, resetHours]) => ({
                  id: `${driver}:${email}`,
                  driver: ProviderDriverKind.make(driver),
                  email,
                  usageLimits: {
                    checkedAt: new Date(NOW).toISOString(),
                    windows: [session(Math.min(100, left + 30)), weekly(left, resetHours)],
                  },
                })),
              ),
            },
          ],
        },
      },
    ],
  ]);

const FOUR_ACCOUNTS = {
  codex: [["me@example.com", 0, 54]],
  claudeAgent: [["me@example.com", 50, 124]],
  antigravity: [
    ["ma@example.com", 0, 27],
    ["as@example.com", 19, 107],
  ],
} satisfies Record<string, readonly Account[]>;
const TWELVE_ACCOUNTS = {
  codex: [
    ["me@example.com", 0, 54],
    ["ce@example.com", 35, 73],
    ["rt@example.com", 80, 129],
    ["jl@example.com", 100, 164],
  ],
  claudeAgent: [
    ["me@example.com", 50, 124],
    ["ae@example.com", 12, 32],
    ["ko@example.com", 90, 154],
    ["dv@example.com", 70, 98],
  ],
  antigravity: [
    ["ma@example.com", 0, 27],
    ["as@example.com", 19, 107],
    ["jk@example.com", 64, 146],
    ["rd@example.com", 100, 167],
  ],
} satisfies Record<string, readonly Account[]>;

const DAYS = Array.from({ length: 30 }, (_, index) =>
  new Date(NOW - (29 - index) * 86_400_000).toISOString().slice(0, 10),
);
// Thirty days of buckets for three providers and five models, read back through the page's own
// merge so the chart, a day's card and a provider's models all agree.
const SPEND: readonly (readonly [
  UsageProviderKind,
  number,
  number,
  readonly [string, number][],
])[] = [
  [
    "claude",
    252.5,
    1_060_000_000,
    [
      ["claude-opus-4-5", 0.62],
      ["claude-sonnet-4-5", 0.38],
    ],
  ],
  [
    "codex",
    118.4,
    612_000_000,
    [
      ["gpt-5.2-codex", 0.8],
      ["gpt-5.2", 0.2],
    ],
  ],
  ["antigravity", 41.9, 168_000_000, [["gemini-3-pro", 1]]],
];
function spendEnvironments(): readonly EnvironmentUsageStatus[] {
  const weight = (day: number, slot: number) =>
    0.4 + ((day * 7 + slot * 3) % 11) / 10 + (day === 22 && slot === 0 ? 1.5 : 0);
  const buckets = SPEND.flatMap(([provider, cost, tokens, models], slot) => {
    const total = DAYS.reduce((sum, _, day) => sum + weight(day, slot), 0);
    return DAYS.flatMap((day, index) =>
      models.map(([model, modelShare]) => {
        const part = (weight(index, slot) / total) * modelShare;
        const count = Math.round(tokens * part);
        const costUsd = cost * part;
        const output = Math.round(count * 0.06);
        return {
          day,
          provider,
          model,
          totals: {
            uncachedInputTokens: Math.round(count * 0.1),
            cachedInputTokens: Math.round(count * 0.82),
            cacheCreationTokens: Math.round(count * 0.02),
            outputTokens: output,
            reasoningTokens: Math.round(output * 0.4),
          },
          costUsd,
          cacheSavingsUsd: costUsd * 2.9,
          categoryCostUsd: {
            input: costUsd * 0.3,
            cacheRead: costUsd * 0.25,
            cacheWrite: costUsd * 0.05,
            output: costUsd * 0.4,
          },
          fastCostUsd: provider === "codex" ? costUsd * 0.2 : 0,
          speedPremiumUsd: provider === "codex" ? costUsd * 0.05 : 0,
          costSource: "modelPriced" as const,
          records: 10,
          unpricedRecords: 0,
          unpricedTokens: 0,
          sessions: 2,
        };
      }),
    );
  });
  const summary = {
    contractVersion: USAGE_CONTRACT_VERSION,
    readAt: new Date(NOW).toISOString(),
    timeZone: "UTC",
    sinceDay: DAYS[0],
    untilDay: DAYS.at(-1),
    buckets,
    sources: SPEND.map(([provider]) => ({
      fingerprint: {
        hostId: "cups",
        provider,
        resolvedHomePath: `/home/${provider}`,
        volumeId: "1",
      },
      status: "ok" as const,
      scannedFiles: 10,
      skippedFiles: 0,
      malformedRecords: 0,
      distinctSessions: 40,
      message: null,
    })),
    pricing: { status: "fresh" as const, source: "test", fetchedAt: null, knownModels: 5 },
    scanDurationMs: 1,
  } as unknown as UsageSummary;
  return [
    {
      environmentId,
      label: "cups",
      pinned: false,
      isPending: false,
      canReadDiagnostics: true,
      accessRequests: [],
      isConnected: true,
      error: null,
      summary,
    },
  ];
}

// The page keeps the chart's measure in its saved preferences; here it is plain state.
function Spend({ environments }: { readonly environments: readonly EnvironmentUsageStatus[] }) {
  const [metric, setMetric] = useState<SpendMetric>("cost");
  return (
    <UsageSpend
      merged={mergeAnsweredUsage(environments)}
      environments={environments}
      periods={{ keys: DAYS, resolution: "day", timeZone: "UTC", hour12: false }}
      metric={metric}
      onMetricChange={setMetric}
      onSetPrice={() => {}}
    />
  );
}

async function renderUsage(providers: Record<string, readonly Account[]>) {
  state.config = Atom.make({ settings: { providerInstances: {} } });
  const environments = spendEnvironments();
  const container = document.createElement("div");
  container.style.width = "760px";
  return render(
    <RegistryContext.Provider value={appAtomRegistry}>
      <div data-usage-pane="" className="bg-background text-foreground">
        <div data-usage-column="">
          <section data-usage-section="">
            <UsageMeters presentations={limitFixture(providers)} now={NOW} />
          </section>
          <section data-usage-section="">
            <Spend environments={environments} />
          </section>
        </div>
      </div>
    </RegistryContext.Provider>,
    { container },
  );
}

it("draws four accounts as one meter per provider with the picker's thresholds", async () => {
  await using screen = await renderUsage(FOUR_ACCOUNTS);
  const rows = screen.container.querySelectorAll("[data-usage-meter-row]");
  expect(rows).toHaveLength(3);
  expect(screen.container.querySelectorAll("[data-usage-meter] [data-usage-segment]")).toHaveLength(
    4,
  );
  const figure = (index: number) => rows[index]!.querySelector("[data-usage-meter-figure]")!;
  // Codex is out. Claude has half left with three quarters of the week to go, so it is ahead of
  // pace, which the picker warns about too. Gemini pools 0% and 19% to 10%, the error threshold.
  expect(figure(0).textContent).toContain("0%");
  expect(figure(0).getAttribute("data-usage-tone")).toBe("error");
  expect(figure(1).textContent).toContain("50%");
  expect(figure(1).getAttribute("data-usage-tone")).toBe("warning");
  expect(figure(2).textContent).toContain("10%");
  expect(figure(2).getAttribute("data-usage-tone")).toBe("error");
  // Two accounts on one provider each keep their own tag and percent inline.
  await expect.element(screen.getByText("AE").first()).toBeVisible();
  expect(rows[2]!.querySelectorAll("[data-usage-segment-label]")).toHaveLength(2);
  // A single account repeats the row's number, so its segment carries no label.
  expect(rows[1]!.querySelectorAll("[data-usage-segment-label]")).toHaveLength(0);
  expect(rows[1]!.querySelector("[data-usage-pace]")).not.toBeNull();

  await screen.getByRole("button", { name: /^AE: 19% left/ }).hover();
  const card = page.getByText("Even pace");
  await expect.element(card).toBeVisible();

  // Under the meters: the period's three numbers, one daily chart (one area and line per
  // provider) and a row per provider plus every provider together.
  const spend = screen.container.querySelector("[data-usage-spend]")!;
  expect(spend.querySelectorAll("[data-usage-stat]")).toHaveLength(3);
  await expect.element(screen.getByText("$412.80").first()).toBeVisible();
  const chart = spend.querySelector<HTMLElement>("[data-usage-chart]")!;
  const plot = chart.querySelector<HTMLElement>("[data-usage-plot]")!;
  expect(spend.querySelectorAll("[data-usage-plot]")).toHaveLength(1);
  expect(plot.getBoundingClientRect().height).toBe(200);
  const shownLayer = () =>
    plot.querySelector("[data-usage-measure-layer][data-shown]")?.getAttribute("data-metric");
  expect(shownLayer()).toBe("cost");
  expect(
    plot.querySelector("[data-usage-measure-layer][data-shown]")!.querySelectorAll("path"),
  ).toHaveLength(6);
  expect(spend.querySelectorAll("[data-usage-chart-axis] > span")).toHaveLength(3);
  expect(spend.querySelectorAll("[data-usage-row]")).toHaveLength(4);
  expect(chart.querySelectorAll('[role="option"]')).toHaveLength(30);

  // Cost is charted, so its number is pressed and Claude's share is of cost. Picking tokens
  // redraws the same chart as tokens and the shares follow; cache saved is no button.
  const costPick = screen.getByRole("button", { name: /^\$[\d.,]+ cost$/ });
  const tokensPick = screen.getByRole("button", { name: /^[\d.,]+[KMB]? tokens$/ });
  await expect.element(costPick).toHaveAttribute("aria-pressed", "true");
  await expect.element(tokensPick).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByRole("button", { name: /cache saved/ }).elements()).toHaveLength(0);
  const claudeShare = () =>
    spend.querySelector("[data-usage-row] [data-usage-row-value]")?.textContent;
  expect(claudeShare()).toBe("61%");
  await tokensPick.click();
  await expect.element(tokensPick).toHaveAttribute("aria-pressed", "true");
  await expect.element(costPick).toHaveAttribute("aria-pressed", "false");
  await vi.waitFor(() => expect(shownLayer()).toBe("tokens"));
  expect(chart.getAttribute("data-metric")).toBe("tokens");
  expect(claudeShare()).toBe("58%");

  // A day, by pointer and then by keys, shows one card with its cost and tokens, providers,
  // tokens by type and models, whichever measure is charted.
  const bounds = plot.getBoundingClientRect();
  const chartBounds = chart.getBoundingClientRect();
  await userEvent.hover(chart, {
    position: {
      x: bounds.left - chartBounds.left + bounds.width * (22 / 29),
      y: bounds.top - chartBounds.top + 40,
    },
  });
  await vi.waitFor(() => expect(chart.querySelector("[data-usage-day-card]")).not.toBeNull());
  expect(chart.querySelectorAll("[data-usage-chart-cursor]")).toHaveLength(1);
  const dayCard = chart.querySelector("[data-usage-day-card]")!;
  expect(dayCard.textContent).toContain(formatDayShort(DAYS[22]!));
  expect(dayCard.textContent).toMatch(/\$[\d.]+/);
  expect(dayCard.textContent).toContain("tokens");
  expect(dayCard.textContent).toContain("claude-opus-4-5");
  expect(dayCard.textContent).toContain("Cache read");
  await commands.resetPointer();
  await vi.waitFor(() => expect(chart.querySelector("[data-usage-day-card]")).toBeNull());
  await costPick.click();
  await vi.waitFor(() => expect(shownLayer()).toBe("cost"));
  chart.focus();
  await userEvent.keyboard("{ArrowLeft}");
  await vi.waitFor(() => expect(chart.getAttribute("aria-activedescendant")).toMatch(/-28$/));
  expect(chart.querySelector("[data-usage-day-card]")?.textContent).toContain(
    formatDayShort(DAYS[28]!),
  );
});

it("keeps twelve accounts on three rows and opens one provider's windows at a time", async () => {
  await using screen = await renderUsage(TWELVE_ACCOUNTS);
  expect(screen.container.querySelectorAll("[data-usage-meter-row]")).toHaveLength(3);
  expect(screen.container.querySelectorAll("[data-usage-meter] [data-usage-segment]")).toHaveLength(
    12,
  );
  for (const name of ["Codex", "Claude", "Antigravity"]) {
    const head = screen.getByRole("button", { name: new RegExp(name) }).first();
    await expect.element(head).toBeVisible();
  }
  const heads = screen.container.querySelectorAll<HTMLButtonElement>("[data-usage-meter-head]");
  heads[0]!.click();
  await vi.waitFor(() =>
    expect(screen.container.querySelectorAll("[data-usage-meter-detail]")).toHaveLength(1),
  );
  expect(screen.container.querySelector("[data-usage-window-line]")?.textContent).toContain(
    "Session",
  );
  heads[1]!.click();
  await vi.waitFor(() => expect(heads[1]!.getAttribute("aria-expanded")).toBe("true"));
  expect(heads[0]!.getAttribute("aria-expanded")).toBe("false");
  expect(screen.container.querySelectorAll("[data-usage-meter-detail]")).toHaveLength(1);

  // A provider row opens in place to its share bars and models, one provider at a time.
  const rows = screen.container.querySelectorAll<HTMLButtonElement>("[data-usage-row-name]");
  rows[0]!.click();
  await vi.waitFor(() =>
    expect(screen.container.querySelectorAll("[data-usage-detail]")).toHaveLength(1),
  );
  const detail = screen.container.querySelector("[data-usage-detail]")!;
  expect(detail.querySelectorAll("[data-usage-model-row]")).toHaveLength(2);
  expect(detail.textContent).toContain("Cost by type");
  expect(detail.textContent).toContain("Tokens by type");
  expect(detail.textContent).toContain("40 sessions");
  expect(detail.querySelectorAll("[data-usage-model-trend] path")).toHaveLength(4);
  await expect
    .element(screen.getByRole("button", { name: "Set price for claude-opus-4-5" }))
    .toBeVisible();
  rows[1]!.click();
  await vi.waitFor(() => expect(rows[1]!.getAttribute("aria-expanded")).toBe("true"));
  expect(rows[0]!.getAttribute("aria-expanded")).toBe("false");
  expect(screen.container.querySelector("[data-usage-detail]")?.textContent).toContain(
    "Cost by speed",
  );
});

it("keeps a spent Claude and GPT quota off Antigravity's main meter", async () => {
  const presentations = limitFixture({ antigravity: [["ma@example.com", 20, 27]] });
  const account =
    presentations.get(environmentId)!.serverConfig!.usageLimitSources![0]!.accounts[0]!;
  Object.assign(account.usageLimits, {
    windows: [
      { ...session(95), id: "gemini-5h" },
      { ...weekly(20, 27), id: "gemini-weekly" },
      { ...weekly(0, 27), id: "3p-weekly", label: "Claude and GPT weekly" },
    ],
  });
  await using screen = await render(<UsageMeters presentations={presentations} now={NOW} />);
  const row = screen.container.querySelector("[data-usage-meter-row]")!;
  expect(row.querySelector("[data-usage-meter-figure]")!.textContent).toContain("20%");
  expect(row.querySelector("[data-usage-meter-reset]")!.textContent).toContain("Weekly");
});
