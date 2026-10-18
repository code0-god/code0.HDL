import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, readFileSync, rmSync, watch, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createRenderedLease } from "./helpers/rendered-lease.mjs";
import { createRenderedNext, renderedArtifactsExist } from "./helpers/rendered-next.mjs";

test("rendered helper isolates concurrent ports, workspaces, profiles, and caches", async () => {
  // Given two independently named real Next/Chrome lifecycles
  const first = createRenderedNext("helper-first");
  const second = createRenderedNext("helper-second");

  // When both start concurrently and serve the current Home UI
  await Promise.all([first.start(), second.start()]);
  try {
    await Promise.all([
      first.navigate("/", { ready: `document.querySelector("#home-demo-result") !== null` }),
      second.navigate("/", { ready: `document.querySelector("#home-demo-result") !== null` }),
    ]);

    // Then every collision-sensitive resource is distinct and live
    assert.notEqual(first.state.port, second.state.port);
    assert.notEqual(first.state.workspace, second.state.workspace);
    assert.notEqual(first.state.profile, second.state.profile);
    assert.notEqual(first.state.cache, second.state.cache);
    assert.deepEqual(await Promise.all([
      first.evaluate(`document.querySelector("#home-demo-result") !== null`),
      second.evaluate(`document.querySelector("#home-demo-result") !== null`),
    ]), [true, true]);
  } finally {
    await Promise.all([first.close(), second.close()]);
  }

  assert.equal(renderedArtifactsExist(first.state), false);
  assert.equal(renderedArtifactsExist(second.state), false);
  for (const state of [first.state, second.state]) {
    for (const pid of [...state.processPids, state.watchdogPid]) await processAbsent(pid);
  }
});

test("rendered helper tears down its workspace when Chrome startup fails", async () => {
  // Given a lifecycle whose browser boundary cannot start
  const harness = createRenderedNext("helper-failure", { chromePath: "/missing/google-chrome" });

  // When startup reaches that failure, before any browser is launched
  await assert.rejects(harness.start(), { code: "CHROME_NOT_EXECUTABLE" });

  // Then partial server, cache, profile, and workspace state is removed
  assert.equal(renderedArtifactsExist(harness.state), false);
  for (const pid of [...harness.state.processPids, harness.state.watchdogPid]) await processAbsent(pid);
});

function waitForOutput(child, marker) {
  return new Promise((resolveOutput, reject) => {
    let output = "";
    const timer = setTimeout(() => reject(new Error(`owner readiness timed out: ${output}`)), 60_000);
    child.stdout.on("data", (chunk) => {
      output += chunk;
      const line = output.split("\n").find((candidate) => candidate.includes(marker));
      if (!line) return;
      clearTimeout(timer);
      resolveOutput(JSON.parse(line.slice(line.indexOf(marker) + marker.length)));
    });
  });
}

function waitForReceipt(path, trigger) {
  return new Promise((resolveReceipt, reject) => {
    const directory = watch(join(path, ".."), (_, filename) => {
      if (filename !== path.split("/").at(-1) || !existsSync(path)) return;
      clearTimeout(timer);
      directory.close();
      resolveReceipt(JSON.parse(readFileSync(path, "utf8")));
    });
    const timer = setTimeout(() => {
      directory.close();
      reject(new Error(`watchdog receipt timed out: ${path}`));
    }, 20_000);
    trigger();
  });
}

async function monitorWatchdog(path) {
  const socket = connect(path);
  const closed = once(socket, "close");
  await new Promise((resolveConnected, reject) => {
    const timer = setTimeout(() => { socket.destroy(); reject(new Error(`watchdog socket timed out: ${path}`)); }, 5_000);
    socket.once("connect", () => { clearTimeout(timer); resolveConnected(); });
    socket.once("error", (error) => { clearTimeout(timer); reject(error); });
  });
  return { closed };
}

function listenerClosed(port) {
  return new Promise((resolveClosed, reject) => {
    const socket = connect({ host: "127.0.0.1", port });
    const timer = setTimeout(() => { socket.destroy(); reject(new Error(`listener ${port} remained open`)); }, 5_000);
    socket.once("connect", () => { clearTimeout(timer); socket.destroy(); reject(new Error(`listener ${port} remained open`)); });
    socket.once("error", (error) => {
      clearTimeout(timer);
      error.code === "ECONNREFUSED" ? resolveClosed() : reject(error);
    });
  });
}

/**
 * The process must be gone, allowing the parent a moment to reap it: a child
 * whose parent was just killed is a zombie until init collects it, and
 * kill(pid, 0) still succeeds on a zombie.
 */
async function processAbsent(pid, timeoutMs = 5_000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      process.kill(pid, 0);
    } catch (error) {
      if (error.code === "ESRCH") return;
      throw error;
    }
    if (Date.now() >= deadline) assert.fail(`process ${pid} remains after ${timeoutMs}ms`);
    await new Promise((resolveWait) => setTimeout(resolveWait, 25));
  }
}

test("watchdog cleans resources when the outer test runner is SIGKILLed", async () => {
  // Given an outer node:test runner whose worker owns real Next and Chrome resources
  const directory = mkdtempSync(join(tmpdir(), "code0-owner-kill-test-"));
  const receipt = join(directory, "watchdog-receipt.json");
  const fixture = join(directory, "owner-fixture.test.mjs");
  const moduleUrl = new URL("./helpers/rendered-next.mjs", import.meta.url).href;
  writeFileSync(fixture, `import { test } from "node:test"; import { createRenderedNext } from ${JSON.stringify(moduleUrl)}; test("owner", async () => { const harness = createRenderedNext("outer-kill", { watchdogReceipt: ${JSON.stringify(receipt)} }); await harness.start(); console.log("OWNER_READY " + JSON.stringify(harness.state)); await new Promise(() => {}); });`);
  const environment = { ...process.env };
  delete environment.NODE_TEST_CONTEXT;
  const outer = spawn(process.execPath, ["--test", fixture], { env: environment, stdio: ["ignore", "pipe", "pipe"] });

  try {
    const state = await waitForOutput(outer, "OWNER_READY ");
    const outerExit = once(outer, "exit");
    const outputEnd = once(outer.stdout, "end");
    const { closed: watchdogExit } = await monitorWatchdog(state.completion);

    // When the outer runner is killed without giving its test worker a teardown callback
    const receiptValue = await waitForReceipt(receipt, () => outer.kill("SIGKILL"));
    const [code, signal] = await outerExit;
    await Promise.all([outputEnd, watchdogExit]);

    // Then the independent watchdog has exited after removing every leased resource
    assert.equal(code, null);
    assert.equal(signal, "SIGKILL");
    assert.equal(receiptValue.reason, "outer-eof");
    assert.equal(receiptValue.ownerDisconnected, true);
    assert.deepEqual(receiptValue.livePids, []);
    assert.equal(receiptValue.acceptedHandleCount, 2);
    assert.equal(receiptValue.settledHandleCount, 2);
    assert.equal(existsSync(state.workspace), false);
    assert.equal(existsSync(state.profile), false);
    assert.equal(existsSync(state.cache), false);
    assert.equal(existsSync(join(state.profile, "DevToolsActivePort")), false);
    assert.equal(receiptValue.chromeSingleton, state.chromeSingleton);
    assert.equal(existsSync(state.chromeSingleton), false);
    for (const pid of [...receiptValue.processPids, receiptValue.ownerPid, receiptValue.watchdogPid]) await processAbsent(pid);
    await listenerClosed(state.port);
    if (process.env.RENDERED_STRESS_REPORT === "1") console.log(`OUTER_RECEIPT ${JSON.stringify({ outerPid: outer.pid, state, receipt: receiptValue })}`);
  } finally {
    if (outer.exitCode === null && outer.signalCode === null) outer.kill("SIGKILL");
    rmSync(directory, { recursive: true, force: true });
  }
});

test("watchdog accounts for concurrent in-flight launches across repeated outer SIGKILL", async () => {
  // Given repeated outer runners with many accepted launches held behind a registration barrier
  const leaseUrl = new URL("./helpers/rendered-lease.mjs", import.meta.url).href;
  const launchCount = 20;
  const summaries = [];
  for (let iteration = 0; iteration < 8; iteration += 1) {
    const registrationBarrier = iteration % 2 === 0 ? launchCount : 1;
    const directory = mkdtempSync(join(tmpdir(), `code0-launch-stress-${iteration}-`));
    const receipt = join(directory, "receipt.json");
    const fixture = join(directory, "stress-fixture.test.mjs");
    const childSource = `require("node:net").createServer().listen(0, "127.0.0.1")`;
    writeFileSync(fixture, `import { test } from "node:test"; import { createRenderedLease } from ${JSON.stringify(leaseUrl)}; test("stress", async () => { const created = await createRenderedLease("launch-stress", crypto.randomUUID(), { receipt: ${JSON.stringify(receipt)} }); const registered = created.lease.waitForRegistrations(${registrationBarrier}); for (let index = 0; index < ${launchCount}; index += 1) created.lease.launch("stress-" + index, process.execPath, ["-e", ${JSON.stringify(childSource)}], { cwd: ${JSON.stringify(directory)}, env: process.env, holdRegistration: true }, /never/, "held launch").catch(() => {}); await registered; console.log("STRESS_READY " + JSON.stringify({ ...created.paths, watchdogPid: created.watchdogPid, ownerPid: process.pid })); await new Promise(() => {}); });`);
    const environment = { ...process.env };
    delete environment.NODE_TEST_CONTEXT;
    const outer = spawn(process.execPath, ["--test", fixture], { env: environment, stdio: ["ignore", "pipe", "pipe"] });

    try {
      const state = await waitForOutput(outer, "STRESS_READY ");
      const outerExit = once(outer, "exit");
      const { closed: watchdogExit } = await monitorWatchdog(state.completion);
      const receiptValue = await waitForReceipt(receipt, () => outer.kill("SIGKILL"));
      await Promise.all([outerExit, watchdogExit]);

      // When outer death races every held launch, all accepted operations settle before cleanup closes
      assert.deepEqual(receiptValue.transitions, ["active", "cleaning", "closed"]);
      assert.ok(receiptValue.acceptedLaunches >= registrationBarrier && receiptValue.acceptedLaunches <= launchCount);
      assert.equal(receiptValue.inFlightAtCleanup, receiptValue.acceptedLaunches);
      assert.ok(receiptValue.acceptedLaunches + receiptValue.rejectedLaunches <= launchCount);
      assert.equal(receiptValue.processPids.length, receiptValue.acceptedLaunches);
      assert.equal(receiptValue.ownerDisconnected, true);
      assert.deepEqual(receiptValue.livePids, []);
      assert.equal(receiptValue.acceptedHandleCount, receiptValue.settledHandleCount);
      assert.equal(existsSync(state.workspace), false);
      assert.equal(existsSync(state.profile), false);
      assert.equal(existsSync(state.cache), false);
      assert.equal(existsSync(join(state.profile, "DevToolsActivePort")), false);
      for (const pid of receiptValue.processPids) await processAbsent(pid);
      await processAbsent(receiptValue.ownerPid);
      await processAbsent(receiptValue.watchdogPid);
      summaries.push({ iteration, registrationBarrier, accepted: receiptValue.acceptedLaunches, rejected: receiptValue.rejectedLaunches, inFlight: receiptValue.inFlightAtCleanup, clean: receiptValue.clean });
    } finally {
      if (outer.exitCode === null && outer.signalCode === null) outer.kill("SIGKILL");
      rmSync(directory, { recursive: true, force: true });
    }
  }
  assert.equal(summaries.length, 8);
  if (process.env.RENDERED_STRESS_REPORT === "1") console.log(`STRESS_RECEIPTS ${JSON.stringify(summaries)}`);
});

test("watchdog rejects late launches after cleanup begins", async () => {
  // Given a live lease whose cleanup transition is explicitly observed
  const directory = mkdtempSync(join(tmpdir(), "code0-late-launch-test-"));
  const receipt = join(directory, "receipt.json");
  const created = await createRenderedLease("late-launch", crypto.randomUUID(), { receipt });

  try {
    // When cleanup enters cleaning and a spawn request arrives afterward
    await created.lease.beginCleanup("late-launch-test");
    await assert.rejects(
      created.lease.launch("late", process.execPath, ["-e", "process.exit(0)"], { cwd: directory, env: process.env }, /never/, "late"),
      { code: "LEASE_CLOSED" },
    );
    const result = await created.lease.finishCleanup();

    // Then no child launches and the closed transition is recorded atomically
    assert.equal(result.clean, true);
    assert.deepEqual(result.transitions, ["active", "cleaning", "closed"]);
    assert.equal(result.acceptedLaunches, 0);
    assert.equal(result.rejectedLaunches, 1);
    assert.deepEqual(result.processPids, []);
    await processAbsent(created.watchdogPid);
  } finally {
    await created.lease.close().catch(() => {});
    rmSync(directory, { recursive: true, force: true });
  }
});

test("rendered helper tears down its process tree and artifacts on SIGTERM", async () => {
  // Given a child process with a live rendered lifecycle
  const moduleUrl = new URL("./helpers/rendered-next.mjs", import.meta.url).href;
  const script = `import { createRenderedNext } from ${JSON.stringify(moduleUrl)}; const harness = createRenderedNext("helper-signal"); await harness.start(); console.log(JSON.stringify(harness.state));`;
  const child = spawn(process.execPath, ["--input-type=module", "-e", script], { stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  const state = await new Promise((resolveState, reject) => {
    const timer = setTimeout(() => reject(new Error(`signal fixture readiness timed out: ${output}`)), 60_000);
    child.stdout.on("data", (chunk) => {
      output += chunk;
      const line = output.split("\n").find((candidate) => candidate.startsWith("{"));
      if (!line) return;
      clearTimeout(timer);
      resolveState(JSON.parse(line));
    });
  });

  // When the owning process receives a termination signal
  child.kill("SIGTERM");
  const [code] = await once(child, "exit");

  // Then cleanup completes before the signal exit
  assert.equal(code, 143);
  assert.equal(existsSync(state.workspace), false);
  assert.equal(existsSync(state.profile), false);
  assert.equal(existsSync(state.chromeSingleton), false);
  for (const pid of [...state.processPids, state.watchdogPid]) await processAbsent(pid);
});
