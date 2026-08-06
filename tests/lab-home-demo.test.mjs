/**
 * The home page paints a recording: what the three demo programs printed the
 * last time scripts/generate-home-preview.mjs ran. A recording is a second copy
 * of an execution result, and a second copy drifts — a toolchain moves, someone
 * edits the counter, and the page keeps showing yesterday's run to everyone who
 * never presses Run.
 *
 * These checks run the same three and compare.
 *
 * Requires the app and Piston to be up (./bootstrap.sh).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readDemo, runDemoLanguage } from "../scripts/generate-home-preview.mjs";

const PREVIEW = join(process.cwd(), "content", "home", "preview.json");
const demo = readDemo();

test("the home demo has a recorded preview", () => {
  assert.ok(existsSync(PREVIEW), "content/home/preview.json is missing — run the generator");
  const preview = JSON.parse(readFileSync(PREVIEW, "utf-8"));
  for (const language of demo) {
    assert.ok(preview[language.id], `${language.id} has no recorded preview`);
  }
});

test("every demo language names an editable file it actually ships", () => {
  for (const language of demo) {
    assert.ok(
      language.files.some((f) => f.name === language.editable),
      `${language.id}: editable ${language.editable} is not among its files`
    );
  }
});

for (const language of demo) {
  test(`home demo ${language.id} still prints what is recorded`, { timeout: 300_000 }, async () => {
    const preview = JSON.parse(readFileSync(PREVIEW, "utf-8"))[language.id];
    const { text, vcd } = await runDemoLanguage(language);

    assert.equal(
      text.trimEnd(),
      preview.stdout.trimEnd(),
      `${language.id} output drifted from content/home/preview.json — re-run ` +
        `node scripts/generate-home-preview.mjs`
    );
    // The bytes differ run to run (a VCD carries a timestamp), so this asks
    // only that one is still produced where one was recorded.
    assert.equal(
      vcd === null,
      preview.vcd === null,
      `${language.id}: waveform appeared or vanished since the preview was recorded`
    );
  });
}

// The three tabs exist to be compared. If they stop printing the same thing,
// switching tabs stops showing one circuit written three ways.
test("all three demo languages print the same counter", () => {
  const preview = JSON.parse(readFileSync(PREVIEW, "utf-8"));
  const counts = demo.map((language) =>
    (preview[language.id]?.stdout ?? "")
      .split("\n")
      .filter((line) => line.startsWith("count = "))
      .join("\n")
  );
  for (const seen of counts.slice(1)) {
    assert.equal(seen, counts[0], "the demo languages no longer agree on the counter");
  }
  assert.ok(counts[0].length > 0, "no counter output recorded at all");
});
