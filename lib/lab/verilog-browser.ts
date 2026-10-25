import {
  BROWSER_EXECUTION_LIMITS,
  executionFailure,
  isLabExecutionPhase,
  isLabExecutionResult,
} from "./execution.ts";
import type { LabExecutionOptions, LabExecutionResult, VerilogWorkerRequest } from "./execution.ts";
import type { LabFile } from "./runtimes.ts";
import { parseVerilogCommand } from "./verilog-command.ts";

export function executeVerilog(
  command: string,
  files: readonly LabFile[],
  options: LabExecutionOptions = {}
): Promise<LabExecutionResult> {
  if (options.signal?.aborted) return Promise.resolve(executionFailure("cancelled"));
  const parsed = parseVerilogCommand(command, files);
  if (!parsed.ok) return Promise.resolve(executionFailure(parsed.failure));
  if (typeof Worker === "undefined") return Promise.resolve(executionFailure("engine-unavailable"));

  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./verilog.worker.ts", import.meta.url), { type: "module" });
    } catch {
      resolve(executionFailure("engine-unavailable"));
      return;
    }

    let settled = false;
    const finish = (result: LabExecutionResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(deadline);
      options.signal?.removeEventListener("abort", cancel);
      worker.onmessage = null;
      worker.onerror = null;
      worker.onmessageerror = null;
      worker.terminate();
      resolve(result);
    };
    const cancel = () => finish(executionFailure("cancelled"));
    const deadline = setTimeout(
      () => finish(executionFailure("timeout")),
      BROWSER_EXECUTION_LIMITS.timeoutMs
    );

    worker.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (settled) return;
      if (typeof data !== "object" || data === null || !("type" in data)) {
        finish(executionFailure("engine-error"));
        return;
      }
      if (data.type === "phase" && "phase" in data && isLabExecutionPhase(data.phase)) {
        options.onPhase?.(data.phase);
        return;
      }
      if (data.type === "result" && "result" in data && isLabExecutionResult(data.result)) {
        finish(data.result);
        return;
      }
      finish(executionFailure("engine-error"));
    };
    worker.onerror = (event) => {
      event.preventDefault();
      finish(executionFailure("engine-error"));
    };
    worker.onmessageerror = () => finish(executionFailure("engine-error"));
    options.signal?.addEventListener("abort", cancel, { once: true });
    if (options.signal?.aborted) {
      cancel();
      return;
    }

    const request: VerilogWorkerRequest = { type: "run", command, files: parsed.files };
    try {
      worker.postMessage(request);
    } catch {
      finish(executionFailure("engine-error"));
    }
  });
}
