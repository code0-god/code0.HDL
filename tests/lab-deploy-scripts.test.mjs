import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("deploy installs development dependencies in a production environment", () => {
  const deploy = readFileSync(join(ROOT, "infra/deploy/deploy.sh"), "utf8");
  assert.match(deploy, /npm ci --include=dev/);
});

test("progress_run reports a failed command instead of waiting forever", () => {
  const log = join(tmpdir(), `code0-hdl-progress-${process.pid}.log`);
  const result = spawnSync(
    "/bin/bash",
    ["-c", `. '${join(ROOT, "infra/piston/progress.sh")}'; progress_run test '${log}' /bin/false`],
    { encoding: "utf8", timeout: 3_000 }
  );
  rmSync(log, { force: true });
  rmSync(`${log}.exit`, { force: true });

  assert.equal(result.error, undefined, "progress_run did not return after the command failed");
  assert.equal(result.status, 1);
});
