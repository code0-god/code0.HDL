import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { LANGUAGES, LOCALES } from "../lib/i18n.ts";

const docsRoot = resolve(import.meta.dirname, "../docs");

function topicDirectories(language) {
  return readdirSync(resolve(docsRoot, language), { withFileTypes: true })
    .filter((entry) => entry.isDirectory());
}

test("header language inventory matches the routable docs inventory", () => {
  const directories = readdirSync(docsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  assert.equal(LANGUAGES[0], "bsv");
  assert.deepEqual([...LANGUAGES].sort(), directories.sort());
});

test("every header topic has fallback content", () => {
  for (const language of LANGUAGES) {
    for (const topic of topicDirectories(language)) {
      assert.equal(existsSync(resolve(docsRoot, language, topic.name, `${LOCALES[0]}.mdx`)), true);
    }
  }
});

for (const language of ["bsv", "chisel"]) {
  test(`ordered ${language} curriculum frontmatter is numeric and unique`, () => {
    const orders = topicDirectories(language).map((topic) => {
      const source = readFileSync(resolve(docsRoot, language, topic.name, "en.mdx"), "utf8");
      const order = Number(source.match(/^order:\s*(\d+)$/m)?.[1]);
      assert.equal(Number.isSafeInteger(order), true);
      return order;
    });
    assert.equal(new Set(orders).size, orders.length);
  });
}

test("the header offers every HDL as an equal tab instead of a primary menu", () => {
  const header = readFileSync(resolve(import.meta.dirname, "../components/chrome/SiteHeader.tsx"), "utf8");
  assert.match(header, /LANGUAGES\.map\(\(language\)/);
  assert.doesNotMatch(header, /HdlMenu|data-hdl-pane|language === "bsv"/);
  assert.equal(existsSync(resolve(import.meta.dirname, "../components/chrome/HdlMenu.tsx")), false);
});
