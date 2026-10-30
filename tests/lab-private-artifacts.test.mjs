import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, basename } from "node:path";
import { test } from "node:test";
import { listPracticeProblems } from "../lib/practice.ts";

function files(path) {
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(path, entry.name)) : [join(path, entry.name)]);
}

test("production browser assets and rendered HTML contain no private grader data", () => {
  const dist = process.env.NEXT_DIST_DIR ?? ".next";
  assert.ok(existsSync(join(dist, "BUILD_ID")), "Build the production app before this contract");
  const targets = [...files("public"), ...files(join(dist, "static")),
    ...files(join(dist, "server/app")).filter((path) => /\.(html|rsc|body)$/.test(path))];
  const references = ["bsv", "verilog", "chisel"].flatMap((language) =>
    listPracticeProblems("en", language).map((problem) => {
      const path = join("practice", language, problem.id, "grader",
        `Reference.${problem.starter.name.split(".").at(-1)}`);
      return { path, text: readFileSync(path, "utf8").trim() };
    }));
  for (const path of targets) {
    assert.doesNotMatch(basename(path), /^(Reference\.(bsv|v|scala)|expected\.json|TrustedTestbench\.v)$/);
    const bytes = readFileSync(path);
    assert.equal(bytes.includes(Buffer.from("CODE0_PRIVATE_EXPECTED_V1")), false, path);
    // Check both literal source and JSON-escaped source as it would appear in
    // page props, RSC payloads or a public data asset.
    for (const reference of references) {
      assert.equal(bytes.includes(Buffer.from(reference.text)), false, `${path}: ${reference.path}`);
      assert.equal(bytes.includes(Buffer.from(JSON.stringify(reference.text).slice(1, -1))), false, `${path}: escaped ${reference.path}`);
    }
  }
});
