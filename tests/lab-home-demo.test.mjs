/**
 * The home page paints a recording: what the three demo programs printed the
 * last time scripts/generate-home-preview.mjs ran. A recording is a second copy
 * of an execution result, and a second copy drifts — a toolchain moves, someone
 * edits the counter, and the page keeps showing yesterday's run to everyone who
 * never presses Run.
 *
 * These checks run server-backed demos and compare. Browser-backed Verilog and
 * BSV output/waveform are exercised in rendered-verilog-wasm.test.mjs.
 *
 * Requires the app and Piston to be up (./bootstrap.sh).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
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

// A path that no longer matches drops the trace silently: the tab renders with
// two signals instead of three and nothing says why.
test("every named signal is in the recorded waveform", async () => {
  const source = readFileSync(join(process.cwd(), "lib", "lab", "vcd.ts"), "utf-8");
  const javascript = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const { parseVcd } = await import(
    `data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`
  );
  const preview = JSON.parse(readFileSync(PREVIEW, "utf-8"));

  for (const language of demo) {
    const recorded = preview[language.id]?.vcd;
    if (!recorded) continue;
    const present = new Set(
      parseVcd(Buffer.from(recorded, "base64").toString()).signals.map(
        (s) => `${s.scope ? `${s.scope}.` : ""}${s.name.replace(/^\\/, "")}`
      )
    );
    for (const wanted of language.signals) {
      assert.ok(present.has(wanted), `${language.id}: ${wanted} is not in its VCD`);
    }
  }
});

// The three tabs are there to be compared, so they show the same traces in the
// same order with the same widths — only the names stay language-idiomatic.
test("the demo languages show the same three traces", () => {
  const counts = demo.map((language) => language.signals.length);
  for (const n of counts) assert.equal(n, counts[0], "the tabs show different trace counts");
  assert.equal(counts[0], 3, "expected clock, reset and count");
});

for (const language of demo.filter(({ id }) => id === "chisel")) {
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
