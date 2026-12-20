import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, basename } from "node:path";
import { test } from "node:test";
import { listPracticeProblems } from "../lib/practice.ts";

function files(path) {
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(path, entry.name)) : [join(path, entry.name)]);
}

test("Pages publishes a root site with identity, crawler metadata and custom 404", () => {
  assert.equal(readFileSync("out/CNAME", "utf8").trim(), "hdl.code0.ai.kr");
  for (const path of [".nojekyll", "404.html", "index.html", "_next/static", "robots.txt", "sitemap.xml"])
    assert.ok(existsSync(join("out", path)), path);
  assert.equal(existsSync("out/api"), false);
  const version = JSON.parse(readFileSync("out/version.json", "utf8"));
  assert.deepEqual(Object.keys(version), ["deployed"]);
  assert.ok(version.deployed === null || typeof version.deployed === "string");
  if (process.env.DEPLOYED_SHA) assert.equal(version.deployed, process.env.DEPLOYED_SHA.trim());
});

test("only separate Submit data exposes expectations; nothing exports reference sources", () => {
  const targets = files("out");
  const allowed = new Set();
  const references = ["bsv", "verilog", "chisel"].flatMap((language) =>
    listPracticeProblems("en", language).map((problem) => {
      for (const [folder, name] of [["observation", "plan.json"], ["grader", "expected.json"]]) {
        const dest = join("out/practice-data", language, problem.id, name);
        allowed.add(dest);
        assert.deepEqual(JSON.parse(readFileSync(dest, "utf8")),
          JSON.parse(readFileSync(join("practice", language, problem.id, folder, name), "utf8")), dest);
      }
      const path = join("practice", language, problem.id, "grader",
        `Reference.${problem.starter.name.split(".").at(-1)}`);
      const text = readFileSync(path, "utf8").trim();
      return { path, text: Buffer.from(text), escaped: Buffer.from(JSON.stringify(text).slice(1, -1)) };
    }));
  assert.deepEqual(new Set(files("out/practice-data")), allowed);
  for (const path of targets) {
    assert.doesNotMatch(basename(path), /^(Reference\.|TrustedTestbench\.)/);
    assert.ok(!path.includes("/grader/"), path);
    const bytes = readFileSync(path);
    if (basename(path) === "expected.json") assert.ok(allowed.has(path), path);
    else if (/\.(html|txt|json|rsc)$/.test(path))
      assert.doesNotMatch(bytes.toString(), /CODE0_PRIVATE_EXPECTED_V1|\\?"masks\\?":\[/, path);
    // Check both literal source and JSON-escaped source as it would appear in
    // page props, RSC payloads or a public data asset.
    for (const reference of references) {
      assert.equal(bytes.includes(reference.text), false, `${path}: ${reference.path}`);
      assert.equal(bytes.includes(reference.escaped), false, `${path}: escaped ${reference.path}`);
    }
  }
});
