import { executionFailure } from "./execution.ts";
import type { VerilogWorkerResponse } from "./execution.ts";
import { parseVerilogCommand } from "./verilog-command.ts";
import { executeVerilogJob } from "./verilog-engine.ts";

declare const self: {
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  readonly location: { readonly origin: string };
  postMessage(message: VerilogWorkerResponse): void;
};

const assets = new URL("/wasm/iverilog/11.0-84b4ebe-1/", self.location.origin);

self.onmessage = async ({ data }) => {
  // One job owns this Worker; the host terminates it after result or cancellation.
  self.onmessage = null;
  if (typeof data !== "object" || data === null || !("type" in data) || data.type !== "run" ||
    !("command" in data) || typeof data.command !== "string" || !("files" in data)) {
    self.postMessage({ type: "result", result: executionFailure("invalid-input") });
    return;
  }
  const plan = parseVerilogCommand(data.command, data.files);
  if (!plan.ok) {
    self.postMessage({ type: "result", result: executionFailure(plan.failure) });
    return;
  }
  const result = await executeVerilogJob(
    plan, assets, (phase) => self.postMessage({ type: "phase", phase })
  );
  self.postMessage({ type: "result", result });
};
