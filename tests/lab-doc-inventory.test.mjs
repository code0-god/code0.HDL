/**
 * Shape checks on the doc tree. No server or Piston needed — that a doc runs is
 * lab-doc-examples' job; this is about the tree being well formed.
 *
 * Topics are discovered rather than listed. BSV follows the BSV Language
 * Reference Guide and will outgrow the other two, and a hard-coded roster would
 * stop covering the docs it exists to guard the moment a chapter lands.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LANGUAGES, LOCALES, DEFAULT_LOCALE, allDocs, readDocExample } from "./lab-helpers.mjs";

const docs = allDocs();

test("every language carries at least one doc", () => {
  for (const language of LANGUAGES) {
    const own = docs.filter((d) => d.language === language);
    assert.ok(own.length > 0, `${language} has no docs`);
  }
});

test("every doc has prose in the default locale", () => {
  for (const { language, topic } of docs) {
    const path = join("docs", language, topic, `${DEFAULT_LOCALE}.mdx`);
    assert.ok(existsSync(path), `missing ${path}`);
    assert.match(readFileSync(path, "utf-8"), /^---\ntitle:/, `${path} has no title`);
  }
});

test("translations carry a title too", () => {
  for (const { language, topic } of docs) {
    for (const locale of LOCALES) {
      const path = join("docs", language, topic, `${locale}.mdx`);
      if (!existsSync(path)) continue;
      assert.match(readFileSync(path, "utf-8"), /^---\ntitle:/, `${path} has no title`);
    }
  }
});

test("every doc declares a runnable example", () => {
  for (const { language, topic } of docs) {
    const example = readDocExample(language, topic);
    assert.ok(example.runtime, `${language}/${topic} declares no runtime`);
    assert.ok(example.command, `${language}/${topic} declares no command`);
    assert.ok(example.files.length > 0, `${language}/${topic} declares no files`);
    for (const file of example.files) {
      assert.ok(file.content.trim().length > 0, `${language}/${topic}:${file.name} is empty`);
    }
  }
});

test("prose renders every file the example declares", () => {
  for (const { language, topic } of docs) {
    const example = readDocExample(language, topic);
    for (const locale of LOCALES) {
      const path = join("docs", language, topic, `${locale}.mdx`);
      if (!existsSync(path)) continue;
      const prose = readFileSync(path, "utf-8");
      for (const file of example.files) {
        assert.ok(
          prose.includes(`<Example file="${file.name}" />`),
          `${path} never shows ${file.name}`
        );
      }
    }
  }
});

test("examples are shared, not copied per locale", () => {
  for (const { language, topic } of docs) {
    for (const locale of LOCALES) {
      const path = join("docs", language, topic, `${locale}.mdx`);
      if (!existsSync(path)) continue;
      // A fenced block naming a file would be a second copy of code that lives
      // in example/, free to drift away from the one CI actually runs.
      assert.doesNotMatch(
        readFileSync(path, "utf-8"),
        /^```[a-zA-Z0-9+#-]*[ \t]+[^\s`]+[ \t]*$/m,
        `${path} carries its own copy of an example file`
      );
    }
  }
});
