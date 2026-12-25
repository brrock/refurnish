import type { ThreadStructure } from "@t3tools/client-runtime/state/shell";
import { commandDisplayText } from "@t3tools/client-runtime/work-log/command-label";
import {
  isOrchestrationV2WorkActive,
  type OrchestrationV2PendingBackgroundTask,
  type ThreadId,
  type TurnItemId,
} from "@t3tools/contracts";

type BackgroundTurnItem = ThreadStructure["turnItems"][number];

export type BackgroundCommandOutputTarget = {
  readonly taskId: string;
  readonly label: string;
  readonly command: string | undefined;
  readonly threadId: ThreadId;
  readonly itemId: TurnItemId;
  readonly active: boolean;
  readonly fallbackOutput: string | null;
};

/** Matches a pending background task to its turn item, including ACP tool-scoped native ids. */
export function findBackgroundTaskTurnItem(
  turnItems: ThreadStructure["turnItems"],
  task: OrchestrationV2PendingBackgroundTask,
): BackgroundTurnItem | undefined {
  if (task.itemId !== undefined) {
    return turnItems.findLast((candidate) => candidate.id === task.itemId);
  }
  const itemKey = task.nativeItemId ?? task.taskId;
  const direct = turnItems.findLast(
    (candidate) =>
      candidate.id === itemKey ||
      candidate.nativeItemRef?.nativeId === itemKey ||
      (task.kind === "subagent" &&
        candidate.type === "subagent" &&
        candidate.subagentId === task.taskId),
  );
  if (direct !== undefined) {
    return direct;
  }

  const toolNativeSuffix = `:tool:${itemKey}`;
  const toolIdSuffix = `%3Atool%3A${encodeURIComponent(itemKey)}`;
  const scopedTool = turnItems.findLast(
    (candidate) =>
      candidate.nativeItemRef?.nativeId?.endsWith(toolNativeSuffix) === true ||
      candidate.id.endsWith(toolIdSuffix),
  );
  if (scopedTool !== undefined) {
    return scopedTool;
  }

  if (task.kind === "command" || task.kind === "monitor") {
    const expected = (task.command ?? task.description)?.trim();
    if (expected) {
      const expectedDisplay = commandDisplayText(expected);
      return turnItems.findLast(
        (candidate) =>
          candidate.type === "command_execution" &&
          isOrchestrationV2WorkActive(candidate.status) &&
          (task.runId === undefined || candidate.runId === task.runId) &&
          (candidate.input.trim() === expected ||
            commandDisplayText(candidate.input) === expectedDisplay),
      );
    }
  }

  return undefined;
}

export function resolveBackgroundCommandOutputTarget(input: {
  readonly task: OrchestrationV2PendingBackgroundTask;
  readonly item: BackgroundTurnItem | undefined;
  readonly threadId: ThreadId;
  readonly label: string;
}): BackgroundCommandOutputTarget | null {
  const { task, item, threadId, label } = input;
  if (item?.type !== "command_execution") {
    return null;
  }
  return {
    taskId: task.taskId,
    label,
    command: task.command ?? item.input,
    threadId: task.sourceThreadId ?? item.threadId ?? threadId,
    itemId: item.id,
    active: isOrchestrationV2WorkActive(item.status),
    fallbackOutput: item.output ?? null,
  };
}
