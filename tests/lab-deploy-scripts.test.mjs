import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";

test("self-hosted deployment is removed and optional checks cannot deploy", () => {
  assert.equal(existsSync(".github/workflows/deploy.yml"), false);
  assert.equal(existsSync("infra/deploy/deploy.sh"), false);
  const workflow = parse(readFileSync(".github/workflows/lab-ci.yml", "utf8"));
  assert.deepEqual(Object.keys(workflow.on), ["workflow_dispatch"]);
  assert.equal(workflow.jobs.checks["runs-on"], "ubuntu-latest");
  assert.ok(workflow.jobs.checks.steps.some((step) => step.run === "npm run check"));
});
