// Run from repository root after build.mjs and package-assets.mjs.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { PRESETS } from "../../../../lib/lab/presets.ts";
import { parseVcd } from "../../../../lib/lab/vcd.ts";
import { servePrototype } from "./server.mjs";

const root = resolve(import.meta.dir, "..");
const repository = resolve(root, "../../..");
const report = process.env.BSV_REPORT ?? join(repository, "reports/bsv-browser-prototype-2026-10-25/browser");
await mkdir(report, { recursive: true });
const expectations = JSON.parse(await readFile(join(root, "fixtures/expectations.json"), "utf8"));
const fixtures = [];
for (const [id, expected] of Object.entries(expectations.cases)) {
  let files;
  if (id === "vcd-preset") {
    const preset = PRESETS.find(preset => preset.id === "bsv");
    assert(preset, "Missing public BSV preset");
    files = preset.files;
  } else {
    const directory = id === "malformed"
      ? join(root, "fixtures/malformed") : join(repository, "examples/bsv/introduction", id);
    files = await Promise.all(expected.files.map(async file => ({
      name: basename(file),
      content: await readFile(join(directory, basename(file)), "utf8"),
    })));
  }
  fixtures.push({
    id, expected,
    request: {
      files, top: expected.top,
      entry: id === "vcd-preset" ? "Tb.bsv" : files[0].name,
      showSchedule: id === "overlap-scheduling",
    },
  });
}
const nativeVcd = parseVcd(await readFile(join(repository,
  "reports/bsv-browser-prototype-2026-10-25/fixtures/vcd-preset.expected.vcd"), "utf8"));
assert(nativeVcd, "Missing parsed native VCD oracle");
const { server, requests } = servePrototype();
const network = [];
const targets = [];
const protocolErrors = [];
const consoleErrors = [];
const results = [];
try {
  await using view = new Bun.WebView({
    backend: { type: "chrome", url: false },
    width: 1440, height: 1000,
    console: (type, ...args) => { if (type === "error") consoleErrors.push(args.map(String)); },
  });
  await view.navigate("about:blank");
  await view.cdp("Network.enable");
  view.addEventListener("Network.requestWillBeSent", event => {
    network.push({ scope: "page", request: event.data.request });
  });
  let childCommands = Promise.resolve();
  let commandId = 1;
  view.addEventListener("Target.attachedToTarget", event => {
    const { sessionId, targetInfo } = event.data;
    targets.push(targetInfo);
    // Enable observation before the native Worker starts executing any source.
    childCommands = childCommands.then(async () => {
      for (const method of ["Network.enable", "Runtime.runIfWaitingForDebugger"]) {
        await view.cdp("Target.sendMessageToTarget", {
          sessionId, message: JSON.stringify({ id: commandId++, method }),
        });
      }
    }).catch(error => {
      protocolErrors.push(error instanceof Error ? error.message : String(error));
    });
  });
  view.addEventListener("Target.receivedMessageFromTarget", event => {
    const message = JSON.parse(event.data.message);
    if (message.method === "Network.requestWillBeSent") {
      network.push({ scope: "worker", request: message.params.request });
    }
  });
  await view.cdp("Target.setAutoAttach", {
    autoAttach: true, waitForDebuggerOnStart: true, flatten: false,
  });
  await view.navigate(server.url.href);
  assert.equal(await view.evaluate("typeof bsvPrototype.run"), "function");
  for (const fixture of fixtures) {
    const result = await view.evaluate(`bsvPrototype.run(${JSON.stringify(fixture.request)})`);
    results.push({ id: fixture.id, request: fixture.request, result });
    await Bun.write(join(report, fixture.id + ".json"), JSON.stringify(results.at(-1), null, 2));
    assert.equal(result.compile?.exit, fixture.expected.exit, JSON.stringify(result));
    if (fixture.expected.exit !== 0) {
      assert.equal(result.failed, true);
      assert.equal(result.vcd, null);
      assert.equal(result.compile.stderr, fixture.expected.stderr);
      assert.deepEqual(result.compile.generated, []);
      continue;
    }
    assert.equal(result.failed, false, JSON.stringify(result));
    assert(result.compile.generated.length > 0);
    if (fixture.expected.stdoutRegex) assert.match(result.stdout, new RegExp(fixture.expected.stdoutRegex));
    if (fixture.expected.stdout) assert.equal(result.stdout, fixture.expected.stdout);
    if (fixture.expected.compileStderrRegex) {
      assert.match(result.compile.stderr, new RegExp(fixture.expected.compileStderrRegex));
    }
    if (fixture.expected.schedRegex) {
      assert.match(result.compile.schedule, new RegExp(fixture.expected.schedRegex));
    }
    if (fixture.id === "vcd-preset") {
      assert.equal(typeof result.vcd, "string");
      const raw = Buffer.from(result.vcd, "base64").toString("utf8");
      const parsed = parseVcd(raw);
      assert(parsed, "Browser output is not a valid VCD");
      for (const name of ["CLK", "count"]) {
        const actual = parsed.signals.find(signal => signal.name === name);
        const expected = nativeVcd.signals.find(signal => signal.name === name);
        assert(actual && expected, `Missing ${name} VCD signal`);
        assert.deepEqual(actual.changes, expected.changes, `${name} changes differ from native oracle`);
      }
      await Bun.write(join(report, "browser-dump.vcd"), raw);
    }
    console.log("BSV_BROWSER_CASE_PASS", fixture.id, result.compile.linearMemoryBytes);
  }

  // The phase signal is registered before triggering the job. No fixed delay
  // decides whether cancellation happens during BSC execution.
  const cycle = fixtures.find(fixture => fixture.id === "cycle-boundary");
  assert(cycle);
  const cancelled = await view.evaluate(
    `bsvPrototype.run(${JSON.stringify(cycle.request)}, "bsv-compiling")`,
  );
  assert.equal(cancelled.failure, "cancelled");
  const recovered = await view.evaluate(`bsvPrototype.run(${JSON.stringify(cycle.request)})`);
  assert.equal(recovered.failed, false);
  assert.match(recovered.stdout, new RegExp(cycle.expected.stdoutRegex));
  const isolationFirst = {
    ...cycle.request,
    files: [...cycle.request.files, { name: "PreviousJob.bsv", content: "package PreviousJob; endpackage" }],
  };
  const first = await view.evaluate(`bsvPrototype.run(${JSON.stringify(isolationFirst)})`);
  assert.equal(first.failed, false);
  assert(first.compile.files.includes("PreviousJob.bsv"));
  const second = await view.evaluate(`bsvPrototype.run(${JSON.stringify(cycle.request)})`);
  assert.equal(second.failed, false);
  assert(!second.compile.files.includes("PreviousJob.bsv"));
  const records = await view.evaluate("bsvPrototype.records");
  assert(records.every(record => record.terminated));
  await childCommands;
  assert.deepEqual(protocolErrors, []);
  assert(network.some(event => event.scope === "worker"), "Worker network was not captured");
  for (const event of network) {
    assert.equal(event.request.method, "GET");
    assert.equal(new URL(event.request.url).origin, server.url.origin);
    assert(!event.request.hasPostData && !event.request.postData);
    assert(!event.request.url.includes("/api/"));
  }
  assert(requests.every(request => request.method === "GET" && !request.hasBody));
  assert.deepEqual(consoleErrors, []);
  await Bun.write(join(report, "desktop.png"), await view.screenshot());
  await view.resize(375, 812);
  assert.equal(await view.evaluate("document.documentElement.scrollWidth > innerWidth"), false);
  await Bun.write(join(report, "mobile.png"), await view.screenshot());
  await Bun.write(join(report, "evidence.json"), JSON.stringify({
    result: "BSV_BROWSER_PROTOTYPE_PASS", cases: results.map(test => test.id),
    cancelled, recovery: recovered, isolation: { first, second },
    records, targets, network, localRequests: requests, protocolErrors, consoleErrors,
  }, null, 2));
  console.log("BSV_BROWSER_PROTOTYPE_PASS", JSON.stringify({
    cases: results.length, workers: records.length, observedRequests: network.length,
  }));
} finally {
  server.stop(true);
}
