import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, readlinkSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  ChromeSingletonOwnershipError,
  cleanupChromeSingleton,
  resolveChromeSingleton,
  verifyChromeSingleton,
} from "./helpers/rendered-chrome-cleanup.mjs";
import { createRenderedNext, renderedArtifactsExist } from "./helpers/rendered-next.mjs";

// Singleton targets only: macOS names them com.google.Chrome.XXXX, Linux
// .com.google.Chrome.XXXX or .org.chromium.Chromium.XXXX. Chrome's other temp
// directories (com.google.Chrome.chrome_chrome_url_fetcher_.XXXX on Linux) are
// not what the harness owns and are left out of the comparison.
const SINGLETON_NAME = /^\.?(?:com\.google\.Chrome|org\.chromium\.Chromium)\.[A-Za-z0-9]+$/;

function chromeSingletonDirectories() {
  return new Set(readdirSync(tmpdir()).filter((name) => SINGLETON_NAME.test(name)));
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

async function activeOwner() {
  const owner = spawn(process.execPath, ["-e", "console.log('READY'); setInterval(() => {}, 1000)"], { stdio: ["ignore", "pipe", "pipe"] });
  await new Promise((resolveReady, reject) => {
    owner.stdout.once("data", resolveReady);
    owner.once("error", reject);
  });
  return owner;
}

async function stopOwner(owner) {
  if (owner.exitCode !== null || owner.signalCode !== null) return;
  const exited = once(owner, "exit");
  owner.kill("SIGKILL");
  await exited;
}

async function createSingletonFixture(prefix = "com.google.Chrome.") {
  const profile = mkdtempSync(join(tmpdir(), "code0-chrome-cleanup-unit-"));
  const directory = mkdtempSync(join(tmpdir(), prefix));
  const socket = join(directory, "SingletonSocket");
  const source = `require("node:net").createServer().listen(${JSON.stringify(socket)}, () => console.log("READY"))`;
  const socketOwner = spawn(process.execPath, ["-e", source], { stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  await new Promise((resolveReady, reject) => {
    const timer = setTimeout(() => reject(new Error(`socket fixture timed out: ${output}`)), 5_000);
    socketOwner.stdout.on("data", (chunk) => {
      output += chunk;
      if (!output.includes("READY")) return;
      clearTimeout(timer);
      resolveReady();
    });
    socketOwner.once("error", reject);
  });
  const cookie = crypto.randomUUID().replaceAll("-", "");
  symlinkSync(cookie, join(directory, "SingletonCookie"));
  symlinkSync(cookie, join(profile, "SingletonCookie"));
  symlinkSync(socket, join(profile, "SingletonSocket"));
  return { profile, directory, socketOwner };
}

async function stopSocketOwner(fixture) {
  if (fixture.socketOwner.exitCode !== null || fixture.socketOwner.signalCode !== null) return;
  const exited = once(fixture.socketOwner, "exit");
  fixture.socketOwner.kill("SIGKILL");
  await exited;
}

async function closeFixture(fixture) {
  await stopSocketOwner(fixture);
  rmSync(fixture.profile, { recursive: true, force: true });
  rmSync(fixture.directory, { recursive: true, force: true });
}

test("profile link replacement invalidates the ownership proof", async () => {
  // Given ownership captured before a same-value profile cookie link is replaced
  const fixture = await createSingletonFixture();
  try {
    const ownership = resolveChromeSingleton(fixture.profile, fixture.directory);
    const cookiePath = join(fixture.profile, "SingletonCookie");
    const cookie = readlinkSync(cookiePath);
    unlinkSync(cookiePath);
    symlinkSync(cookie, cookiePath);

    // When cleanup ownership is reverified
    assert.throws(
      () => verifyChromeSingleton(ownership, fixture.socketOwner),
      (error) => error instanceof ChromeSingletonOwnershipError && error.code === "IDENTITY_CHANGED",
    );

    // Then the target remains untouched
    assert.equal(existsSync(fixture.directory), true);
  } finally {
    await closeFixture(fixture);
  }
});

test("raw ownership cannot invoke deletion", async () => {
  // Given raw ownership and an exited process without a verified proof token
  const fixture = await createSingletonFixture();
  try {
    const ownership = resolveChromeSingleton(fixture.profile, fixture.directory);

    // When raw ownership is passed to cleanup
    assert.throws(
      () => cleanupChromeSingleton(ownership),
      (error) => error instanceof ChromeSingletonOwnershipError && error.code === "UNVERIFIED_OWNERSHIP",
    );

    // Then the target remains untouched
    assert.equal(existsSync(fixture.directory), true);
  } finally {
    await closeFixture(fixture);
  }
});

test("verified exact owner must exit before deletion", async () => {
  // Given ownership bound to a still-active ChildProcess handle
  const fixture = await createSingletonFixture();
  const owner = await activeOwner();
  try {
    const proof = verifyChromeSingleton(resolveChromeSingleton(fixture.profile, fixture.directory), owner);

    // When cleanup observes that exact handle before exit
    assert.throws(
      () => cleanupChromeSingleton(proof),
      (error) => error instanceof ChromeSingletonOwnershipError && error.code === "OWNER_ACTIVE",
    );

    // Then the target remains untouched
    assert.equal(existsSync(fixture.directory), true);
  } finally {
    await stopOwner(owner);
    await closeFixture(fixture);
  }
});

test("an open exact singleton target is preserved after its claimed owner exits", async () => {
  // Given verified ownership, an exited owner, and a different process still listening on the exact socket
  const fixture = await createSingletonFixture();
  const owner = await activeOwner();
  try {
    const proof = verifyChromeSingleton(resolveChromeSingleton(fixture.profile, fixture.directory), owner);
    await stopOwner(owner);

    // When cleanup checks the exact target's open handles
    assert.throws(
      () => cleanupChromeSingleton(proof),
      (error) => error instanceof ChromeSingletonOwnershipError && error.code === "TARGET_ACTIVE",
    );

    // Then the live target remains untouched
    assert.equal(existsSync(fixture.directory), true);
    assert.equal(fixture.socketOwner.exitCode, null);
  } finally {
    await stopOwner(owner);
    await closeFixture(fixture);
  }
});

test("a replacement raced before quarantine is restored and never deleted", async () => {
  // Given two verified targets whose socket owners have exited without unlinking their sockets
  const owned = await createSingletonFixture();
  const replacement = await createSingletonFixture();
  const owner = await activeOwner();
  const proof = verifyChromeSingleton(resolveChromeSingleton(owned.profile, owned.directory), owner);
  await Promise.all([stopOwner(owner), stopSocketOwner(owned), stopSocketOwner(replacement)]);
  const originalAside = `${owned.directory}.original`;
  const replacementInode = statSync(replacement.directory).ino;
  try {
    // When the original is swapped for the replacement immediately before atomic quarantine
    assert.throws(
      () => cleanupChromeSingleton(proof, () => {
        renameSync(owned.directory, originalAside);
        renameSync(replacement.directory, owned.directory);
      }),
      (error) => error instanceof ChromeSingletonOwnershipError && error.code === "IDENTITY_CHANGED",
    );

    // Then the replacement is restored at the public path and the original also remains
    assert.equal(statSync(owned.directory).ino, replacementInode);
    assert.equal(existsSync(originalAside), true);
  } finally {
    rmSync(owned.profile, { recursive: true, force: true });
    rmSync(replacement.profile, { recursive: true, force: true });
    rmSync(owned.directory, { recursive: true, force: true });
    rmSync(originalAside, { recursive: true, force: true });
    rmSync(replacement.directory, { recursive: true, force: true });
  }
});

test("unsafe singleton paths and ownership claims are refused", async () => {
  const valid = await createSingletonFixture();
  const outside = await createSingletonFixture("code0-chrome-outside-");
  const escapedDirectory = join(tmpdir(), `com.google.Chrome.${crypto.randomUUID().replaceAll("-", "")}`);
  symlinkSync(outside.directory, escapedDirectory, "dir");
  const escapedProfile = mkdtempSync(join(tmpdir(), "code0-chrome-escape-profile-"));
  symlinkSync(join(escapedDirectory, "SingletonSocket"), join(escapedProfile, "SingletonSocket"));
  symlinkSync(readlinkSync(join(outside.directory, "SingletonCookie")), join(escapedProfile, "SingletonCookie"));
  try {
    const cases = [
      () => resolveChromeSingleton(valid.profile, outside.directory),
      () => resolveChromeSingleton(valid.profile, valid.directory, process.getuid() + 1),
      () => resolveChromeSingleton(outside.profile, outside.directory),
      () => resolveChromeSingleton(escapedProfile, escapedDirectory),
    ];
    for (const claim of cases) assert.throws(claim, ChromeSingletonOwnershipError);
    assert.equal(existsSync(valid.directory), true);
    assert.equal(existsSync(outside.directory), true);
  } finally {
    rmSync(escapedProfile, { recursive: true, force: true });
    rmSync(escapedDirectory, { force: true });
    await Promise.all([closeFixture(valid), closeFixture(outside)]);
  }
});

test("managed Chrome removes its exact external singleton target on every close", async () => {
  const before = chromeSingletonDirectories();
  const observedTargets = [];
  for (let iteration = 0; iteration < 3; iteration += 1) {
    const harness = createRenderedNext(`singleton-repeat-${iteration}`);
    await harness.start();
    try {
      const target = harness.state.chromeSingleton;
      assert.equal(typeof target, "string");
      assert.equal(existsSync(target), true);
      observedTargets.push(target);
    } finally {
      await harness.close();
    }
    const target = observedTargets.at(-1);
    assert.equal(existsSync(target), false);
    assert.equal(renderedArtifactsExist(harness.state), false);
    for (const pid of [...harness.state.processPids, harness.state.watchdogPid]) await processAbsent(pid);
  }
  assert.equal(new Set(observedTargets).size, 3);
  assert.deepEqual(chromeSingletonDirectories(), before);
});
