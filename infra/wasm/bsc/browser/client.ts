import { BROWSER_EXECUTION_LIMITS } from "@/lib/lab/execution";

interface RunRecord {
  readonly id: number;
  readonly phases: string[];
  compiled: unknown;
  result: unknown;
  terminated: boolean;
}

// Deliberately local to the prototype page, not a second product execution API.
const records: RunRecord[] = [];
let active: (() => void) | undefined;

function run(request: unknown, stopAtPhase?: string): Promise<unknown> {
  active?.();
  const worker = new Worker(new URL("./worker.js", location.href), { type: "module" });
  const record: RunRecord = {
    id: records.length, phases: [], compiled: null, result: null, terminated: false,
  };
  records.push(record);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.onmessage = null;
      worker.onerror = null;
      worker.terminate();
      record.terminated = true;
      record.result = result;
      if (active === cancel) active = undefined;
      const output = document.querySelector("pre");
      if (output) output.textContent = JSON.stringify({ record, result }, null, 2);
      resolve(result);
    };
    const cancel = () => finish({ failed: true, failure: "cancelled", vcd: null });
    const timer = setTimeout(() => finish({
      failed: true, failure: "timeout", vcd: null,
    }), BROWSER_EXECUTION_LIMITS.timeoutMs);
    active = cancel;
    worker.onmessage = (event: MessageEvent<unknown>) => {
      const message = event.data;
      if (typeof message !== "object" || message === null || !("type" in message)) {
        finish({ failed: true, failure: "invalid-worker-response", vcd: null });
        return;
      }
      switch (message.type) {
        case "phase":
          if ("phase" in message && typeof message.phase === "string") {
            record.phases.push(message.phase);
            if (message.phase === stopAtPhase) cancel();
          }
          break;
        case "compiled":
          if ("compile" in message) record.compiled = message.compile;
          break;
        case "result":
          if ("result" in message) finish(message.result);
          break;
        case "error":
          finish({
            failed: true, failure: "engine-error", vcd: null,
            message: "message" in message ? message.message : "Unknown Worker error",
          });
          break;
        default:
          finish({ failed: true, failure: "invalid-worker-response", vcd: null });
      }
    };
    worker.onerror = (error) => finish({
      failed: true, failure: "engine-error", message: error.message, vcd: null,
    });
    worker.postMessage(request);
  });
}

Object.assign(globalThis, {
  bsvPrototype: { run, stop: () => active?.(), records },
});
