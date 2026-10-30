import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";

test("production container runs Node 22 as uid 1000 with PORT and baked Chisel assets", () => {
  const docker = readFileSync("Dockerfile", "utf8");
  const production = docker.split(/FROM node:22-bookworm-slim AS production\n/)[1];
  assert.ok(production);
  assert.match(production, /^USER 1000:1000$/m);
  assert.match(production, /^ENV PORT=3000$/m);
  assert.match(production, /^ENV CHISEL_RUNTIME_DIR=\/opt\/chisel-runtime$/m);
  assert.match(production, /COPY --from=build[^\n]+\/opt\/chisel-runtime \/opt\/chisel-runtime/);
  const cmd = JSON.parse(production.match(/^CMD (.+)$/m)[1]);
  assert.deepEqual(cmd, ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0"]);
  assert.doesNotMatch(production, /apt-get|openjdk|PISTON_|--privileged/);
  // Directories read from process.cwd() at request time must ship in the image.
  for (const path of ["learn", "examples", "practice", "content", "vendor", "lib/chisel-runtime", "public", ".next"])
    assert.match(production, new RegExp(`COPY --from=build[^\\n]+ /app/${path.replace(".", "\\.")} \\./${path.replace(".", "\\.")}\\n`), path);
  assert.match(docker, /openjdk-17-jdk-headless/);
  assert.ok(docker.indexOf("RUN npm run prepare:chisel") > 0);
  assert.ok(docker.indexOf("RUN npm run prepare:chisel") < docker.indexOf("RUN npm run build"));
});

test("Docker context excludes local executors, reports, credentials and build caches", () => {
  const excluded = new Set(readFileSync(".dockerignore", "utf8").trim().split("\n"));
  for (const path of [".git", ".next*", "node_modules", ".cache", "infra/piston", "reports", ".env*"])
    assert.ok(excluded.has(path), path);
});

test("self-hosted deployment is removed and optional checks cannot deploy", () => {
  assert.equal(existsSync(".github/workflows/deploy.yml"), false);
  assert.equal(existsSync("infra/deploy/deploy.sh"), false);
  assert.equal(existsSync("app/api/lab/execute/route.ts"), false);
  const workflow = parse(readFileSync(".github/workflows/lab-ci.yml", "utf8"));
  assert.deepEqual(Object.keys(workflow.on), ["workflow_dispatch"]);
  assert.equal(workflow.jobs.checks["runs-on"], "ubuntu-latest");
  assert.ok(workflow.jobs.checks.steps.some((step) => step.run === "npm run check"));
});
