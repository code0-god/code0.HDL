import { executionFailure } from "./execution.ts";
import type { LabExecutionOptions, LabExecutionResult } from "./execution.ts";
import type { LabFile } from "./runtimes.ts";
import { parseVerilogCommand } from "./verilog-command.ts";
import { executeBrowserWorker } from "./browser-worker.ts";

export function executeVerilog(
  command: string,
  files: readonly LabFile[],
  options: LabExecutionOptions = {}
): Promise<LabExecutionResult> {
  if (options.signal?.aborted) return Promise.resolve(executionFailure("cancelled"));
  const parsed = parseVerilogCommand(command, files);
  if (!parsed.ok) return Promise.resolve(executionFailure(parsed.failure));
  return executeBrowserWorker(
    () => new Worker(new URL("./verilog.worker.ts", import.meta.url), { type: "module" }),
    { type: "run", command, files: parsed.files }, options,
  );
}
