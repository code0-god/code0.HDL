/**
 * Real Home/Lab/Practice -> executeLab -> native Workers -> shipped BSC/Icarus WASM.
 * No Piston required. The rendered helper owns its disposable Next/Chrome.
 * Run serially with other rendered suites; each job has a fresh native Worker.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";
import { allExamples, extractWaveform } from "./lab-helpers.mjs";
import { createRenderedNext } from "./helpers/rendered-next.mjs";
import { PRESETS } from "../lib/lab/presets.ts";

const JOB_MS = 135_000;
const harness = createRenderedNext("verilog-wasm", { timeoutMs: 150_000 });
const corpus = allExamples().filter(({ language }) => language === "verilog");
const bsvCorpus = allExamples().filter(({ language }) => language === "bsv");
const vcdSource = readFileSync(new URL("../lib/lab/vcd.ts", import.meta.url), "utf8");
const { parseVcd } = await import(`data:text/javascript;base64,${Buffer.from(
  ts.transpileModule(vcdSource, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
  }).outputText,
).toString("base64")}`);
const preview = JSON.parse(readFileSync(new URL("../content/home/preview.json", import.meta.url), "utf8"));

// Observation only: native construction, messages, and termination are forwarded
// unchanged. No result, phase, compiler, request, or asset response is replaced.
function installObserver() {
  const NativeWorker = window.Worker;
  const nativeFetch = window.fetch;
  const events = new EventTarget();
  const live = new Map();
  const records = [];
  const executeCalls = [];
  const emit = () => events.dispatchEvent(new Event("change"));
  const observer = {
    records,
    executeCalls,
    until(check, trigger, timeoutMs = 135_000) {
      return new Promise((resolve, reject) => {
        const finish = (error, value) => {
          clearTimeout(timer);
          events.removeEventListener("change", read);
          error ? reject(error) : resolve(value);
        };
        const read = () => {
          try {
            const value = check();
            if (value) finish(null, value);
          } catch (error) {
            finish(error);
          }
        };
        const timer = setTimeout(() => finish(new Error("native Worker observation timed out")), timeoutMs);
        events.addEventListener("change", read);
        try {
          trigger();
          read();
        } catch (error) {
          finish(error);
        }
      });
    },
    stopAll() {
      for (const worker of live.values()) worker.terminate();
    },
  };
  window.Worker = new Proxy(NativeWorker, {
    construct(target, args, newTarget) {
      const worker = Reflect.construct(target, args, newTarget);
      const record = {
        id: records.length,
        url: String(args[0]),
        options: args[1],
        request: null,
        phases: [],
        result: null,
        errors: [],
        terminated: false,
      };
      records.push(record);
      live.set(record.id, worker);
      worker.addEventListener("message", ({ data }) => {
        if (data?.type === "phase") record.phases.push(data.phase);
        if (data?.type === "result") record.result = data.result;
        emit();
      });
      worker.addEventListener("error", (event) => {
        record.errors.push(event.message);
        emit();
      });
      const postMessage = worker.postMessage;
      worker.postMessage = function (...messageArgs) {
        const returned = Reflect.apply(postMessage, this, messageArgs);
        record.request = messageArgs[0];
        emit();
        return returned;
      };
      const terminate = worker.terminate;
      worker.terminate = function (...terminateArgs) {
        const returned = Reflect.apply(terminate, this, terminateArgs);
        record.terminated = true;
        live.delete(record.id);
        emit();
        return returned;
      };
      emit();
      return worker;
    },
  });
  window.fetch = function (...args) {
    const input = args[0];
    const url = new URL(input instanceof Request ? input.url : String(input), location.href);
    if (url.pathname === "/api/lab/execute") executeCalls.push(url.href);
    return Reflect.apply(nativeFetch, this, args);
  };
  window.__verilogWasmObservation = observer;
}

let started = false;
test.before(async () => {
  await harness.start();
  started = true;
  await harness.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${installObserver})()` });
  const cookie = await harness.send("Network.setCookie", {
    name: "hdl", value: "verilog", url: `http://127.0.0.1:${harness.state.port}`,
  });
  assert.equal(cookie.success, true);
  await harness.navigate("/", {
    locale: "en",
    width: 1280,
    ready: `document.querySelector('[data-home-demo-language="verilog"][aria-selected="true"]') !== null &&
      document.querySelector("[data-home-demo] .cm-content") !== null`,
  });
});
test.after(async () => {
  try {
    if (started) await harness.evaluate("window.__verilogWasmObservation?.stopAll()");
  } finally {
    await harness.close();
  }
});

function loadDetail(id, example, runtime = "verilog") {
  return { id, label: id, runtime, command: example.command, files: example.files };
}

function fixture(id, content, command = "iverilog -g2012 -o sim Adversary.v && vvp sim") {
  return loadDetail(`wasm-regression/${id}`, { command, files: [{ name: "Adversary.v", content }] });
}

async function runLab(detail, stopAtSimulation = false) {
  return harness.evaluate(`(() => {
    const observer = window.__verilogWasmObservation;
    const first = observer.records.length;
    return observer.until(() => {
      const record = observer.records[first];
      return record && (${stopAtSimulation
        ? 'record.phases.includes("simulating")'
        : "record.result !== null && record.terminated"}) ? record : null;
    }, () => window.dispatchEvent(new CustomEvent("code0hdl:load", {
      detail: ${JSON.stringify(detail)}
    })), ${JOB_MS});
  })()`);
}

async function labIdle() {
  await harness.waitFor(`document.querySelector('[role="dialog"] input') !== null &&
    document.querySelector('[role="dialog"] input').readOnly === false`);
  assert.equal(await harness.evaluate('document.querySelector("[data-execution-backend]")'), null);
}

async function assertLocal() {
  assert.deepEqual(await harness.evaluate("window.__verilogWasmObservation.executeCalls"), [],
    "browser execution must never upload a job or fall back to /api/lab/execute");
}

async function assertLocalRejection(detail) {
  const before = await harness.evaluate("window.__verilogWasmObservation.records.length");
  await harness.evaluate(`new Promise((resolve, reject) => {
    const read = () => {
      const dialog = document.querySelector('[role="dialog"]');
      const input = dialog?.querySelector("input");
      if (input && !input.readOnly && dialog.querySelector("div.inline-block.rounded.border") &&
        dialog.textContent.includes(${JSON.stringify(detail.command)})) {
        observer.disconnect(); clearTimeout(timer); resolve(true);
      }
    };
    const observer = new MutationObserver(read);
    const timer = setTimeout(() => {
      observer.disconnect(); reject(new Error("local rejection was not rendered"));
    }, 20_000);
    observer.observe(document.documentElement, {
      childList: true, attributes: true, subtree: true, characterData: true,
    });
    window.dispatchEvent(new CustomEvent("code0hdl:load", { detail: ${JSON.stringify(detail)} }));
    read();
  })`);
  assert.equal(await harness.evaluate("window.__verilogWasmObservation.records.length"), before);
  await assertLocal();
}

function assertWorker(record, detail, phases = ["loading", "compiling", "simulating"]) {
  assert.deepEqual(record.errors, [], "native Worker emitted an error");
  assert.equal(record.terminated, true, "host must terminate the completed Worker");
  assert.deepEqual(record.phases, phases);
  assert.equal(new URL(record.url, `http://127.0.0.1:${harness.state.port}`).origin,
    `http://127.0.0.1:${harness.state.port}`);
  assert.deepEqual(record.request, { type: "run", command: detail.command, files: detail.files },
    "commands and original metadata filenames must reach the compiler unchanged");
}

function assertSuccess(record, marker) {
  assert.equal(record.result.failed, false, JSON.stringify(record.result));
  assert.equal(record.result.failure, undefined);
  if (marker) assert.match(record.result.stdout, marker);
}

function assertWaveform(result, label) {
  assert.equal(typeof result.vcd, "string", `${label}: missing base64 VCD`);
  const bytes = extractWaveform(`---BEGIN VCD---\n${result.vcd}\n---END VCD---`);
  assert.ok(bytes?.length, `${label}: empty VCD`);
  const text = bytes.toString("utf8");
  assert.match(text, /\$var\s/, `${label}: no signal declarations`);
  assert.match(text, /^#\d+/m, `${label}: no value-change section`);
  const parsed = parseVcd(text);
  assert.ok(parsed, `${label}: application VCD parser rejected the waveform`);
  assert.ok(parsed.signals.length > 0);
  assert.ok(parsed.signals.some((signal) => signal.changes.length > 1));
  assert.ok(parsed.endTime > parsed.startTime);
}

const clean = fixture("clean", `module tb;
  initial begin $display("CLEAN_JOB"); $finish; end
endmodule`);

test("Verilog and BSV execute real browser jobs without server execution", { timeout: 3_600_000 }, async (t) => {
  t.afterEach(async () => {
    try {
      await harness.evaluate("window.__verilogWasmObservation.stopAll()");
    } finally {
      await assertLocal();
    }
  });

  await t.test("Home Run executes the actual Worker and renders its result", { timeout: 180_000 }, async () => {
    const record = await harness.evaluate(`(() => {
      const observer = window.__verilogWasmObservation;
      const first = observer.records.length;
      return observer.until(() => {
        const record = observer.records[first];
        return record?.result && record.terminated ? record : null;
      }, () => {
        const run = document.querySelector("[data-home-demo] > div:first-child > div:last-child > button:last-child");
        if (!run || run.disabled) throw new Error("Home Run unavailable");
        run.click();
      }, ${JOB_MS});
    })()`);
    assertSuccess(record);
    assert.equal(record.terminated, true);
    assert.deepEqual(record.errors, []);
    assert.deepEqual(record.phases, ["loading", "compiling", "simulating"]);
    assert.equal(record.request.type, "run");
    assert.equal(new URL(record.url).origin, `http://127.0.0.1:${harness.state.port}`);
    assert.ok(record.url, "capture the actual emitted Worker URL for malformed-payload tests");
    assert.ok(record.result.stdout.includes(preview.verilog.stdout.trimEnd()),
      "real Home output must include the recorded counter output");
    assertWaveform(record.result, "Home");
    await harness.waitFor(`document.querySelector("#home-demo-result svg") !== null`);
    assert.equal(await harness.evaluate('document.querySelector("[data-execution-backend]")'), null);
    await assertLocal();
  });

  await t.test("every authored Verilog example preserves its expectations and waveform", { timeout: 3_000_000 }, async (t) => {
    assert.equal(corpus.length, 20);
    assert.equal(corpus.filter(({ example }) => example.expect?.code === "nonzero").length, 2);
    assert.equal(corpus.filter(({ example }) => example.waveform).length, 6);
    for (const { topic, example } of corpus) {
      const id = `verilog/${topic}#${example.id}`;
      await t.test(id, { timeout: 180_000 }, async () => {
        const detail = loadDetail(id, example);
        const record = await runLab(detail);
        const intentionalFailure = example.expect?.code === "nonzero";
        assertWorker(record, detail, intentionalFailure ? ["loading", "compiling"] : undefined);
        assert.equal(record.result.failed, intentionalFailure, JSON.stringify(record.result));
        assert.equal(record.result.failure, undefined, "compiler diagnostics must not become engine failures");
        if (intentionalFailure) assert.ok(example.expect.stderr);
        if (example.expect?.stdout) assert.match(record.result.stdout, new RegExp(example.expect.stdout), id);
        if (example.expect?.stderr) assert.match(record.result.stderr, new RegExp(example.expect.stderr), id);
        if (example.waveform) assertWaveform(record.result, id);
        else assert.equal(record.result.vcd, null, id);
        await labIdle();
        await assertLocal();
      });
    }
  });

  await t.test("every BSV example executes locally or explicitly rejects native C linking", { timeout: 600_000 }, async (t) => {
    assert.equal(bsvCorpus.length, 66);
    for (const { topic, example } of bsvCorpus) {
      const id = `bsv/${topic}#${example.id}`;
      await t.test(id, { timeout: 180_000 }, async () => {
        const detail = loadDetail(id, example, "bsv");
        if (example.files.some(({ name }) => name.endsWith(".c"))) {
          await assertLocalRejection(detail);
          return;
        }
        const record = await runLab(detail);
        const negative = example.expect?.code === "nonzero";
        assertWorker(record, detail, negative
          ? ["loading", "compiling"]
          : ["loading", "compiling", "loading", "compiling", "simulating"]);
        assert.equal(record.result.failed, negative, JSON.stringify(record.result));
        assert.equal(record.result.failure, undefined);
        if (example.expect?.stdout) assert.match(record.result.stdout, new RegExp(example.expect.stdout), id);
        if (example.expect?.stderr) {
          assert.match(record.result.compileStderr + record.result.stderr, new RegExp(example.expect.stderr), id);
        }
        await labIdle();
        await assertLocal();
      });
    }
    const preset = PRESETS.find(({ id }) => id === "bsv");
    assert(preset);
    const detail = loadDetail("bsv/preset", preset, "bsv");
    const record = await runLab(detail);
    assertWorker(record, detail, ["loading", "compiling", "loading", "compiling", "simulating"]);
    assertSuccess(record, /count = 5/);
    assertWaveform(record.result, "BSV preset");
    await labIdle();
  });

  await t.test("BSV Stop terminates an infinite simulation and the next job recovers", { timeout: 180_000 }, async () => {
    const detail = loadDetail("bsv/infinite", {
      command: "bsc -verilog -g mkTop Main.bsv && bsc -verilog -e mkTop -vsim iverilog -o sim.out && vvp sim.out",
      files: [{
        name: "Main.bsv",
        content: "package Main; module mkTop(Empty); Reg#(Bit#(8)) count <- mkReg(0); rule tick; count <= count + 1; endrule endmodule endpackage",
      }],
    }, "bsv");
    const running = await runLab(detail, true);
    assert.equal(running.result, null);
    await harness.waitFor(`[...document.querySelectorAll('[role="dialog"] button')]
      .some((button) => button.textContent.trim() === "Stop" && !button.disabled)`);
    await harness.evaluate(`(() => {
      const observer = window.__verilogWasmObservation;
      return observer.until(() => observer.records[${running.id}].terminated, () => {
        [...document.querySelectorAll('[role="dialog"] button')]
          .find((button) => button.textContent.trim() === "Stop" && !button.disabled).click();
      }, 10_000);
    })()`);
    const example = bsvCorpus.find(({ topic, example }) => topic === "introduction" && example.id === "cycle-boundary");
    assert(example);
    const recovered = await runLab(loadDetail("bsv/recovery", example.example, "bsv"));
    assertSuccess(recovered);
    assert.equal(await harness.evaluate(`window.__verilogWasmObservation.records[${running.id}].result`), null);
    await labIdle();
  });

  await t.test("Stop terminates an actually simulating infinite job and allows an immediate rerun", { timeout: 300_000 }, async () => {
    const infinite = fixture("infinite", `module tb;
  reg clock = 0;
  always #1 clock = ~clock;
endmodule`);
    const running = await runLab(infinite, true);
    assert.equal(running.result, null);
    assert.equal(running.terminated, false);
    assert.deepEqual(running.phases, ["loading", "compiling", "simulating"]);
    await harness.waitFor(`[...document.querySelectorAll('[role="dialog"] button')]
      .some((button) => button.textContent.trim() === "Stop" && !button.disabled)`);
    const stopped = await harness.evaluate(`(() => {
      const observer = window.__verilogWasmObservation;
      return observer.until(() => observer.records[${running.id}].terminated
        ? observer.records[${running.id}] : null, () => {
          const stop = [...document.querySelectorAll('[role="dialog"] button')]
            .find((button) => button.textContent.trim() === "Stop" && !button.disabled);
          if (!stop) throw new Error("Lab Stop unavailable");
          stop.click();
        }, 10_000);
    })()`);
    assert.equal(stopped.result, null, "Stop must terminate the infinite Worker, not wait for a result");
    assert.deepEqual(stopped.errors, []);
    const rerun = await runLab(clean);
    assertWorker(rerun, clean);
    assert.notEqual(rerun.id, running.id);
    assertSuccess(rerun, /^CLEAN_JOB$/m);
    await labIdle();
    assert.equal(await harness.evaluate(`window.__verilogWasmObservation.records[${running.id}].result`), null);
  });

  await t.test("a file written by job A is absent from job B", { timeout: 300_000 }, async () => {
    const writer = fixture("write-sentinel", `module tb;
  integer fd;
  initial begin
    fd = $fopen("job-a-sentinel.txt", "w");
    if (fd == 0) $fatal(1, "CREATE_FAILED");
    $fdisplay(fd, "JOB_A_ONLY");
    $fclose(fd);
    fd = $fopen("job-a-sentinel.txt", "r");
    if (fd == 0) $fatal(1, "SENTINEL_NOT_CREATED");
    $fclose(fd);
    $display("SENTINEL_CREATED"); $finish;
  end
endmodule`);
    const reader = fixture("check-isolation", `module tb;
  integer fd;
  initial begin
    fd = $fopen("job-a-sentinel.txt", "r");
    if (fd != 0) $fatal(1, "FILESYSTEM_LEAK");
    $display("SENTINEL_ABSENT"); $finish;
  end
endmodule`);
    const a = await runLab(writer);
    assertWorker(a, writer);
    assertSuccess(a, /^SENTINEL_CREATED$/m);
    const b = await runLab(reader);
    assertWorker(b, reader);
    assertSuccess(b, /^SENTINEL_ABSENT$/m);
    assert.notEqual(a.id, b.id);
    await labIdle();
  });

  await t.test("stdout exceeding one MiB fails with output-limit and leaves the next job clean", { timeout: 300_000 }, async () => {
    const flood = fixture("stdout-limit", `module tb;
  integer i;
  initial begin
    for (i = 0; i < 20000; i = i + 1)
      $display("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef");
    $display("UNREACHABLE_AFTER_LIMIT"); $finish;
  end
endmodule`);
    const exceeded = await runLab(flood);
    assertWorker(exceeded, flood);
    assert.equal(exceeded.result.failed, true);
    assert.equal(exceeded.result.failure, "output-limit");
    const captured = Buffer.byteLength(exceeded.result.stdout + exceeded.result.stderr);
    assert.ok(captured > 1024 * 1024 - 1024, "must reach the actual output budget");
    assert.ok(captured <= 1024 * 1024, "output must stay bounded");
    assert.doesNotMatch(exceeded.result.stdout, /UNREACHABLE_AFTER_LIMIT/);
    assert.equal(exceeded.result.vcd, null);
    const next = await runLab(clean);
    assertWorker(next, clean);
    assertSuccess(next, /^CLEAN_JOB$/m);
    assert.doesNotMatch(next.result.stdout, /0123456789abcdef/);
    await labIdle();
  });

  await t.test("unsupported custom commands fail locally before Worker creation or upload", { timeout: 30_000 }, async () => {
    const unsupported = fixture("unsupported", clean.files[0].content, "echo UNSUPPORTED_CUSTOM_COMMAND");
    await assertLocalRejection(unsupported);
    assert.equal(await harness.evaluate(`document.querySelectorAll('[role="dialog"] pre').length`), 0,
      "an unsupported command must not execute or emit compiler output");
    await assertLocal();
  });

  await t.test("oversized VCD and virtual files are bounded and the next job recovers", { timeout: 300_000 }, async () => {
    const oversized = [
      fixture("vcd-limit", `module tb;
  reg clock = 0;
  integer i;
  initial begin
    $dumpfile("dump.vcd"); $dumpvars(0, clock);
    for (i = 0; i < 500000; i = i + 1) #1 clock = ~clock;
    $finish;
  end
endmodule`),
      fixture("file-limit", `module tb;
  integer fd, i;
  initial begin
    fd = $fopen("large.txt", "w");
    for (i = 0; i < 18000; i = i + 1) $fdisplay(fd, "${"x".repeat(1024)}");
    $display("UNREACHABLE_AFTER_FILE_LIMIT"); $finish;
  end
endmodule`),
      fixture("sparse-file-limit", `module tb;
  integer fd, status;
  initial begin
    fd = $fopen("sparse.txt", "w");
    status = $fseek(fd, 17 * 1024 * 1024, 0);
    $fdisplay(fd, "one byte still allocates the gap");
    $fclose(fd);
    $display("UNREACHABLE_AFTER_FILE_LIMIT"); $finish;
  end
endmodule`),
    ];
    for (const detail of oversized) {
      const record = await runLab(detail);
      assertWorker(record, detail);
      assert.equal(record.result.failed, true);
      assert.equal(record.result.failure, "output-limit");
      assert.equal(record.result.vcd, null);
      assert.doesNotMatch(record.result.stdout, /UNREACHABLE_AFTER_FILE_LIMIT/);
      assert.ok(Buffer.byteLength(record.result.stdout + record.result.stderr) <= 1024 * 1024);
    }
    assertSuccess(await runLab(clean), /^CLEAN_JOB$/m);
    await labIdle();
  });

  for (const payload of [
    { type: "run", command: 42, files: [] },
    { type: "run", command: clean.command, files: [{ name: "../escape.v", content: clean.files[0].content }] },
  ]) {
    await t.test(`the emitted Worker rejects raw invalid payload ${JSON.stringify(payload.files.map((file) => file.name))}`,
      { timeout: 30_000 }, async () => {
        const record = await harness.evaluate(`(() => {
          const observer = window.__verilogWasmObservation;
          const emitted = observer.records.find((record) => record.result && !record.result.failed);
          if (!emitted) throw new Error("no proven emitted Worker URL");
          const first = observer.records.length;
          let worker;
          return observer.until(() => {
            const record = observer.records[first];
            return record?.result ? record : null;
          }, () => {
            // Replay the actual constructor: Turbopack may emit a classic
            // importScripts bootstrap for a source-level module Worker.
            worker = new Worker(emitted.url, emitted.options);
            worker.postMessage(${JSON.stringify(payload)});
          }, 20_000).finally(() => worker?.terminate());
        })()`);
        assert.equal(record.terminated, true);
        assert.deepEqual(record.phases, [], "invalid payloads must be rejected before engine loading");
        assert.deepEqual(record.errors, []);
        assert.deepEqual(record.result, {
          stdout: "", stderr: "", compileStderr: "", vcd: null, failed: true, failure: "invalid-input",
        });
        await assertLocal();
      });
  }

  for (const surface of ["home", "practice"]) {
    await t.test(`BSV ${surface} Run, Stop and recovery use only real browser Workers`, { timeout: 180_000 }, async () => {
      const root = surface === "home" ? "[data-home-demo]" : "[data-practice-workspace]";
      const action = surface === "home"
        ? `${root} > div:first-child > div:last-child > button:last-child`
        : `${root} [data-practice-toolbar] button`;
      await harness.send("Network.setCookie", {
        name: "hdl", value: "bsv", url: `http://127.0.0.1:${harness.state.port}`,
      });
      await harness.navigate(surface === "home" ? "/" : "/practice/en/bsv/first-steps/intro-counter", {
        locale: "en", ready: `document.querySelector(${JSON.stringify(`${root} .cm-content`)}) !== null`,
      });
      const stopped = await harness.evaluate(`(() => {
        const observer = window.__verilogWasmObservation;
        return observer.until(() => observer.records[0]?.terminated ? observer.records[0] : null, () => {
          const stop = () => {
            const button = document.querySelector(${JSON.stringify(action)});
            if (observer.records[0]?.request && button?.textContent.trim() === "Stop" && !button.disabled) {
              changes.disconnect(); button.click();
            }
          };
          const changes = new MutationObserver(stop);
          changes.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
          document.querySelector(${JSON.stringify(action)}).click();
          stop();
        }, 20_000);
      })()`);
      assert.equal(stopped.result, null);
      await harness.waitFor(`document.querySelector(${JSON.stringify(action)})?.disabled === false &&
        document.querySelector(${JSON.stringify(action)})?.textContent.trim() !== "Stop"`);
      const recovered = await harness.evaluate(`(() => {
        const observer = window.__verilogWasmObservation;
        return observer.until(() => observer.records[1]?.result && observer.records[1].terminated
          ? observer.records[1] : null, () => document.querySelector(${JSON.stringify(action)}).click(), ${JOB_MS});
      })()`);
      assertSuccess(recovered);
      if (surface === "home") {
        assertWaveform(recovered.result, "BSV Home");
        const counts = (text) => text.split("\n").filter((line) => line.startsWith("count = ")).join("\n");
        assert.equal(counts(recovered.result.stdout), counts(preview.bsv.stdout));
        const actual = parseVcd(Buffer.from(recovered.result.vcd, "base64").toString("utf8"));
        const recorded = parseVcd(Buffer.from(preview.bsv.vcd, "base64").toString("utf8"));
        assert(actual && recorded);
        for (const name of ["main.CLK", "main.RST", "main.top.count"]) {
          const find = (data) => data.signals.find((signal) => `${signal.scope}.${signal.name}` === name);
          const signal = find(actual);
          const expected = find(recorded);
          assert(signal && expected, name);
          assert.equal(signal.width, expected.width, name);
          assert.deepEqual(signal.changes, expected.changes, name);
        }
      }
      assert.equal(await harness.evaluate('document.querySelector("[data-execution-backend]")'), null);
      await assertLocal();
    });
  }

  for (const surface of ["home", "practice"]) {
    await t.test(`${surface} Stop cancels its real Worker and restores an editable runnable surface`, { timeout: 180_000 }, async () => {
      const root = surface === "home" ? "[data-home-demo]" : "[data-practice-workspace]";
      const action = surface === "home"
        ? `${root} > div:first-child > div:last-child > button:last-child`
        : `${root} [data-practice-toolbar] button`;
      await harness.send("Network.setCookie", {
        name: "hdl", value: "verilog", url: `http://127.0.0.1:${harness.state.port}`,
      });
      await harness.navigate(surface === "home" ? "/" : "/practice/en/verilog/testbench/reset-priority", {
        locale: "en",
        ready: `document.querySelector(${JSON.stringify(`${root} .cm-content`)}) !== null`,
      });
      const original = await harness.evaluate(`(() => {
        const content = document.querySelector(${JSON.stringify(`${root} .cm-content`)});
        const view = content.cmView?.view ?? content.cmTile?.view;
        const source = view.state.doc.toString();
        view.focus();
        view.dispatch({ selection: { anchor: 0, head: view.state.doc.length } });
        return source;
      })()`);
      await harness.send("Input.insertText", { text: "module tb; reg clock = 0; always #1 clock = ~clock; endmodule" });
      const running = await harness.evaluate(`(() => {
        const observer = window.__verilogWasmObservation;
        return observer.until(() => observer.records[0]?.phases.includes("simulating")
          ? observer.records[0] : null, () => document.querySelector(${JSON.stringify(action)}).click(), ${JOB_MS});
      })()`);
      assert.equal(running.result, null);
      await harness.waitFor(`document.querySelector(${JSON.stringify(action)})?.textContent.trim() === "Stop"`);
      const stopped = await harness.evaluate(`(() => {
        const observer = window.__verilogWasmObservation;
        return observer.until(() => observer.records[0].terminated ? observer.records[0] : null,
          () => document.querySelector(${JSON.stringify(action)}).click(), 10_000);
      })()`);
      assert.equal(stopped.result, null);
      await harness.waitFor(`document.querySelector(${JSON.stringify(action)})?.disabled === false &&
        document.querySelector(${JSON.stringify(action)})?.textContent.trim() !== "Stop"`);
      assert.equal(await harness.evaluate('document.querySelector("[data-execution-backend]")'), null);
      if (surface === "home") {
        await harness.evaluate('document.querySelector("#home-demo-code-tab").click()');
        await harness.waitFor('document.querySelector("#home-demo-source").getClientRects().length > 0');
      }
      await harness.evaluate(`(() => {
        const content = document.querySelector(${JSON.stringify(`${root} .cm-content`)});
        const view = content.cmView?.view ?? content.cmTile?.view;
        view.focus();
        view.dispatch({ selection: { anchor: 0, head: view.state.doc.length } });
      })()`);
      await harness.send("Input.insertText", { text: original });
      await harness.waitFor(`(() => {
        const content = document.querySelector(${JSON.stringify(`${root} .cm-content`)});
        const view = content.cmView?.view ?? content.cmTile?.view;
        return view.state.doc.toString() === ${JSON.stringify(original)};
      })()`);
      const recovered = await harness.evaluate(`(() => {
        const observer = window.__verilogWasmObservation;
        return observer.until(() => observer.records[1]?.result && observer.records[1].terminated
          ? observer.records[1] : null, () => document.querySelector(${JSON.stringify(action)}).click(), ${JOB_MS});
      })()`);
      assertSuccess(recovered, surface === "home" ? /count = 3/ : /cycle 13:/);
      assert.equal(await harness.evaluate("window.__verilogWasmObservation.records[0].result"), null);
      await assertLocal();
    });
  }
});
