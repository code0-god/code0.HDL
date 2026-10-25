import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { executeLab } from "../lib/lab/client.ts";
import { BROWSER_EXECUTION_LIMITS } from "../lib/lab/execution.ts";

const originalWorker = globalThis.Worker;
const originalFetch = globalThis.fetch;
const files = [{ name: "Main.v", content: "module main; endmodule" }];
const command = "iverilog -g2012 -o sim.vvp Main.v && vvp sim.vvp";
const success = { stdout: "done\n", stderr: "", compileStderr: "", vcd: null, failed: false };
const asyncTest = { timeout: 5_000 };

afterEach(() => {
  if (originalWorker === undefined) delete globalThis.Worker;
  else globalThis.Worker = originalWorker;
  globalThis.fetch = originalFetch;
});

function installWorker(onConstruct) {
  const created = Promise.withResolvers();
  const posted = Promise.withResolvers();
  globalThis.Worker = class {
    onmessage = null;
    onerror = null;
    onmessageerror = null;
    terminated = 0;
    request = null;
    constructor(url, options) {
      this.url = url;
      this.options = options;
      onConstruct?.();
      created.resolve(this);
    }
    postMessage(request) {
      this.request = request;
      posted.resolve(this);
    }
    terminate() { this.terminated++; }
    emit(data) { this.onmessage?.({ data }); }
  };
  return { created: created.promise, posted: posted.promise };
}

function forbidServer() {
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    throw new Error("Unexpected server execution");
  };
  return () => calls;
}

test("Verilog defaults to one module Worker and preserves its result without uploading source", asyncTest, async () => {
  const calls = forbidServer();
  const fixture = installWorker();
  const phases = [];
  const pending = executeLab(command, files, "verilog", { onPhase: (phase) => phases.push(phase) });
  const worker = await fixture.posted;
  assert.match(worker.url.pathname, /verilog\.worker\.ts$/);
  assert.deepEqual(worker.options, { type: "module" });
  assert.deepEqual(worker.request, { type: "run", command, files });
  worker.emit({ type: "phase", phase: "simulating" });
  worker.emit({ type: "result", result: success });
  assert.deepEqual(await pending, success);
  assert.deepEqual(phases, ["simulating"]);
  assert.equal(worker.terminated, 1);
  assert.equal(calls(), 0);
});

test("an aborted browser job settles once and ignores late result and phase events", asyncTest, async () => {
  const calls = forbidServer();
  const fixture = installWorker();
  const controller = new AbortController();
  const phases = [];
  const pending = executeLab(command, files, "verilog", {
    signal: controller.signal, onPhase: (phase) => phases.push(phase),
  });
  const worker = await fixture.posted;
  const queuedHandler = worker.onmessage;
  controller.abort();
  queuedHandler({ data: { type: "result", result: success } });
  queuedHandler({ data: { type: "phase", phase: "simulating" } });
  assert.equal((await pending).failure, "cancelled");
  assert.equal(worker.terminated, 1);
  assert.deepEqual(phases, []);
  assert.equal(calls(), 0);
});

test("an already aborted request creates no Worker or server request", asyncTest, async () => {
  const calls = forbidServer();
  let constructions = 0;
  installWorker(() => { constructions++; });
  const controller = new AbortController();
  controller.abort();
  assert.equal((await executeLab(command, files, "verilog", { signal: controller.signal })).failure, "cancelled");
  assert.equal(constructions, 0);
  assert.equal(calls(), 0);
});

test("abort during Worker creation terminates before posting source", asyncTest, async () => {
  const calls = forbidServer();
  const controller = new AbortController();
  const fixture = installWorker(() => controller.abort());
  const result = await executeLab(command, files, "verilog", { signal: controller.signal });
  const worker = await fixture.created;
  assert.equal(result.failure, "cancelled");
  assert.equal(worker.request, null);
  assert.equal(worker.terminated, 1);
  assert.equal(calls(), 0);
});

test("browser deadline terminates a non-responsive Worker", asyncTest, async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const calls = forbidServer();
  const fixture = installWorker();
  const pending = executeLab(command, files, "verilog");
  const worker = await fixture.posted;
  t.mock.timers.tick(BROWSER_EXECUTION_LIMITS.timeoutMs);
  assert.equal((await pending).failure, "timeout");
  assert.equal(worker.terminated, 1);
  assert.equal(calls(), 0);
});

test("invalid Worker output fails locally and still terminates the job", asyncTest, async () => {
  const calls = forbidServer();
  const fixture = installWorker();
  const pending = executeLab(command, files, "verilog");
  const worker = await fixture.posted;
  worker.emit({ type: "result", result: { ...success, vcd: 42 } });
  assert.equal((await pending).failure, "engine-error");
  assert.equal(worker.terminated, 1);
  assert.equal(calls(), 0);
});

test("Worker errors fail locally without a fallback request", asyncTest, async () => {
  const calls = forbidServer();
  const fixture = installWorker();
  const pending = executeLab(command, files, "verilog");
  const worker = await fixture.posted;
  let prevented = false;
  worker.onerror({ preventDefault() { prevented = true; } });
  assert.equal((await pending).failure, "engine-error");
  assert.equal(prevented, true);
  assert.equal(worker.terminated, 1);
  assert.equal(calls(), 0);
});

test("unsupported commands and toolchains do not start any execution", asyncTest, async () => {
  const calls = forbidServer();
  let constructions = 0;
  installWorker(() => { constructions++; });
  assert.equal((await executeLab("echo hello", files, "verilog")).failure, "unsupported-command");
  assert.equal((await executeLab(command, files, "bsv", { backend: "browser" })).failure, "invalid-input");
  assert.equal(constructions, 0);
  assert.equal(calls(), 0);
});

test("a browser without Worker support reports unavailability instead of uploading source", asyncTest, async () => {
  const calls = forbidServer();
  delete globalThis.Worker;
  assert.equal((await executeLab(command, files, "verilog")).failure, "engine-unavailable");
  assert.equal(calls(), 0);
});

test("explicit Server keeps the existing shell payload and waveform normalization", asyncTest, async () => {
  const requests = [];
  const controller = new AbortController();
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    return Response.json({
      compile: { stderr: "compile warning" },
      run: { code: 0, stdout: "hello\n---BEGIN VCD---\neA==\n---END VCD---\n", stderr: "warning\n" },
    });
  };
  const result = await executeLab(command, files, "verilog", { backend: "server", signal: controller.signal });
  assert.deepEqual(result, {
    stdout: "hello", stderr: "warning\n", compileStderr: "compile warning",
    vcd: "eA==", failed: false, message: undefined,
  });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "/api/lab/execute");
  assert.equal(requests[0].options.signal, controller.signal);
  assert.deepEqual(JSON.parse(requests[0].options.body), {
    language: "lab", toolchain: "verilog",
    files: [{ name: "main.sh", content: command }, ...files],
  });
});

test("BSV and Chisel remain server-backed by default", asyncTest, async () => {
  const seen = [];
  let constructions = 0;
  installWorker(() => { constructions++; });
  globalThis.fetch = async (_url, options) => {
    seen.push(JSON.parse(options.body).toolchain);
    return Response.json({ run: { code: 0, stdout: "ok\n", stderr: "" } });
  };
  for (const language of ["bsv", "chisel"]) {
    assert.equal((await executeLab("echo ok", files, language)).failed, false);
  }
  assert.deepEqual(seen, ["bsv", "chisel"]);
  assert.equal(constructions, 0);
});
