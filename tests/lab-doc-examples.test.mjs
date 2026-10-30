/**
 * Chisel examples execute serially through the real site's CheerpJ iframe.
 * The Verilog/BSV corpus remains covered by rendered-verilog-wasm.test.mjs.
 * Requires a running site and Chrome, never a server executor.
 */
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { allExamples, BASE } from "./lab-helpers.mjs";
import { smokeBrowser } from "../scripts/smoke-browser.mjs";

const cases = allExamples().filter(({ language }) => language === "chisel")
  .map(({ language, topic, example }) => ({ language, topic, id: example.id, example }));
let results;
before(async () => {
  results = await smokeBrowser(BASE, cases, 1_320_000);
}, { timeout: 7_200_000 });

test("textbook chapters select their logical browser HDL", () => {
  const route = readFileSync(new URL("../components/learn/ChapterMdx.tsx", import.meta.url), "utf8");
  assert.match(route, /runtime:\s*language\b/);
  assert.doesNotMatch(route, /runtime:\s*example\.runtime\b/);
});

for (const [index, { language, topic, example }] of cases.entries()) {
  test(`${language}/${topic}#${example.id} executes in its browser runtime`, () => {
    const record = results[index];
    const stdout = record.output.stdout;
    const stderr = `${record.output.compileStderr}\n${record.output.stderr}`;
    const detail = `${record.failure ?? ""}\n${stdout}\n${stderr}`;
    assert.equal(record.ok, true, detail);
    if (example.expect?.stdout) assert.match(stdout, new RegExp(example.expect.stdout), detail);
    if (example.expect?.stderr) assert.match(stderr, new RegExp(example.expect.stderr), detail);
    if (example.waveform) {
      assert.ok(record.output.vcd, "missing waveform");
      const vcd = Buffer.from(record.output.vcd, "base64").toString("utf8");
      assert.match(vcd, /\$var\s/);
      assert.match(vcd, /^#\d+/m);
    }
  });
}
