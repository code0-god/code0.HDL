import assert from "node:assert/strict";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { createRenderedLease } from "./helpers/rendered-lease.mjs";

const HELD_CHILD = `require("node:net").createServer().listen(0, "127.0.0.1")`;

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

test("pending calls drain by correlation when watchdog IPC disconnects", async () => {
  // Given two accepted calls with distinct correlation tokens behind registration barriers
  const created = await createRenderedLease("disconnect-drain", crypto.randomUUID());
  const registrations = created.lease.waitForRegistrations(2);
  const fields = { command: process.execPath, args: ["-e", HELD_CHILD], cwd: created.paths.workspace, env: process.env, holdRegistration: true };
  const first = created.lease.requestWithId(70_001, "spawn", { ...fields, kind: "first" });
  const second = created.lease.requestWithId(70_002, "spawn", { ...fields, kind: "second" });
  await registrations;
  const watchdogExit = once(created.lease.child, "exit");

  // When the owner IPC channel closes before either accepted response
  created.lease.child.disconnect();
  const outcomes = await Promise.allSettled([first, second]);
  await watchdogExit;

  // Then each exact caller rejects once and watchdog cleanup leaves no resource
  assert.deepEqual(outcomes.map((outcome) => outcome.status === "rejected" && outcome.reason.code), ["WATCHDOG_DISCONNECTED", "WATCHDOG_DISCONNECTED"]);
  assert.equal(created.lease.pending.size, 0);
  assert.equal(new Set(created.lease.correlationTokens).size, created.lease.correlationTokens.length);
  for (const pid of [...created.lease.processPids, created.watchdogPid]) await processAbsent(pid);
  for (const path of [created.paths.workspace, created.paths.profile, created.paths.cache]) assert.equal(existsSync(path), false);
});
