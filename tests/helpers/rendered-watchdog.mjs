import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, fstatSync, mkdtempSync, rmSync } from "node:fs";
import { createServer, Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanupChromeSingleton, resolveChromeSingleton, verifyChromeSingleton } from "./rendered-chrome-cleanup.mjs";
import { stopManagedChildren } from "./rendered-process-cleanup.mjs";
import { writeWatchdogReceipt } from "./rendered-watchdog-receipt.mjs";

const children = new Map();
const acceptedHandles = new Map();
const settledHandles = new Set();
const launches = new Set();
const heldLaunches = new Set();
const seenRequestIds = new Set();
const processPids = [];
const ownerPid = process.ppid;
const transitions = ["active"];
let state = "active";
let initialized = false;
let acceptedLaunches = 0;
let rejectedLaunches = 0;
let duplicateInitRequests = 0;
let duplicateRequestIds = 0;
let inFlightAtCleanup = 0;
let cleanupReason;
let cleanupPromise;
let abortPromise;
let paths;
let receipt;
let completionPath;
let chromeSingleton;
let chromeOwner;
let chromeSingletonError;

function reply(message, callback) {
  if (process.connected) process.send(message, callback);
  else callback?.();
}

function exitWatchdog() {
  if (completionPath) rmSync(completionPath, { force: true });
  process.exit(0);
}

function protocolError(message, code, text) {
  reply({ correlationToken: message.correlationToken, requestId: message.requestId, ok: false, error: { code, message: text } });
}

function rejectRequest(message) {
  rejectedLaunches += 1;
  protocolError(message, "LEASE_CLOSED", `watchdog is ${state}`);
}

function beginCleanup(reason) {
  if (state === "active") {
    state = "cleaning";
    transitions.push(state);
    cleanupReason = reason;
    inFlightAtCleanup = launches.size;
    for (const release of heldLaunches) release();
    heldLaunches.clear();
  }
  return state;
}

function acceptSpawn(message) {
  if (state !== "active") {
    rejectRequest(message);
    return;
  }
  acceptedLaunches += 1;
  let child;
  try {
    child = spawn(message.command, message.args, {
      cwd: message.cwd,
      detached: true,
      env: message.env,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    reply({ correlationToken: message.correlationToken, requestId: message.requestId, ok: false, error: { code: error.code, message: error.message } });
    return;
  }

  children.set(message.requestId, child);
  acceptedHandles.set(message.requestId, { child, kind: message.kind });
  if (message.kind === "chrome") chromeOwner = child;
  if (child.pid !== undefined) processPids.push(child.pid);
  reply({ type: "registered", kind: message.kind, pid: child.pid, launchRequestId: message.requestId, correlationToken: message.correlationToken });

  let releaseHold = () => {};
  const hold = message.holdRegistration
    ? new Promise((resolveHold) => { releaseHold = resolveHold; heldLaunches.add(releaseHold); })
    : Promise.resolve();
  const spawned = new Promise((resolveSpawn, rejectSpawn) => {
    child.once("error", rejectSpawn);
    child.once("spawn", () => {
      child.stdout.on("data", (chunk) => reply({ type: "output", kind: message.kind, data: chunk.toString() }));
      child.stderr.on("data", (chunk) => reply({ type: "output", kind: message.kind, data: chunk.toString() }));
      resolveSpawn({ pid: child.pid });
    });
  });
  child.once("exit", (code, signal) => {
    settledHandles.add(message.requestId);
    if (children.get(message.requestId) === child) children.delete(message.requestId);
    reply({ type: "exit", kind: message.kind, code, signal });
  });

  const operation = Promise.all([spawned, hold])
    .then(([value]) => reply({ correlationToken: message.correlationToken, requestId: message.requestId, ok: true, value }))
    .catch((error) => {
      settledHandles.add(message.requestId);
      if (children.get(message.requestId) === child) children.delete(message.requestId);
      reply({ correlationToken: message.correlationToken, requestId: message.requestId, ok: false, error: { code: error.code, message: error.message } });
    })
    .finally(() => {
      heldLaunches.delete(releaseHold);
      launches.delete(operation);
    });
  launches.add(operation);
}

function finishCleanup(abrupt = false) {
  if (cleanupPromise) return cleanupPromise;
  beginCleanup(cleanupReason ?? "cleanup");
  cleanupPromise = (async () => {
    await Promise.allSettled([...launches]);
    let chromeProof;
    try {
      if (!chromeSingleton && paths?.profile && existsSync(join(paths.profile, "SingletonSocket"))) {
        chromeSingleton = resolveChromeSingleton(paths.profile);
      }
      if (chromeSingleton && chromeOwner) chromeProof = verifyChromeSingleton(chromeSingleton, chromeOwner);
      else if (chromeSingleton) throw Object.assign(new Error("Chrome owner handle is unavailable"), { code: "OWNER_HANDLE_MISSING" });
    } catch (error) {
      chromeSingletonError = error instanceof Error ? { name: error.name, code: error.code, message: error.message } : { message: String(error) };
    }
    await stopManagedChildren(children.values(), abrupt);
    children.clear();
    try {
      if (chromeProof) cleanupChromeSingleton(chromeProof);
      else if (chromeSingleton && !chromeSingletonError) throw Object.assign(new Error("Chrome owner handle is unavailable"), { code: "OWNER_HANDLE_MISSING" });
    } catch (error) {
      chromeSingletonError = error instanceof Error ? { name: error.name, code: error.code, message: error.message } : { message: String(error) };
    }
    if (paths?.profile) rmSync(paths.profile, { recursive: true, force: true });
    if (paths?.workspace) rmSync(paths.workspace, { recursive: true, force: true });
    const livePids = [...acceptedHandles]
      .filter(([requestId, record]) => !settledHandles.has(requestId) || (record.child.exitCode === null && record.child.signalCode === null))
      .map(([, record]) => record.child.pid)
      .filter((pid) => pid !== undefined);
    const pathsAbsent = !paths || (!existsSync(paths.workspace) && !existsSync(paths.profile) && !existsSync(paths.cache));
    const singletonAbsent = !chromeSingleton || !existsSync(chromeSingleton.target.directory.path);
    const clean = launches.size === 0 && children.size === 0 && settledHandles.size === acceptedHandles.size && livePids.length === 0 && pathsAbsent && singletonAbsent && !chromeSingletonError;
    if (clean) {
      state = "closed";
      transitions.push(state);
    }
    return {
      reason: cleanupReason, clean, ownerPid, ownerDisconnected: !process.connected,
      watchdogPid: process.pid, processPids, livePids, paths, transitions,
      acceptedLaunches, rejectedLaunches, duplicateInitRequests, duplicateRequestIds,
      acceptedHandleCount: acceptedHandles.size, settledHandleCount: settledHandles.size,
      inFlightAtCleanup, chromeSingleton: chromeSingleton?.target.directory.path,
      chromeSingletonOwnership: chromeSingleton, chromeOwnerPid: chromeOwner?.pid, chromeSingletonError,
    };
  })();
  return cleanupPromise;
}

function acceptIdentity(message) {
  if (message.type === "init" && initialized) {
    duplicateInitRequests += 1;
    seenRequestIds.add(message.requestId);
    protocolError(message, "DUPLICATE_INIT", "watchdog init is one-shot");
    return false;
  }
  if (seenRequestIds.has(message.requestId)) {
    duplicateRequestIds += 1;
    protocolError(message, "DUPLICATE_REQUEST", `request ${message.requestId} was already used`);
    return false;
  }
  seenRequestIds.add(message.requestId);
  return true;
}

process.on("message", (message) => {
  if (!acceptIdentity(message)) return;
  if (message.type === "init") {
    initialized = true;
    if (state !== "active") return rejectRequest(message);
    const workspace = mkdtempSync(join(tmpdir(), `code0-rendered-${message.name}-`));
    const profile = mkdtempSync(join(tmpdir(), `code0-chrome-${message.name}-`));
    paths = { workspace, profile, cache: join(workspace, `.next-${message.id}`) };
    receipt = message.receipt;
    if (!receipt) {
      reply({ correlationToken: message.correlationToken, requestId: message.requestId, ok: true, value: paths });
      return;
    }
    completionPath = join(tmpdir(), `code0-watchdog-${process.pid}.socket`);
    paths.completion = completionPath;
    rmSync(completionPath, { force: true });
    const completionServer = createServer();
    completionServer.once("error", (error) => reply({ correlationToken: message.correlationToken, requestId: message.requestId, ok: false, error: { code: error.code, message: error.message } }));
    completionServer.listen(completionPath, () => reply({ correlationToken: message.correlationToken, requestId: message.requestId, ok: true, value: paths }));
    return;
  }
  if (message.type === "spawn") return acceptSpawn(message);
  if (message.type === "ownChromeSingleton") {
    if (message.profile !== paths?.profile) return protocolError(message, "PROFILE_MISMATCH", "profile is not owned by this lease");
    const ownerRecord = [...acceptedHandles.values()].find(({ child, kind }) => kind === "chrome" && child === chromeOwner && child.pid === message.ownerPid);
    if (!ownerRecord) return protocolError(message, "OWNER_HANDLE_MISMATCH", "Chrome owner is not an exact registered handle");
    try {
      chromeSingleton = resolveChromeSingleton(message.profile, message.target);
      chromeOwner = ownerRecord.child;
      reply({ correlationToken: message.correlationToken, requestId: message.requestId, ok: true, value: { target: chromeSingleton.target.directory.path } });
    } catch (error) {
      protocolError(message, error.code ?? "SINGLETON_REFUSED", error instanceof Error ? error.message : String(error));
    }
    return;
  }
  if (message.type === "beginCleanup") {
    const nextState = beginCleanup(message.reason);
    reply({ correlationToken: message.correlationToken, requestId: message.requestId, ok: true, value: { state: nextState } });
    return;
  }
  if (message.type === "finishCleanup") {
    finishCleanup().then((result) => {
      writeWatchdogReceipt(receipt, result);
      reply(
        { correlationToken: message.correlationToken, requestId: message.requestId, ok: result.clean, value: result, error: result.clean ? undefined : { message: "watchdog cleanup incomplete" } },
        exitWatchdog,
      );
    });
  }
});

function abort(reason) {
  if (abortPromise) return abortPromise;
  abortPromise = (async () => {
    const killOwner = reason === "outer-eof" && process.connected;
    beginCleanup(reason);
    let result = await finishCleanup(true);
    if (killOwner && process.connected) {
      const ownerEof = once(process, "disconnect");
      process.kill(ownerPid, "SIGKILL");
      await ownerEof;
      result = { ...result, ownerDisconnected: true };
    }
    writeWatchdogReceipt(receipt, result);
    exitWatchdog();
  })();
  return abortPromise;
}

const boundaryType = fstatSync(1);
if (boundaryType.isSocket() || boundaryType.isFIFO()) {
  const ownerBoundary = new Socket({ fd: 1, readable: true, writable: false });
  ownerBoundary.once("end", () => abort("outer-eof"));
  ownerBoundary.resume();
}
process.on("disconnect", () => abort("owner-eof"));
