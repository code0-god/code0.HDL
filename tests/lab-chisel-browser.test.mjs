import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { parse } from "yaml";
import { executeLab } from "../lib/lab/client.ts";
import { parseChiselCommand, CHISEL_COMMAND } from "../lib/lab/chisel-command.ts";
import { PRESETS } from "../lib/lab/presets.ts";
import { allExamples } from "./lab-helpers.mjs";
import { readDemo } from "../scripts/generate-home-preview.mjs";

const files = [{ name: "Main.scala", content: "object Main extends App { println(42) }" }];
const success = { stdout: "42\n", stderr: "", compileStderr: "", vcd: null, failed: false };
const saved = Object.fromEntries(["window", "document", "navigator", "location", "fetch"].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
afterEach(() => {
  for (const [key, descriptor] of Object.entries(saved)) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete globalThis[key];
  }
});

function browser() {
  const frames = [], messages = [], waiters = [];
  const window = new EventTarget();
  const next = () => messages.length ? Promise.resolve(messages.shift()) : new Promise((resolve) => waiters.push(resolve));
  const document = {
    createElement() {
      const frame = { removed: 0, onload: null, onerror: null,
        remove() { this.removed++; },
        contentWindow: { postMessage(message) {
          frame.request = message;
          const waiter = waiters.shift();
          if (waiter) waiter(frame); else messages.push(frame);
        } },
      };
      frames.push(frame);
      return frame;
    },
    body: { append(frame) { queueMicrotask(() => frame.onload?.()); } },
  };
  for (const [key, value] of Object.entries({
    window, document, location: { origin: "http://localhost" },
    navigator: { locks: { request: async (_name, _options, run) => run() } },
    fetch: () => { throw new Error("Public source upload"); },
  })) Object.defineProperty(globalThis, key, { configurable: true, value });
  const emit = (frame, data, overrides = {}) => {
    const event = new Event("message");
    Object.assign(event, { origin: "http://localhost", source: frame.contentWindow, data: { chisel: frame.request.id, ...data }, ...overrides });
    window.dispatchEvent(event);
  };
  return { frames, next, emit };
}

test("all 70 canonical public commands translate without changing sources or compiler flags", () => {
  const inputs = allExamples().filter((x) => x.language === "chisel").map((x) => x.example);
  inputs.push(readDemo().find((x) => x.id === "chisel"), PRESETS.find((x) => x.id === "chisel"));
  for (const path of readdirSync("practice/chisel", { recursive: true }).filter((x) => x.endsWith("problem.yaml"))) {
    const meta = parse(readFileSync(join("practice/chisel", path), "utf8"));
    inputs.push({ command: meta.runCommand, files: [{ name: "Main.scala", content: readFileSync(join("practice/chisel", dirname(path), "starter/Main.scala"), "utf8") }] });
  }
  assert.equal(inputs.length, 70);
  for (const input of inputs) {
    const result = parseChiselCommand(input.command, input.files);
    assert.equal(result.ok, true, input.command);
    assert.deepEqual(result.files, input.files);
    assert.deepEqual(result.flags, input.command === "bash build.sh" ? [] : ["-language:reflectiveCalls"]);
    assert.equal(result.copyFirstVcd, input.command === "bash build.sh");
  }
});

test("unsupported commands, scripts, duplicate names and unsafe files fail before execution", () => {
  for (const [command, source] of [
    ["echo hi", files], [CHISEL_COMMAND + " && curl remote", files],
    ["bash build.sh", [...files, { name: "build.sh", content: "echo hi" }]],
    [CHISEL_COMMAND, [...files, ...files]],
    [CHISEL_COMMAND, [{ name: "../Main.scala", content: "" }]],
  ]) assert.equal(parseChiselCommand(command, source).ok, false);
});

test("client dispatch uses one fresh iframe, returns output, and releases it", { timeout: 5000 }, async () => {
  const b = browser();
  const phases = [];
  const pending = executeLab(CHISEL_COMMAND, files, "chisel", { onPhase: (phase) => phases.push(phase), backend: "server" });
  const frame = await b.next();
  assert.equal(frame.src, "/chisel/frame.html");
  assert.deepEqual(frame.request.request.files, files);
  b.emit(frame, { type: "phase", phase: "compile" });
  b.emit(frame, { type: "result", result: success });
  assert.deepEqual(await pending, success);
  assert.equal(frame.removed, 1);
  assert.equal(frame.onload, null);
  assert.deepEqual(phases, ["queued", "chisel-loading", "chisel-compiling"]);
});

test("Stop removes the frame and ignores stale or forged results", { timeout: 5000 }, async () => {
  const b = browser(), controller = new AbortController();
  const pending = executeLab(CHISEL_COMMAND, files, "chisel", { signal: controller.signal });
  const frame = await b.next();
  b.emit(frame, { type: "result", result: success }, { source: {} });
  controller.abort();
  b.emit(frame, { type: "result", result: success });
  assert.equal((await pending).failure, "cancelled");
  assert.equal(frame.removed, 1);
  const recovery = executeLab(CHISEL_COMMAND, files, "chisel");
  const fresh = await b.next();
  assert.notEqual(fresh.request.id, frame.request.id);
  b.emit(fresh, { type: "result", result: success });
  assert.deepEqual(await recovery, success);
});

for (const [phase, bound] of [["init", 120000], ["prepare", 120000], ["compile", 180000], ["run", 180000]]) {
  test(`${phase} watchdog retries once in a fresh iframe then reports timeout`, { timeout: 5000 }, async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const b = browser();
    const pending = executeLab(CHISEL_COMMAND, files, "chisel");
    const first = await b.next();
    b.emit(first, { type: "phase", phase });
    t.mock.timers.tick(bound);
    const second = await b.next();
    assert.equal(first.removed, 1);
    b.emit(second, { type: "phase", phase });
    t.mock.timers.tick(bound);
    assert.equal((await pending).failure, "timeout");
    assert.equal(b.frames.length, 2);
    assert.equal(second.removed, 1);
  });
}

test("compiler diagnostics are not automatically retried", { timeout: 5000 }, async () => {
  const b = browser();
  const pending = executeLab(CHISEL_COMMAND, files, "chisel");
  const frame = await b.next();
  const result = { ...success, stdout: "", compileStderr: "error: expected identifier", failed: true };
  b.emit(frame, { type: "result", result });
  assert.deepEqual(await pending, result);
  assert.equal(b.frames.length, 1);
});
