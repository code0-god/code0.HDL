import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { smokeBrowser } from "../scripts/smoke-browser.mjs";
import { createRenderedNext, renderedArtifactsExist } from "./helpers/rendered-next.mjs";

// These fixtures test the smoke verdict, not HDL correctness. Production smoke
// separately runs the site's unmodified compiler Workers and canonical sources.
const page = `<!doctype html><html><body><div data-home-demo><div class="cm-content"></div></div>
<script>
window.addEventListener("code0hdl:load", async ({detail}) => {
  if (detail.command === "upload") await fetch("/api/lab/execute", {method: "POST", body: "source"});
  if(detail.runtime === "chisel") {
    const frame=document.createElement("iframe");
    frame.src="/chisel/frame.html";
    frame.hidden=true;
    frame.onload=()=>frame.contentWindow.postMessage({type:"start",id:crypto.randomUUID(),request:detail},location.origin);
    const receive=(event)=>{
      if(event.source!==frame.contentWindow||event.data?.type!=="result")return;
      window.removeEventListener("message",receive);frame.remove();
    };
    window.addEventListener("message",receive);
    document.body.append(frame);
    return;
  }
  const worker = new Worker(detail.command === "missing" ? "/missing.js" : "/worker.js");
  worker.addEventListener("message", () => worker.terminate());
  worker.postMessage({type: "run", command: detail.command, files: detail.files});
});
</script></body></html>`;
const worker = `self.onmessage = ({data}) => {
  self.postMessage({type: "result", result: {
    failed: data.command === "failed", stdout: data.command === "wrong" ? "WRONG" : "EXPECTED",
    stderr: "", compileStderr: "", vcd: data.command === "vcd" ? btoa("$enddefinitions $end") : null
  }});
};`;
const framePage = `<!doctype html><script>
window.addEventListener("message",({data})=>{
  if(data?.type!=="start")return;
  parent.postMessage({chisel:data.id,type:"result",result:{
    stdout:data.request.command==="wrong"?"WRONG":"EXPECTED",stderr:"",compileStderr:"",
    vcd:null,failed:data.request.command==="failed"
  }},location.origin);
});
</script>`;

function fixture(command, waveform = false) {
  return {
    language: "verilog", topic: "fixture", id: command,
    example: { command, files: [{ name: "Main.v", content: "fixture" }], expect: { stdout: "^EXPECTED$" }, waveform },
  };
}

test("browser smoke checks actual Worker results and rejects regressions", { timeout: 60_000 }, async (t) => {
  // Given: a real browser and HTTP fixture with controlled Worker outcomes
  const requests = [];
  const server = createServer((req, res) => {
    requests.push({ url: req.url, method: req.method });
    if (req.url === "/worker.js") {
      res.setHeader("Content-Type", "text/javascript");
      res.end(worker);
    } else if (req.url === "/chisel/frame.html") {
      res.setHeader("Content-Type", "text/html");
      res.end(framePage);
    } else if (req.url === "/missing.js") {
      res.writeHead(404).end();
    } else {
      res.setHeader("Content-Type", "text/html");
      res.end(req.headers.cookie?.includes("hdl=verilog") ? page : page.replace('class="cm-content"', 'class="neutral"'));
    }
  });
  const listening = once(server, "listening");
  server.listen(0, "127.0.0.1");
  await listening;
  t.after(() => new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); }));
  const origin = `http://127.0.0.1:${server.address().port}`;

  // When: the smoke observes native Worker messages, output, VCD and uploads
  const results = await smokeBrowser(origin, [
    fixture("good"), fixture("wrong"), fixture("failed"), fixture("upload"),
    fixture("missing-vcd", true), fixture("vcd", true),
  ], 20_000);

  // Then: only successful, local executions with expected output can pass
  assert.deepEqual(results.map(({ ok }) => ok), [true, false, false, false, false, true]);
  assert.ok(results.every(({ terminated, originalRequest, sameOrigin }) => terminated && originalRequest && sameOrigin));
  assert.equal(results[3].executeCalls.length, 1);
  assert.equal(requests.filter(({ url, method }) => url === "/api/lab/execute" && method === "POST").length, 1);

  await t.test("missing Worker assets fail rather than skip", async () => {
    await assert.rejects(smokeBrowser(origin, [fixture("missing")], 20_000), /worker|script|load/i);
  });

  await t.test("Chisel iframe smoke checks results, original input, removal and uploads", async () => {
    const results = await smokeBrowser(origin, ["good", "wrong", "failed", "upload"].map((command) => ({
      ...fixture(command), language: "chisel",
    })), 20_000);
    assert.deepEqual(results.map(({ ok }) => ok), [true, false, false, false]);
    assert.ok(results.every(({ terminated, originalRequest, sameOrigin }) => terminated && originalRequest && sameOrigin));
    assert.equal(results[3].executeCalls.length, 1);
  });

  await t.test("external origin does not start Next and owns only its browser", async () => {
    const harness = createRenderedNext("smoke-external", { origin });
    try {
      await harness.start();
      await harness.navigate("/", { ready: 'document.querySelector("[data-home-demo]") !== null' });
      assert.equal(await harness.evaluate("location.origin"), origin);
      assert.equal(harness.state.processPids.length, 1);
    } finally {
      await harness.close();
    }
    assert.equal(renderedArtifactsExist(harness.state), false);
  });

  await t.test("CLI records and reports a missing browser as failure", async () => {
    // Given: the CLI cannot resolve its explicitly selected browser
    const directory = mkdtempSync(join(tmpdir(), "code0-smoke-evidence-"));
    const out = join(directory, "result.json");
    try {
      // When: the real CLI runs against the HTTP fixture
      const child = spawn(process.execPath, ["scripts/smoke-live.mjs", "--origin", origin, "--out", out], {
        env: { ...process.env, CODE0_CHROME: "/missing/smoke-chrome" },
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 20_000,
        killSignal: "SIGKILL",
      });
      let output = "";
      child.stdout.on("data", (chunk) => { output += chunk; });
      child.stderr.on("data", (chunk) => { output += chunk; });
      const [code] = await once(child, "exit");

      // Then: the evidence and console retain the actual browser error
      assert.equal(code, 1);
      const evidence = JSON.parse(readFileSync(out, "utf8"));
      assert.equal(evidence.ok, false);
      const browserFailure = evidence.steps.find((entry) => entry.note?.includes("/missing/smoke-chrome"));
      assert.equal(browserFailure?.ok, false);
      assert.match(output, /FAIL.*\/missing\/smoke-chrome/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
