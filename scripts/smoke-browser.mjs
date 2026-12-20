import { createRenderedNext } from "../tests/helpers/rendered-next.mjs";
import { observationsFromOutput } from "../lib/practice-observation.ts";

// Observe native execution without replacing compilation, simulation or results.
export function observeBrowserExecution() {
  const NativeWorker = window.Worker;
  const events = new EventTarget();
  window.__smokeEvents = events;
  const records = [];
  const executeCalls = [];
  const gradeCalls = [];
  window.__smokeEvidence = { records, executeCalls, gradeCalls };
  const nativeFetch = window.fetch;
  window.fetch = function (...args) {
    const input = args[0];
    const url = new URL(input instanceof Request ? input.url : String(input), location.href);
    const method = (args[1]?.method ?? input?.method ?? "GET").toUpperCase();
    if (url.pathname.startsWith("/api/") || !["GET", "HEAD"].includes(method))
      executeCalls.push(`${method} ${url.href}`);
    if (url.pathname.startsWith("/practice-data/")) {
      const record = { path: url.pathname, method, status: null, completed: records.filter(job => job.result).length };
      gradeCalls.push(record);
      return Reflect.apply(nativeFetch, this, args).then((response) => {
        record.status = response.status;
        return response;
      });
    }
    return Reflect.apply(nativeFetch, this, args);
  };
  window.Worker = new Proxy(NativeWorker, {
    construct(target, args, newTarget) {
      const worker = Reflect.construct(target, args, newTarget);
      const record = { url: String(args[0]), request: null, result: null, phases: [], errors: [], terminated: false };
      records.push(record);
      worker.addEventListener("message", ({ data }) => {
        if (data?.type === "result") record.result = data.result;
        if (data?.type === "phase") record.phases.push(data.phase);
        events.dispatchEvent(new Event("change"));
      });
      worker.addEventListener("error", (event) => {
        record.errors.push(event.message);
        events.dispatchEvent(new Event("change"));
      });
      const postMessage = worker.postMessage;
      worker.postMessage = function (...message) {
        record.request = message[0];
        return Reflect.apply(postMessage, this, message);
      };
      const terminate = worker.terminate;
      worker.terminate = function (...params) {
        const returned = Reflect.apply(terminate, this, params);
        record.terminated = true;
        events.dispatchEvent(new Event("change"));
        return returned;
      };
      return worker;
    },
  });
  const frames = new Map();
  new MutationObserver(() => {
    for (const frame of document.querySelectorAll('iframe[src="/chisel/frame.html"]')) {
      if (frames.has(frame)) continue;
      const record = { url: frame.src, request: null, result: null, phases: [], errors: [], terminated: false };
      records.push(record);
      frames.set(frame, record);
      const nativePost = frame.contentWindow.postMessage;
      frame.contentWindow.postMessage = function (...args) {
        const message = args[0];
        if (message?.type === "start") {
          record.id = message.id;
          record.request = { type: "run", command: message.request.command, files: message.request.files };
        }
        return Reflect.apply(nativePost, this, args);
      };
    }
    for (const [frame, record] of frames) {
      if (frame.isConnected) continue;
      record.terminated = true;
      frames.delete(frame);
      events.dispatchEvent(new Event("change"));
    }
  }).observe(document, { childList: true, subtree: true });
  window.addEventListener("message", (event) => {
    if (event.origin !== location.origin) return;
    for (const [frame, record] of frames) {
      if (event.source !== frame.contentWindow || event.data?.chisel !== record.id) continue;
      if (event.data.type === "result") record.result = event.data.result;
      if (event.data.type === "phase") record.phases.push(event.data.phase);
      events.dispatchEvent(new Event("change"));
    }
  });
  window.__smokeRun = (detail, timeoutMs) => new Promise((resolve, reject) => {
    const first = records.length;
    const firstCall = executeCalls.length;
    const finish = (error, value) => {
      clearTimeout(timer);
      events.removeEventListener("change", read);
      error ? reject(error) : resolve(value);
    };
    const read = () => {
      const attempts = records.slice(first);
      const record = attempts.at(-1);
      if (record?.errors.length) finish(new Error(record.errors.join("\n")));
      else if (record?.result && record.terminated) {
        finish(null, { ...record, attempts, executeCalls: executeCalls.slice(firstCall) });
      }
    };
    const timer = setTimeout(() => finish(new Error("browser execution timed out")), timeoutMs);
    events.addEventListener("change", read);
    window.dispatchEvent(new CustomEvent("code0hdl:load", { detail }));
    read();
  });
}

export async function smokeBrowser(origin, cases, timeoutMs) {
  const harness = createRenderedNext("deploy-smoke", { origin, timeoutMs: timeoutMs + 10_000 });
  const results = [];
  try {
    await harness.start();
    await harness.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${observeBrowserExecution})()` });
    const cookie = await harness.send("Network.setCookie", { name: "hdl", value: "verilog", url: origin });
    if (!cookie.success) throw new Error("could not select the browser smoke HDL");
    await harness.navigate("/", {
      locale: "en", width: 1280,
      ready: 'document.querySelector("[data-home-demo] .cm-content") !== null',
    });
    for (const { language, topic, id, example } of cases) {
      const detail = { id: `${language}/${topic}#${id}`, label: id, runtime: language, command: example.command, files: example.files };
      const record = await harness.evaluate(`window.__smokeRun(${JSON.stringify(detail)}, ${timeoutMs})`);
      const result = record.result;
      const expectedOutput = !example.expect?.stdout || new RegExp(example.expect.stdout).test(result.stdout);
      const expectedError = !example.expect?.stderr ||
        new RegExp(example.expect.stderr).test(`${result.compileStderr}\n${result.stderr}`);
      const expectedExit = example.expect?.code === "nonzero" ? result.failed === true && !result.failure : result.failed === false;
      const waveform = !example.waveform || (
        typeof result.vcd === "string" && Buffer.from(result.vcd, "base64").toString("utf8").includes("$enddefinitions")
      );
      const sameOrigin = record.attempts.every((attempt) => new URL(attempt.url, origin).origin === new URL(origin).origin);
      const originalRequest = record.attempts.every((attempt) => JSON.stringify(attempt.request) === JSON.stringify({
        type: "run", command: example.command, files: example.files,
      }));
      results.push({
        language, topic, id,
        ok: expectedExit && expectedOutput && expectedError && waveform && sameOrigin && originalRequest &&
          record.executeCalls.length === 0 && record.errors.length === 0 && record.terminated &&
          record.attempts.length <= 2 && record.attempts.every((attempt) => attempt.terminated),
        backend: "browser", expectedOutput, waveform, sameOrigin, originalRequest,
        worker: record.url, terminated: record.terminated, attempts: record.attempts.length, executeCalls: record.executeCalls,
        failure: result.failure ?? null, message: result.message ?? null,
        output: result,
        tail: `${result.stdout}\n${result.stderr}`.trim().split("\n").slice(-2),
      });
    }
    return results;
  } finally {
    await harness.close();
  }
}

/** Real Practice Submit, using only an owned profile's draft storage. */
export async function smokeBrowserGrades(origin, cases, options = {}) {
  const timeoutMs = options.timeoutMs ?? 1_320_000;
  const harness = createRenderedNext("practice-observation-smoke", { origin, timeoutMs: timeoutMs + 10_000 });
  const results = [];
  try {
    await harness.start();
    await harness.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${observeBrowserExecution})()` });
    await harness.navigate("/", { locale: "en", width: 1440 });
    for (const [index, item] of cases.entries()) {
      const locale = item.locale ?? "en";
      const key = item.language === "bsv" ? item.problemId : `${item.language}:${item.problemId}`;
      if (item.theme) await harness.evaluate(`localStorage.setItem("theme", ${JSON.stringify(item.theme)})`);
      await harness.evaluate(`localStorage.setItem("code0hdl:practice-drafts:v1",
        ${JSON.stringify(JSON.stringify({ [key]: item.source }))})`);
      await harness.navigate(`/practice/${locale}/${item.language}/${item.problemId}`, {
        locale, width: item.width ?? 1440, height: 900,
        ready: 'document.querySelector("#practice-workspace .cm-content") !== null',
      });
      await harness.waitFor(`document.querySelector("#practice-workspace .cm-content")?.cmTile?.root?.view?.state.doc.toString() === ${JSON.stringify(item.source)}`);
      await harness.evaluate(`document.querySelector("#practice-workspace").scrollIntoView({block:"start",behavior:"instant"})`);
      const started = Date.now();
      const click = button => harness.evaluate(`new Promise((resolve, reject) => {
        const workspace = document.querySelector("#practice-workspace");
        let began = false;
        const read = () => {
          if (workspace.getAttribute("aria-busy") === "true") began = true;
          if (!began || workspace.getAttribute("aria-busy") !== "false") return;
          clearTimeout(timer); observer.disconnect(); resolve(true);
        };
        const observer = new MutationObserver(read);
        const timer = setTimeout(() => { observer.disconnect(); reject(new Error("Practice action timed out")); }, ${timeoutMs});
        observer.observe(workspace, {subtree:true,attributes:true,childList:true,characterData:true});
        document.querySelector("[data-practice-toolbar]").querySelectorAll("button")[${button}].click();
      })`);
      if (options.runFirst) await click(0);
      const before = await harness.evaluate(`({
        jobs: window.__smokeEvidence.records.length,
        run: window.__smokeEvidence.records.at(-1)?.result,
        requests: window.__smokeEvidence.gradeCalls.length
      })`);
      await click(1);
      const state = await harness.evaluate(`({
        status: document.querySelector('[data-practice-toolbar] [aria-live]').textContent,
        panel: document.querySelector('[role="tabpanel"]')?.textContent,
        evidence: window.__smokeEvidence,
        progress: JSON.parse(localStorage.getItem("code0hdl:practice-progress:v1"))?.[${JSON.stringify(key)}],
        overflow: document.documentElement.scrollWidth > innerWidth
      })`);
      const execution = state.evidence.records.at(-1)?.result;
      const base = `/practice-data/${item.language}/${item.problemId}`;
      const calls = state.evidence.gradeCalls;
      const originalTrace = execution?.failed || !!observationsFromOutput(execution?.stdout ?? "");
      const dataOk = before.requests === 0 && calls.length === (execution?.failed ? 1 : 2) &&
        calls[0].path === `${base}/plan.json` && calls.every(call => call.status === 200 && call.method === "GET") &&
        (execution?.failed || (calls[1].path === `${base}/expected.json` && calls[1].completed > before.jobs));
      const runOk = !options.runFirst || (before.jobs > 0 && before.run?.failed === false && !before.run.failure);
      const passed = state.status === (locale === "ko" ? "통과" : "Passed");
      const failed = state.status === (locale === "ko" ? "통과하지 못함" : "Not passed");
      const finished = state.evidence.records.length > before.jobs &&
        state.evidence.records.every((record) => record.terminated && record.errors.length === 0);
      const result = { language: item.language, problemId: item.problemId, label: item.label,
        locale, theme: item.theme ?? "system", width: item.width ?? 1440, expected: item.expected, passed,
        ok: (passed || failed) && passed === item.expected && finished && originalTrace &&
          !execution?.failure && state.evidence.executeCalls.length === 0 &&
          runOk && dataOk && !state.overflow &&
          state.progress?.attempts >= 1 && (!item.expected || state.progress.status === "solved"),
        originalTrace, runOk, dataOk,
        elapsedMs: Date.now() - started, ...state };
      results.push(result);
      if (options.screenshotDirectory) {
        await harness.evaluate(`document.querySelector('[role="tabpanel"]')?.scrollIntoView({block:"center",behavior:"instant"})`);
        await harness.evaluate('document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))');
        await harness.screenshot(`${options.screenshotDirectory}/${index}-${item.language}-${locale}-${item.width ?? 1440}-${item.theme ?? "system"}-${item.label}.png`);
      }
      await options.onResult?.(result, results);
    }
    return results;
  } finally {
    await harness.close();
  }
}
