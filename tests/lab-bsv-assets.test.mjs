import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "..");
const directory = join(root, "public/wasm/bsc/2026.07.1-stp-1");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const manifest = JSON.parse(readFileSync(join(directory, "manifest.json"), "utf8"));

test("public BSC payloads, libraries and licenses match their fixed manifest", () => {
  assert.equal(manifest.assetVersion, "2026.07.1-stp-1");
  assert.equal(manifest.source.compilerSha256,
    "8264753692095395005feb4e6fd2563f1cedaef7016bd78f718508ffe913b33b");
  const actual = readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(directory.length + 1));
  assert.deepEqual(actual.sort(), [...manifest.files.map(({ path }) => path), "manifest.json"].sort());
  for (const file of manifest.files) {
    const bytes = readFileSync(join(directory, file.path));
    assert.equal(bytes.length, file.bytes, file.path);
    assert.equal(sha256(bytes), file.sha256, file.path);
  }
  const libraries = JSON.parse(readFileSync(join(directory, "libraries.json"), "utf8"));
  assert.equal(libraries.length, 234);
  for (const library of libraries) {
    assert.equal(sha256(Buffer.from(library.content, "base64")), library.sha256, library.path);
  }
  assert.equal(manifest.files.filter(({ path }) => path.startsWith("LICENSES/")).length, 56);
  assert(manifest.files.some(({ path }) => path === "COPYING"));
});

test("the shipped BSV Worker is rebuilt when its runtime sources change", () => {
  assert.equal(manifest.workerSources.length, 6);
  for (const source of manifest.workerSources) {
    const bytes = readFileSync(join(root, source.path));
    assert.equal(bytes.length, source.bytes, source.path);
    assert.equal(sha256(bytes), source.sha256, source.path);
  }
  assert(manifest.files.some(({ path }) => path === "worker.js"));
});
