import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import manifest from "../lib/chisel-runtime/manifest.json" with { type: "json" };

test("Pages contains exactly the reviewed runtime bytes under their set hash", () => {
  const root = "out/chisel-runtime";
  assert.deepEqual(readdirSync(root), [manifest.setHash]);
  const dir = `${root}/${manifest.setHash}`;
  assert.deepEqual(readdirSync(dir).sort(), manifest.assets.map(asset => asset.name).sort());
  for (const asset of manifest.assets) {
    const bytes = readFileSync(`${dir}/${asset.name}`);
    assert.equal(bytes.length, asset.size, asset.name);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256, asset.name);
  }
});
