import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";

const read = (path) => JSON.parse(readFileSync(new URL("../" + path, import.meta.url), "utf8"));
const upstream = read("lib/chisel-runtime/upstream.json");
const manifest = read("lib/chisel-runtime/manifest.json");
const licenses = read("lib/chisel-runtime/licenses.json");
const embedded = read("lib/chisel-runtime/embedded.json");

test("runtime inventory preserves the exact 81 upstream JARs plus learner-free bootstrap", () => {
  assert.equal(upstream.jars.length, 81);
  assert.deepEqual(manifest.assets.filter((x) => x.name !== "bootstrap.jar").map((x) => x.name), upstream.jars.map((x) => x.name));
  assert.equal(manifest.assets.length, 82);
  assert.equal(createHash("sha256").update(JSON.stringify(manifest.assets)).digest("hex"), manifest.setHash);
  for (const jar of upstream.jars) {
    assert.match(jar.sha256, /^[0-9a-f]{64}$/);
    const served = manifest.assets.find((x) => x.name === jar.name);
    if (jar.name === "scala-library-2.13.16.jar") assert.notEqual(served.sha256, jar.sha256);
    else assert.equal(served.sha256, jar.sha256);
  }
});

test("every shipped JAR has resolved license provenance and accessible local notices", () => {
  assert.deepEqual(licenses.map((x) => x.name), upstream.jars.map((x) => x.name));
  for (const entry of licenses) {
    assert.ok(entry.licenses.length);
    assert.ok(entry.chain.length);
    assert.ok(entry.chain.every((url) => url.startsWith("https://repo.maven.apache.org/maven2/")));
    for (const doc of [...entry.documents, ...(embedded.find((x) => x.name === entry.name)?.documents ?? [])]) {
      assert.equal(existsSync(new URL("../public" + doc.href, import.meta.url)), true, doc.href);
      if (doc.text) assert.equal(readFileSync(new URL("../public" + doc.href, import.meta.url), "utf8"), doc.text);
    }
  }
});
