import {
  ProviderDriverKind,
  RunId,
  ThreadId,
  TurnItemId,
  type OrchestrationV2TurnItem,
} from "@t3tools/contracts";
import * as DateTime from "effect/DateTime";
import { describe, expect, it } from "vite-plus/test";

import {
  findBackgroundTaskTurnItem,
  resolveBackgroundCommandOutputTarget,
} from "./backgroundWorkItem";

const THREAD_ID = ThreadId.make("thread-1");
const NOW = DateTime.makeUnsafe("2026-12-25T19:58:07.012Z");

function makeCommandItem(
  overrides: Partial<Extract<OrchestrationV2TurnItem, { type: "command_execution" }>> & {
    readonly id: TurnItemId;
    readonly input: string;
  },
): Extract<OrchestrationV2TurnItem, { type: "command_execution" }> {
  return {
    threadId: THREAD_ID,
    runId: null,
    nodeId: null,
    providerThreadId: null,
    providerTurnId: null,
    nativeItemRef: null,
    parentItemId: null,
    ordinal: 1,
    status: "running",
    title: "Ran command",
    startedAt: NOW,
    completedAt: null,
    updatedAt: NOW,
    type: "command_execution",
    ...overrides,
  };
}

describe("findBackgroundTaskTurnItem", () => {
  it("matches ACP / Antigravity tool-scoped nativeItemRef and turn item id", () => {
    const item = makeCommandItem({
      id: TurnItemId.make(
        "turn-item:provider:antigravity:native-item:provider-instance%3Aantigravity%3Ad91d5415%3Atool%3Acall_1938863551459557749",
      ),
      nativeItemRef: {
        driver: ProviderDriverKind.make("antigravity"),
        nativeId: "provider-instance:antigravity:d91d5415:tool:call_1938863551459557749",
        strength: "weak",
      },
      input: "vp build && git push origin main",
    });

    const found = findBackgroundTaskTurnItem([item], {
      taskId: "call_1938863551459557749",
      kind: "command",
      description: "vp build && git push origin main",
      awaited: true,
    });

    expect(found).toBe(item);
  });

  it("matches by turn item id suffix even when nativeItemRef is absent", () => {
    const item = makeCommandItem({
      id: TurnItemId.make(
        "turn-item:provider:antigravity:native-item:session-1%3Atool%3Acall_abc123",
      ),
      nativeItemRef: null,
      input: "npm test",
    });

    const found = findBackgroundTaskTurnItem([item], {
      taskId: "call_abc123",
      kind: "command",
      description: "npm test",
    });

    expect(found).toBe(item);
  });

  it("falls back to an active command_execution matching runId and command text", () => {
    const runId = RunId.make("run:1");
    const older = makeCommandItem({
      id: TurnItemId.make("cmd-old"),
      runId,
      status: "completed",
      input: "pnpm dev",
    });
    const active = makeCommandItem({
      id: TurnItemId.make("cmd-live"),
      runId,
      status: "running",
      input: "pnpm dev",
    });

    const found = findBackgroundTaskTurnItem([older, active], {
      taskId: "term-42",
      runId,
      kind: "command",
      description: "pnpm dev",
    });

    expect(found).toBe(active);
  });

  it("resolves output targets for active and settled command_execution items", () => {
    const completed = makeCommandItem({
      id: TurnItemId.make("cmd-bg-claude"),
      status: "completed",
      input: "sleep 30 && echo done",
      output: "Command running in background",
    });

    expect(
      resolveBackgroundCommandOutputTarget({
        task: {
          taskId: "bg-1",
          nativeItemId: "toolu_1",
          kind: "command",
          description: "sleep 30 && echo done",
        },
        item: completed,
        threadId: THREAD_ID,
        label: "sleep 30 && echo done",
      }),
    ).toEqual({
      taskId: "bg-1",
      label: "sleep 30 && echo done",
      command: "sleep 30 && echo done",
      threadId: THREAD_ID,
      itemId: completed.id,
      active: false,
      fallbackOutput: "Command running in background",
    });
  });
});
