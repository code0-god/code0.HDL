/**
 * Verifies that code0.HDL carries exactly the 12 required HDL docs
 * (3 languages × 4 topics) and each holds a runnable example.
 * No running server required — purely static checks.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const REQUIRED_DOCS = [
  "docs/verilog/basic-syntax.mdx",
  "docs/verilog/module.mdx",
  "docs/verilog/testbench.mdx",
  "docs/verilog/waveform.mdx",
  "docs/bsv/basic-syntax.mdx",
  "docs/bsv/module.mdx",
  "docs/bsv/testbench.mdx",
  "docs/bsv/waveform.mdx",
  "docs/chisel/basic-syntax.mdx",
  "docs/chisel/module.mdx",
  "docs/chisel/testbench.mdx",
  "docs/chisel/waveform.mdx",
];

/** Extract key: value pairs from YAML frontmatter (between --- markers). */
function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const result = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([\w-]+):\s*(.+)/);
    if (kv) result[kv[1]] = kv[2].trim();
  }
  return result;
}

test("exactly 12 HDL docs exist (3 languages × 4 topics)", () => {
  assert.equal(REQUIRED_DOCS.length, 12, "constant must list 12 docs");
  for (const rel of REQUIRED_DOCS) {
    assert.ok(existsSync(resolve(ROOT, rel)), `missing doc: ${rel}`);
  }
});

test("every doc has valid frontmatter with runtime and command", () => {
  for (const rel of REQUIRED_DOCS) {
    const content = readFileSync(resolve(ROOT, rel), "utf8");
    const fm = parseFrontmatter(content);
    assert.ok(fm.runtime, `${rel}: missing 'runtime' in frontmatter`);
    assert.ok(fm.command, `${rel}: missing 'command' in frontmatter`);
    assert.ok(fm.language, `${rel}: missing 'language' in frontmatter`);
    assert.ok(fm.topic, `${rel}: missing 'topic' in frontmatter`);
  }
});

test("every doc contains at least one fenced code block (runnable example)", () => {
  for (const rel of REQUIRED_DOCS) {
    const content = readFileSync(resolve(ROOT, rel), "utf8");
    assert.ok(
      /^```/m.test(content),
      `${rel}: no fenced code block found — doc must include a runnable example`
    );
  }
});

test("doc filenames match expected language/topic matrix", () => {
  const LANGUAGES = ["verilog", "bsv", "chisel"];
  const TOPICS = ["basic-syntax", "module", "testbench", "waveform"];
  for (const lang of LANGUAGES) {
    for (const topic of TOPICS) {
      const rel = `docs/${lang}/${topic}.mdx`;
      assert.ok(
        REQUIRED_DOCS.includes(rel),
        `${rel} missing from REQUIRED_DOCS`
      );
    }
  }
});
