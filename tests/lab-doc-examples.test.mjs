/**
 * Every doc ships a runnable example, and this is what keeps that true: each of
 * the twelve is executed against a live Piston, not parsed. A toolchain version
 * moving under a doc fails here rather than in front of a reader.
 *
 * Requires the app and Piston to be up (./bootstrap.sh).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allDocs,
  readDocExample,
  runDocExample,
  combinedOutput,
  extractWaveform,
} from "./lab-helpers.mjs";

for (const { language, topic } of allDocs()) {
  {
    test(`${language}/${topic} example executes`, { timeout: 300_000 }, async () => {
      const example = readDocExample(language, topic);

      assert.ok(example.command, "doc frontmatter must carry a command");
      assert.ok(example.files.length > 0, "doc must contain at least one named code block");

      const { status, body } = await runDocExample(example);
      assert.equal(status, 200, `execute API returned ${status}: ${body.message ?? body.error}`);

      const output = combinedOutput(body.run);
      assert.equal(
        body.run?.code,
        0,
        `exited ${body.run?.code}${body.run?.signal ? ` (${body.run.signal})` : ""}\n` +
          `${body.compile?.stderr ?? ""}\n${output}`
      );
    });
  }
}

// Which docs produce a waveform is declared in example.yaml, not guessed from
// a topic name — the BSV chapters follow the reference guide's sections and are
// not named after what they demonstrate.
for (const { language, topic } of allDocs().filter((d) => readDocExample(d.language, d.topic).waveform)) {
  test(`${language}/${topic} emits a parseable VCD`, { timeout: 300_000 }, async () => {
    const { body } = await runDocExample(readDocExample(language, topic));
    const vcd = extractWaveform(body.run?.stdout);

    assert.ok(vcd, "no ---BEGIN VCD--- block on stdout");
    const text = vcd.toString("utf-8");
    assert.match(text, /\$var\s/, "VCD declares no signals");
    assert.match(text, /^#\d+/m, "VCD has no value-change section");
  });
}
