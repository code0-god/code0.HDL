/**
 * Server-backed examples execute against live Piston here. Verilog and BSV
 * execution, diagnostics and unsupported C linking are exercised through real
 * site Workers in rendered-verilog-wasm.test.mjs.
 *
 * Requires the app and Piston to be up (./bootstrap.sh).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  allExamples,
  runDocExample,
  combinedOutput,
  extractWaveform,
} from "./lab-helpers.mjs";

const serverExamples = allExamples().filter(({ language }) =>
  language !== "verilog" && language !== "bsv");

test("textbook chapters send their logical language as the lab memory profile", () => {
  const route = readFileSync(
    new URL("../components/learn/ChapterMdx.tsx", import.meta.url),
    "utf8"
  );

  assert.match(route, /runtime:\s*language\b/);
  assert.doesNotMatch(route, /runtime:\s*example\.runtime\b/);
});

for (const { language, topic, example } of serverExamples) {
  {
    test(`${language}/${topic}#${example.id} example executes`, { timeout: 300_000 }, async () => {
      assert.ok(example.command, "example.yaml must carry a command");
      assert.ok(example.files.length > 0, "an example must name at least one file");

      const { status, body } = await runDocExample(example);
      assert.equal(status, 200, `execute API returned ${status}: ${body.message ?? body.error}`);

      const stdout = body.run?.stdout ?? "";
      const stderr = body.run?.stderr ?? "";
      const output = combinedOutput(body.run);
      const detail =
        `exited ${body.run?.code}${body.run?.signal ? ` (${body.run.signal})` : ""}\n` +
        `${body.compile?.stderr ?? ""}\n${output}`;

      // An example that means to fail has to say what the failure looks like.
      // "exited non-zero" alone passes on a typo and on a toolchain that moved
      // under the example, which is the opposite of what it demonstrates.
      if (example.expect?.code === "nonzero") {
        assert.notEqual(body.run?.code, 0, `expected a failure but it succeeded\n${output}`);
        assert.ok(
          example.expect.stderr,
          "an example expecting failure must also declare expect.stderr"
        );
      } else {
        assert.equal(body.run?.code, 0, detail);
      }

      if (example.expect?.stdout) {
        assert.match(stdout, new RegExp(example.expect.stdout), detail);
      }
      if (example.expect?.stderr) {
        assert.match(stderr, new RegExp(example.expect.stderr), detail);
      }
    });
  }
}

// Which examples produce a waveform is declared in example.yaml, not guessed
// from a topic name — the BSV chapters follow the reference guide's sections
// and are not named after what they demonstrate.
for (const { language, topic, example } of serverExamples.filter((e) => e.example.waveform)) {
  test(`${language}/${topic}#${example.id} emits a parseable VCD`, { timeout: 300_000 }, async () => {
    const { body } = await runDocExample(example);
    const vcd = extractWaveform(body.run?.stdout);

    assert.ok(vcd, "no ---BEGIN VCD--- block on stdout");
    const text = vcd.toString("utf-8");
    assert.match(text, /\$var\s/, "VCD declares no signals");
    assert.match(text, /^#\d+/m, "VCD has no value-change section");
  });
}
