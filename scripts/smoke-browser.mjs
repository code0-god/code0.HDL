import { createRenderedNext } from "../tests/helpers/rendered-next.mjs";

// Observe native Workers without replacing compilation, simulation or results.
function observeWorkers() {
  const NativeWorker = window.Worker;
  const events = new EventTarget();
  const records = [];
  const executeCalls = [];
  const nativeFetch = window.fetch;
  window.fetch = function (...args) {
    const input = args[0];
    const url = new URL(input instanceof Request ? input.url : String(input), location.href);
    if (url.pathname === "/api/lab/execute") executeCalls.push(url.href);
    return Reflect.apply(nativeFetch, this, args);
  };
  window.Worker = new Proxy(NativeWorker, {
    construct(target, args, newTarget) {
      const worker = Reflect.construct(target, args, newTarget);
      const record = { url: String(args[0]), request: null, result: null, errors: [], terminated: false };
      records.push(record);
      worker.addEventListener("message", ({ data }) => {
        if (data?.type === "result") record.result = data.result;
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
  window.__smokeRun = (detail, timeoutMs) => new Promise((resolve, reject) => {
    const first = records.length;
    const firstCall = executeCalls.length;
    const finish = (error, value) => {
      clearTimeout(timer);
      events.removeEventListener("change", read);
      error ? reject(error) : resolve(value);
    };
    const read = () => {
      const record = records[first];
      if (record?.errors.length) finish(new Error(record.errors.join("\n")));
      else if (record?.result && record.terminated) {
        finish(null, { ...record, executeCalls: executeCalls.slice(firstCall) });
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
    await harness.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${observeWorkers})()` });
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
      const waveform = !example.waveform || (
        typeof result.vcd === "string" && Buffer.from(result.vcd, "base64").toString("utf8").includes("$enddefinitions")
      );
      const sameOrigin = new URL(record.url, origin).origin === new URL(origin).origin;
      const originalRequest = JSON.stringify(record.request) === JSON.stringify({
        type: "run", command: example.command, files: example.files,
      });
      results.push({
        language, topic, id,
        ok: result.failed === false && expectedOutput && waveform && sameOrigin && originalRequest &&
          record.executeCalls.length === 0 && record.errors.length === 0 && record.terminated,
        backend: "browser", expectedOutput, waveform, sameOrigin, originalRequest,
        worker: record.url, terminated: record.terminated, executeCalls: record.executeCalls,
        failure: result.failure ?? null, tail: `${result.stdout}\n${result.stderr}`.trim().split("\n").slice(-2),
      });
    }
    return results;
  } finally {
    await harness.close();
  }
}
