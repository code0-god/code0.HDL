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
import { LANGUAGES, LOCALES, DEFAULT_LOCALE, allDocs, readDocExamples } from "./lab-helpers.mjs";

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

test("every doc declares at least one runnable example", () => {
  for (const { language, topic } of docs) {
    const examples = readDocExamples(language, topic);
    assert.ok(examples.length > 0, `${language}/${topic} declares no example`);
    for (const example of examples) {
      const where = `${language}/${topic}#${example.id}`;
      assert.ok(example.runtime, `${where} declares no runtime`);
      assert.ok(example.command, `${where} declares no command`);
      assert.ok(example.files.length > 0, `${where} declares no files`);
      for (const file of example.files) {
        assert.ok(file.content.trim().length > 0, `${where}:${file.name} is empty`);
      }
    }
  }
});

test("example ids are unique within a chapter", () => {
  for (const { language, topic } of docs) {
    const ids = readDocExamples(language, topic).map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length, `${language}/${topic} repeats an example id`);
  }
});

// A chapter with several examples cannot leave the block ambiguous, and one
// with a single example does not need the noise.
test("Example blocks name an id exactly when the chapter has several", () => {
  for (const { language, topic } of docs) {
    const several = readDocExamples(language, topic).length > 1;
    for (const locale of LOCALES) {
      const path = join("docs", language, topic, `${locale}.mdx`);
      if (!existsSync(path)) continue;
      const prose = readFileSync(path, "utf-8");
      for (const block of prose.match(/<Example[^>]*\/>/g) ?? []) {
        assert.equal(
          /\bid="/.test(block),
          several,
          `${path}: ${block} ${several ? "must name an id" : "names an id it does not need"}`
        );
      }
    }
  }
});

test("prose renders every file the examples declare", () => {
  for (const { language, topic } of docs) {
    const examples = readDocExamples(language, topic);
    for (const locale of LOCALES) {
      const path = join("docs", language, topic, `${locale}.mdx`);
      if (!existsSync(path)) continue;
      const prose = readFileSync(path, "utf-8");
      for (const example of examples) {
        for (const file of example.files) {
          assert.match(
            prose,
            new RegExp(`<Example[^>]*file="${file.name.replace(/[.]/g, "\\.")}"`),
            `${path} never shows ${example.id}:${file.name}`
          );
        }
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
