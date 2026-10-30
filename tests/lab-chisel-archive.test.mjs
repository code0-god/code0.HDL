import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

test("generated JAR bytes are independent of the build host timezone", (t) => {
  const work = mkdtempSync(join(tmpdir(), "code0-archive-timezone-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const java = (name) => process.env.JAVA_HOME ? join(process.env.JAVA_HOME, "bin", name) : name;
  const input = join(work, "input");
  mkdirSync(input);
  writeFileSync(join(input, "example.txt"), "deterministic archive fixture\n");
  execFileSync(java("javac"), ["-d", work, resolve("scripts/chisel-runtime/Archive.java")], { timeout: 20_000 });
  const outputs = ["UTC", "Asia/Seoul", "America/Los_Angeles"].map((timezone, index) => {
    const target = join(work, `${index}.jar`);
    execFileSync(java("java"), ["-cp", work, "Archive", input, target], {
      env: { ...process.env, TZ: timezone }, timeout: 20_000,
    });
    return readFileSync(target);
  });
  for (const output of outputs.slice(1)) assert.deepEqual(output, outputs[0]);
});
