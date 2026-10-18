import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, watch, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { createRenderedLease } from "./helpers/rendered-lease.mjs";

const READY_CHILD = `console.log("READY"); require("node:net").createServer().listen(0, "127.0.0.1")`;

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

async function createLease(name) {
  const directory = mkdtempSync(join(tmpdir(), `code0-${name}-test-`));
  const receipt = join(directory, "receipt.json");
  const created = await createRenderedLease(name, crypto.randomUUID(), { receipt });
  return { ...created, directory, receipt };
}

function spawnFields(kind, directory) {
  return { kind, command: process.execPath, args: ["-e", READY_CHILD], cwd: directory, env: process.env, holdRegistration: true };
}

async function closeFixture(fixture) {
  const result = await fixture.lease.close();
  assert.equal(result.clean, true);
  assert.deepEqual(result.livePids, []);
  await processAbsent(fixture.watchdogPid);
  rmSync(fixture.directory, { recursive: true, force: true });
  return result;
}

test("watchdog rejects duplicate init without overwriting leased paths", async () => {
  const fixture = await createLease("duplicate-init");
  const original = { ...fixture.paths };
  try {
    await assert.rejects(
      fixture.lease.requestWithId(50_001, "init", { name: "duplicate-init-overwrite", id: crypto.randomUUID() }),
      { code: "DUPLICATE_INIT" },
    );
    assert.deepEqual(fixture.paths, original);
    assert.equal(readdirSync(tmpdir()).some((name) => name.startsWith("code0-rendered-duplicate-init-overwrite-")), false);
    const result = await closeFixture(fixture);
    assert.equal(result.duplicateInitRequests, 1);
    assert.equal(result.duplicateRequestIds, 0);
    assert.equal(result.acceptedLaunches, 0);
  } finally {
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

test("correlation tokens preserve callers when duplicate rejection precedes accepted spawn", async () => {
  const fixture = await createLease("duplicate-active");
  const requestId = 50_002;
  try {
    const registered = fixture.lease.waitForRegistrations(1);
    const original = fixture.lease.requestWithId(requestId, "spawn", spawnFields("active-original", fixture.directory));
    await registered;
    const duplicate = fixture.lease.requestWithId(requestId, "spawn", spawnFields("active-duplicate", fixture.directory));
    const secondDuplicate = fixture.lease.requestWithId(requestId, "spawn", spawnFields("active-second-duplicate", fixture.directory));

    // Duplicate rejections arrive while the accepted response remains held.
    await Promise.all([
      assert.rejects(duplicate, { code: "DUPLICATE_REQUEST" }),
      assert.rejects(secondDuplicate, { code: "DUPLICATE_REQUEST" }),
    ]);
    await fixture.lease.beginCleanup("duplicate-active");
    const accepted = await original;
    assert.equal(accepted.pid, fixture.lease.processPids[0]);
    const result = await fixture.lease.finishCleanup();

    assert.equal(result.acceptedLaunches, 1);
    assert.equal(result.duplicateRequestIds, 2);
    assert.equal(result.acceptedHandleCount, 1);
    assert.equal(result.settledHandleCount, 1);
    assert.deepEqual(result.livePids, []);
    assert.deepEqual(fixture.lease.protocolErrors, []);
  } finally {
    await fixture.lease.close().catch(() => {});
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

test("accepted response remains with its caller when it precedes duplicate rejection", async () => {
  const fixture = await createLease("duplicate-reverse");
  const requestId = 50_005;
  try {
    const original = fixture.lease.requestWithId(requestId, "spawn", { ...spawnFields("reverse-original", fixture.directory), holdRegistration: false });
    const accepted = await original;
    const duplicate = fixture.lease.requestWithId(requestId, "spawn", spawnFields("reverse-duplicate", fixture.directory));

    assert.equal(accepted.pid, fixture.lease.processPids[0]);
    await assert.rejects(duplicate, { code: "DUPLICATE_REQUEST" });
    const result = await closeFixture(fixture);
    assert.equal(result.acceptedLaunches, 1);
    assert.equal(result.duplicateRequestIds, 1);
  } finally {
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

test("missing unknown and replayed response tokens cannot settle an accepted caller", async () => {
  const fixture = await createLease("response-correlation");
  const requestId = 50_006;
  try {
    const registered = fixture.lease.waitForRegistrations(1);
    const original = fixture.lease.requestWithId(requestId, "spawn", spawnFields("correlated-original", fixture.directory));
    await registered;
    const originalToken = fixture.lease.correlationTokens.at(-1);
    fixture.lease.child.emit("message", { ok: true, value: { pid: -1 } });
    fixture.lease.child.emit("message", { correlationToken: "unknown-token", ok: true, value: { pid: -2 } });
    fixture.lease.child.emit("message", { correlationToken: fixture.lease.correlationTokens[0], ok: true, value: { pid: -3 } });

    await fixture.lease.beginCleanup("response-correlation");
    const accepted = await original;
    assert.equal(accepted.pid, fixture.lease.processPids[0]);
    fixture.lease.child.emit("message", { correlationToken: originalToken, ok: true, value: { pid: -4 } });
    const result = await fixture.lease.finishCleanup();
    assert.deepEqual(
      fixture.lease.protocolErrors.map(({ code }) => code),
      ["MISSING_CORRELATION", "UNKNOWN_CORRELATION", "DUPLICATE_RESPONSE", "DUPLICATE_RESPONSE"],
    );
    assert.equal(fixture.lease.pending.size, 0);
    assert.equal(result.acceptedLaunches, 1);
    assert.deepEqual(result.livePids, []);
  } finally {
    await fixture.lease.close().catch(() => {});
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

test("watchdog rejects a request ID reused after its child exits", async () => {
  const fixture = await createLease("duplicate-after-exit");
  const requestId = 50_003;
  try {
    const exited = fixture.lease.waitForExit("short-child");
    await fixture.lease.launch(
      "short-child", process.execPath, ["-e", `console.log("READY")`],
      { cwd: fixture.directory, env: process.env, requestId }, /READY/, "short child",
    );
    await exited;
    await assert.rejects(
      fixture.lease.requestWithId(requestId, "spawn", spawnFields("reused", fixture.directory)),
      { code: "DUPLICATE_REQUEST" },
    );
    const result = await closeFixture(fixture);
    assert.equal(result.acceptedLaunches, 1);
    assert.equal(result.duplicateRequestIds, 1);
    assert.equal(result.processPids.length, 1);
  } finally {
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

test("watchdog prioritizes duplicate identity rejection during cleaning", async () => {
  const fixture = await createLease("duplicate-cleaning");
  const requestId = 50_004;
  try {
    const registered = fixture.lease.waitForRegistrations(1);
    const launch = fixture.lease.launch(
      "cleaning-child", process.execPath, ["-e", READY_CHILD],
      { cwd: fixture.directory, env: process.env, holdRegistration: true, requestId }, /READY/, "cleaning child",
    );
    await registered;
    await fixture.lease.beginCleanup("duplicate-cleaning");
    await assert.rejects(
      fixture.lease.requestWithId(requestId, "spawn", spawnFields("cleaning-duplicate", fixture.directory)),
      { code: "DUPLICATE_REQUEST" },
    );
    await launch;
    const result = await fixture.lease.finishCleanup();
    assert.equal(result.acceptedLaunches, 1);
    assert.equal(result.duplicateRequestIds, 1);
    assert.deepEqual(result.livePids, []);
  } finally {
    await fixture.lease.close().catch(() => {});
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

function waitForOutput(child, marker) {
  return new Promise((resolveOutput, reject) => {
    let output = "";
    const timer = setTimeout(() => reject(new Error(`mixed stress readiness timed out: ${output}`)), 30_000);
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
    const watcher = watch(dirname(path), (_, filename) => {
      if (filename !== "receipt.json" || !existsSync(path)) return;
      clearTimeout(timer);
      watcher.close();
      resolveReceipt(JSON.parse(readFileSync(path, "utf8")));
    });
    const timer = setTimeout(() => { watcher.close(); reject(new Error("mixed stress receipt timed out")); }, 20_000);
    trigger();
  });
}

async function monitorCompletion(path) {
  const socket = connect(path);
  const closed = once(socket, "close");
  await once(socket, "connect");
  return { closed };
}

test("mixed unique and duplicate spawn IDs clean under repeated outer SIGKILL", async () => {
  const leaseUrl = new URL("./helpers/rendered-lease.mjs", import.meta.url).href;
  const uniqueCount = 12;
  for (let iteration = 0; iteration < 6; iteration += 1) {
    const directory = mkdtempSync(join(tmpdir(), `code0-mixed-stress-${iteration}-`));
    const receipt = join(directory, "receipt.json");
    const fixturePath = join(directory, "fixture.test.mjs");
    writeFileSync(fixturePath, `import { test } from "node:test"; import { createRenderedLease } from ${JSON.stringify(leaseUrl)}; test("mixed", async () => { const created = await createRenderedLease("mixed-stress", crypto.randomUUID(), { receipt: ${JSON.stringify(receipt)} }); const registered = created.lease.waitForRegistrations(${uniqueCount}); for (let index = 0; index < ${uniqueCount}; index += 1) { const options = { cwd: ${JSON.stringify(directory)}, env: process.env, holdRegistration: true, requestId: 60000 + index }; created.lease.launch("mixed-" + index, process.execPath, ["-e", ${JSON.stringify(READY_CHILD)}], options, /READY/, "mixed").catch(() => {}); created.lease.launch("mixed-" + index, process.execPath, ["-e", ${JSON.stringify(READY_CHILD)}], options, /READY/, "mixed").catch(() => {}); } await registered; console.log("MIXED_READY " + JSON.stringify({ ...created.paths })); await new Promise(() => {}); });`);
    const environment = { ...process.env };
    delete environment.NODE_TEST_CONTEXT;
    const outer = spawn(process.execPath, ["--test", fixturePath], { env: environment, stdio: ["ignore", "pipe", "pipe"] });
    try {
      const state = await waitForOutput(outer, "MIXED_READY ");
      const completion = await monitorCompletion(state.completion);
      const outerExit = once(outer, "exit");
      const result = await waitForReceipt(receipt, () => outer.kill("SIGKILL"));
      await Promise.all([outerExit, completion.closed]);
      assert.equal(result.acceptedLaunches, uniqueCount);
      assert.equal(result.duplicateRequestIds, uniqueCount);
      assert.equal(result.acceptedHandleCount, uniqueCount);
      assert.equal(result.settledHandleCount, uniqueCount);
      assert.deepEqual(result.livePids, []);
      assert.equal(result.ownerDisconnected, true);
      assert.equal(result.clean, true);
      for (const pid of [...result.processPids, result.ownerPid, result.watchdogPid]) await processAbsent(pid);
      for (const path of [state.workspace, state.profile, state.cache, state.completion]) assert.equal(existsSync(path), false);
    } finally {
      if (outer.exitCode === null && outer.signalCode === null) outer.kill("SIGKILL");
      rmSync(directory, { recursive: true, force: true });
    }
  }
});
