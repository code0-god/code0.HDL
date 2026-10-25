import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../dist/assets/", import.meta.url));
const destination = fileURLToPath(
  new URL("../../../../public/wasm/bsc/2026.07.1-stp-1/", import.meta.url),
);
const sourceCommit = "63665af1d123270f508d1af0d775a7d243d7eb4f";
const release = "2026.07.1";
const compilerSha256 =
  "8264753692095395005feb4e6fd2563f1cedaef7016bd78f718508ffe913b33b";
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function licensePaths(directory, prefix = "LICENSES") {
  const paths = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      paths.push(...await licensePaths(join(directory, entry.name), path));
    } else {
      assert(entry.isFile(), `Expected regular license file: ${path}`);
      paths.push(path);
    }
  }
  return paths.sort();
}

// Validate every input before creating or writing public assets.
const manifestBytes = await readFile(join(source, "manifest.json"));
const manifest = JSON.parse(manifestBytes.toString("utf8"));
assert.equal(manifest.sourceCommit, sourceCommit);
assert.equal(manifest.release, release);
assert.equal(manifest.compilerSha256, compilerSha256);
assert.equal(manifest.compilerBytes, 54619930);
assert(Array.isArray(manifest.libraries));
assert.equal(manifest.libraries.length, 234);

const compiler = await readFile(join(source, "bsc.wasm"));
assert.equal(compiler.length, manifest.compilerBytes);
assert.equal(sha256(compiler), compilerSha256);
const libraryBytes = await readFile(join(source, "libraries.json"));
const libraries = JSON.parse(libraryBytes.toString("utf8"));
assert(Array.isArray(libraries));
assert.equal(libraries.length, 234);
const expected = new Map();
for (const entry of manifest.libraries) {
  assert.equal(typeof entry.path, "string");
  assert.match(entry.path, /^(Libraries|Verilog)\/[^/]+$/);
  assert.match(entry.sha256, /^[a-f0-9]{64}$/);
  assert(!expected.has(entry.path), `Duplicate manifest path: ${entry.path}`);
  expected.set(entry.path, entry.sha256);
}
for (const entry of libraries) {
  assert.equal(typeof entry.content, "string");
  assert(expected.has(entry.path), `Unexpected library: ${entry.path}`);
  const bytes = Buffer.from(entry.content, "base64");
  assert.equal(bytes.toString("base64"), entry.content, entry.path);
  assert.equal(entry.sha256, expected.get(entry.path), entry.path);
  assert.equal(sha256(bytes), expected.get(entry.path), entry.path);
  expected.delete(entry.path);
}
assert.equal(expected.size, 0);

const licenses = await licensePaths(join(source, "LICENSES"));
assert(licenses.length > 0, "Expected complete LICENSES tree");
const payloads = new Map([
  ["bsc.wasm", compiler],
  ["libraries.json", libraryBytes],
  ["COPYING", await readFile(join(source, "COPYING"))],
]);
for (const path of licenses) {
  payloads.set(path, await readFile(join(source, path)));
}
const files = [];
for (const path of [...payloads.keys()].sort()) {
  const bytes = payloads.get(path);
  await mkdir(dirname(join(destination, path)), { recursive: true });
  await writeFile(join(destination, path), bytes);
  files.push({ path, bytes: bytes.length, sha256: sha256(bytes) });
}
const publicManifest = {
  assetVersion: "2026.07.1-stp-1",
  source: {
    directory: "infra/wasm/bsc/dist/assets",
    sourceCommit,
    release,
    compilerSha256,
    manifestSha256: sha256(manifestBytes),
  },
  libraryCount: libraries.length,
  licenseFileCount: licenses.length,
  files,
};
await writeFile(
  join(destination, "manifest.json"),
  `${JSON.stringify(publicManifest)}\n`,
);
await import("./build-worker.mjs");
console.log(
  `BSV_PUBLIC_ASSETS_PASS compiler=${compilerSha256} libraries=${libraries.length} licenses=${licenses.length} files=${files.length} bytes=${files.reduce((sum, file) => sum + file.bytes, 0)}`,
);
