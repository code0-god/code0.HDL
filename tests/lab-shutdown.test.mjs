import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("shutdown falls back to ss when lsof cannot identify the port holder", async (t) => {
  const bin = mkdtempSync(join(tmpdir(), "code0-hdl-shutdown-"));
  const holder = spawn("/bin/sleep", ["60"]);
  t.after(() => {
    holder.kill("SIGKILL");
    rmSync(bin, { recursive: true, force: true });
  });

  const commands = {
    lsof: "#!/bin/sh\nexit 1\n",
    ss: `#!/bin/sh\nprintf '%s\\n' 'LISTEN users:((\"next-server\",pid=${holder.pid},fd=18))'\n`,
    sleep: "#!/bin/sh\nexit 0\n",
    docker: "#!/bin/sh\nexit 0\n",
  };
  for (const [name, body] of Object.entries(commands)) {
    const path = join(bin, name);
    writeFileSync(path, body);
    chmodSync(path, 0o755);
  }

  const result = spawnSync("/bin/bash", [join(ROOT, "shutdown.sh")], {
    cwd: ROOT,
    env: { ...process.env, PATH: `${bin}:/usr/bin:/bin`, PORT: "43000" },
    encoding: "utf8",
  });

  assert.equal(result.status, 0, result.stderr);
  const exited = await Promise.race([
    new Promise((resolveExit) => holder.once("exit", () => resolveExit(true))),
    new Promise((resolveTimeout) => setTimeout(() => resolveTimeout(false), 100)),
  ]);
  assert.equal(exited, true, "port holder is still running");
});
