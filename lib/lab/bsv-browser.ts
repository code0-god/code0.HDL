import { executeBrowserWorker } from "./browser-worker.ts";
import { parseBsvCommand } from "./bsv-command.ts";
import { executionFailure } from "./execution.ts";
import type { LabExecutionOptions, LabExecutionResult } from "./execution.ts";
import type { LabFile } from "./runtimes.ts";

export function executeBsv(
  command: string,
  files: readonly LabFile[],
  options: LabExecutionOptions = {}
): Promise<LabExecutionResult> {
  if (options.signal?.aborted) return Promise.resolve(executionFailure("cancelled"));
  const parsed = parseBsvCommand(command, files);
  if (!parsed.ok) return Promise.resolve(executionFailure(parsed.failure));
  return executeBrowserWorker(
    () => new Worker("/wasm/bsc/2026.07.1-stp-1/worker.js?observation=1", { type: "module" }),
    { type: "run", command, files: parsed.files }, options,
  );
}
