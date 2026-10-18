import { existsSync, lstatSync, mkdtempSync, readlinkSync, renameSync, rmSync } from "node:fs";
import { ChildProcess, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";

// macOS: /tmp/com.google.Chrome.XXXX; Linux: /tmp/.com.google.Chrome.XXXX or
// /tmp/.org.chromium.Chromium.XXXX (a leading dot, and Chromium's own name).
const CHROME_SINGLETON_BASENAME = /^\.?(?:com\.google\.Chrome|org\.chromium\.Chromium)\.[A-Za-z0-9]+$/;
const PROOF = Symbol("verified Chrome singleton ownership");

export class ChromeSingletonOwnershipError extends Error {
  constructor(code, path) {
    super(`Chrome singleton ownership refused (${code}): ${path}`);
    this.name = "ChromeSingletonOwnershipError";
    this.code = code;
    this.path = path;
  }
}

function refuse(code, path) {
  throw new ChromeSingletonOwnershipError(code, path);
}

function identity(path, kind, uid) {
  const metadata = lstatSync(path);
  if (!metadata[kind]() || metadata.uid !== uid) refuse("IDENTITY_TYPE_OR_OWNER", path);
  return { path, uid: metadata.uid, device: metadata.dev, inode: metadata.ino };
}

/**
 * A symlink's identity also carries its change time: a link removed and
 * recreated with the same target gets the freed inode number straight back on
 * ext4, so (uid, dev, ino) alone would call the replacement the original.
 */
function linkIdentity(path, uid) {
  return { ...identity(path, "isSymbolicLink", uid), target: readlinkSync(path), changed: String(lstatSync(path, { bigint: true }).ctimeNs) };
}

function inspectTarget(directory, uid, enforceBoundary = true) {
  if (enforceBoundary) {
    const tempRoot = resolve(tmpdir());
    if (dirname(directory) !== tempRoot || !CHROME_SINGLETON_BASENAME.test(basename(directory))) refuse("TEMP_BOUNDARY", directory);
  }
  return {
    directory: identity(directory, "isDirectory", uid),
    socket: identity(join(directory, "SingletonSocket"), "isSocket", uid),
    cookie: linkIdentity(join(directory, "SingletonCookie"), uid),
  };
}

function sameIdentity(expected, current, comparePath) {
  for (const key of Object.keys(expected)) {
    if (key !== "path" || comparePath) {
      if (expected[key] !== current[key]) return false;
    }
  }
  return true;
}

function assertSnapshot(expected, current, path, comparePath = true) {
  for (const key of Object.keys(expected)) {
    if (!sameIdentity(expected[key], current[key], comparePath)) refuse("IDENTITY_CHANGED", path);
  }
}

function targetHasOpenHandle(...directories) {
  // lsof lives in /usr/sbin on macOS and /usr/bin on Linux; PATH decides.
  const result = spawnSync("lsof", ["-Fn"], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  if (result.error?.code === "ENOENT") refuse("LSOF_MISSING", directories[0]);
  if (result.status !== 0) refuse("HANDLE_CHECK_FAILED", directories[0]);
  const targets = new Set(directories.flatMap((directory) => [
    resolve(directory),
    resolve(directory, "SingletonSocket"),
    resolve(directory, "SingletonCookie"),
  ]));
  // Linux lsof suffixes a unix socket's name with its type, "/tmp/x type=STREAM".
  return result.stdout
    .split("\n")
    .some((line) => line.startsWith("n/") && targets.has(resolve(line.slice(1).replace(/ type=\S+$/, ""))));
}

export function resolveChromeSingleton(profile, expectedTarget, uid = process.getuid?.()) {
  if (uid === undefined) refuse("UNKNOWN_OWNER", profile);
  const profileDirectory = identity(profile, "isDirectory", uid);
  const profileSocket = linkIdentity(join(profile, "SingletonSocket"), uid);
  const profileCookie = linkIdentity(join(profile, "SingletonCookie"), uid);
  if (!isAbsolute(profileSocket.target) || basename(profileSocket.target) !== "SingletonSocket") refuse("SOCKET_TARGET", profileSocket.target);
  const directory = dirname(profileSocket.target);
  if (expectedTarget !== undefined && resolve(expectedTarget) !== directory) refuse("TARGET_MISMATCH", directory);
  const target = inspectTarget(directory, uid);
  if (profileCookie.target !== target.cookie.target) refuse("COOKIE_MISMATCH", directory);
  return { uid, profile: { directory: profileDirectory, socket: profileSocket, cookie: profileCookie }, target };
}

export function verifyChromeSingleton(ownership, owner) {
  if (!(owner instanceof ChildProcess)) refuse("OWNER_HANDLE_INVALID", ownership.target.directory.path);
  const current = resolveChromeSingleton(ownership.profile.directory.path, ownership.target.directory.path, ownership.uid);
  assertSnapshot(ownership.profile, current.profile, ownership.profile.directory.path);
  assertSnapshot(ownership.target, current.target, ownership.target.directory.path);
  return { ownership, owner, [PROOF]: true };
}

function restoreQuarantine(quarantined, original, quarantineRoot) {
  if (existsSync(original)) refuse("RESTORE_BLOCKED", original);
  renameSync(quarantined, original);
  rmSync(quarantineRoot, { recursive: true });
}

export function cleanupChromeSingleton(verified, beforeQuarantine = () => {}) {
  if (verified?.[PROOF] !== true) refuse("UNVERIFIED_OWNERSHIP", "unknown");
  const { owner, ownership } = verified;
  const directory = ownership.target.directory.path;
  if (owner.exitCode === null && owner.signalCode === null) refuse("OWNER_ACTIVE", directory);
  if (!existsSync(directory)) return { removed: false, directory };
  assertSnapshot(ownership.target, inspectTarget(directory, ownership.uid), directory);
  if (targetHasOpenHandle(directory)) refuse("TARGET_ACTIVE", directory);
  beforeQuarantine();

  const quarantineRoot = mkdtempSync(join(tmpdir(), "code0-chrome-quarantine-"));
  const quarantined = join(quarantineRoot, basename(directory));
  renameSync(directory, quarantined);
  try {
    assertSnapshot(ownership.target, inspectTarget(quarantined, ownership.uid, false), directory, false);
    if (targetHasOpenHandle(directory, quarantined)) refuse("TARGET_ACTIVE", directory);
  } catch (error) {
    restoreQuarantine(quarantined, directory, quarantineRoot);
    throw error;
  }
  rmSync(quarantined, { recursive: true });
  rmSync(quarantineRoot, { recursive: true });
  return { removed: true, directory };
}
