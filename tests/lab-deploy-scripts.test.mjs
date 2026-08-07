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

test("the tunnel unit runs cloudflared with a token file", () => {
  const unit = readFileSync(
    join(ROOT, "infra/deploy/code0-hdl-tunnel.service.in"),
    "utf8"
  );
  assert.match(unit, /ExecStart=@CLOUDFLARED@ tunnel --no-autoupdate run/);
  assert.match(unit, /--token-file \/etc\/code0-hdl-cloudflare\.token/);
  assert.doesNotMatch(unit, /@NGROK@|\/etc\/ngrok\.yml/);
});

test("the unit installer renders cloudflared without embedding its token", () => {
  const installer = readFileSync(join(ROOT, "infra/deploy/install-units.sh"), "utf8");
  assert.match(installer, /CLOUDFLARED=.*find_tool cloudflared CLOUDFLARED/);
  assert.match(installer, /s\|@CLOUDFLARED@\|\$CLOUDFLARED\|g/);
  assert.doesNotMatch(installer, /TUNNEL_TOKEN/);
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
