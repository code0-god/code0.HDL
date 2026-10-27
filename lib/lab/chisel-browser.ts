import manifest from "../chisel-runtime/manifest.json" with { type: "json" };
import { parseChiselCommand } from "./chisel-command.ts";
import { executionFailure, isLabExecutionResult } from "./execution.ts";
import type { LabExecutionOptions, LabExecutionResult } from "./execution.ts";
import type { LabFile } from "./runtimes.ts";

const PHASE_BOUNDS: Readonly<Record<string, number>> = {
  init: 120_000, prepare: 120_000, compile: 180_000, run: 180_000, cleanup: 120_000,
};

type Attempt = Readonly<{ result: LabExecutionResult; retry: boolean }>;

function runFrame(request: object, options: LabExecutionOptions): Promise<Attempt> {
  return new Promise((resolve) => {
    let frame: HTMLIFrameElement | null = document.createElement("iframe");
    let source: Window | null = null;
    let settled = false;
    let phase = "init";
    let timer: ReturnType<typeof setTimeout>;
    const id = crypto.randomUUID();
    const finish = (result: LabExecutionResult, retry = false) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", cancel);
      window.removeEventListener("message", receive);
      if (frame) {
        frame.onload = null;
        frame.onerror = null;
        frame.remove();
      }
      // Detached CheerpJ realms must become unreachable, not merely disconnected.
      frame = null;
      source = null;
      resolve({ result, retry });
    };
    const cancel = () => finish(executionFailure("cancelled"));
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => finish(executionFailure("timeout"), phase !== "cleanup"), PHASE_BOUNDS[phase]);
    };
    const receive = (event: MessageEvent<unknown>) => {
      if (settled || event.origin !== location.origin || event.source !== source) return;
      const data = event.data;
      if (typeof data !== "object" || data === null || !("chisel" in data) ||
          data.chisel !== id || !("type" in data)) return;
      if (data.type === "phase" && "phase" in data && typeof data.phase === "string" &&
          Object.prototype.hasOwnProperty.call(PHASE_BOUNDS, data.phase)) {
        phase = data.phase;
        arm();
        options.onPhase?.(phase === "compile" ? "chisel-compiling" :
          phase === "run" ? "simulating" : phase === "cleanup" ? "finishing" : "chisel-loading");
      } else if (data.type === "result" && "result" in data && isLabExecutionResult(data.result)) {
        finish(data.result);
      } else {
        finish(executionFailure("engine-error"));
      }
    };
    window.addEventListener("message", receive);
    options.signal?.addEventListener("abort", cancel, { once: true });
    if (options.signal?.aborted) { cancel(); return; }
    frame.hidden = true;
    frame.title = "Chisel execution";
    frame.src = "/chisel/frame.html";
    frame.onload = () => source?.postMessage({ type: "start", id, request, manifest }, location.origin);
    frame.onerror = () => finish(executionFailure("engine-unavailable"));
    arm();
    document.body.append(frame);
    source = frame.contentWindow;
  });
}

export async function executeChisel(
  command: string, files: readonly LabFile[], options: LabExecutionOptions = {},
): Promise<LabExecutionResult> {
  if (options.signal?.aborted) return executionFailure("cancelled");
  const parsed = parseChiselCommand(command, files);
  if (!parsed.ok) return executionFailure(parsed.failure);
  if (typeof document === "undefined" || typeof navigator === "undefined" || !navigator.locks)
    return executionFailure("engine-unavailable");
  options.onPhase?.("queued");
  try {
    // Shared /files storage belongs to one job across every tab at this origin.
    return await navigator.locks.request("code0-chisel-isolation",
      options.signal ? { signal: options.signal } : {}, async () => {
        if (options.signal?.aborted) return executionFailure("cancelled");
        options.onPhase?.("chisel-loading");
        const request = { command, ...parsed };
        const first = await runFrame(request, options);
        if (!first.retry || options.signal?.aborted) return first.result;
        options.onPhase?.("retrying");
        return (await runFrame(request, options)).result;
      });
  } catch {
    return executionFailure(options.signal?.aborted ? "cancelled" : "engine-unavailable");
  }
}
