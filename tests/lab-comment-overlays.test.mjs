/**
 * Comment overlays are keyed by the English comment text, so an edit to a
 * comment silently orphans its translation — the page keeps rendering, in
 * English, and nothing says why. These checks make that loud.
 *
 * Static only; no server or Piston needed.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LANGUAGES, LOCALES, DEFAULT_LOCALE, exampleSetsFor, readDocExamples } from "./lab-helpers.mjs";

/** Mirrors lib/comments.ts. Duplicated because the suites run under plain node. */
const COMMENT_RE = /^([ \t]*)((?:\/\/[^\n]*(?:\n[ \t]*\/\/[^\n]*)*)|\/\*[\s\S]*?\*\/)$/gm;

function textOf(comment) {
  if (comment.startsWith("//")) {
    return comment
      .split("\n")
      .map((line) => line.trim().replace(/^\/\/\s?/, ""))
      .join(" ")
      .trim();
  }
  return comment
    .slice(2, -2)
    .split("\n")
    .map((line) => line.replace(/^\s*\*?\s?/, "").trim())
    .join(" ")
    .trim();
}

function commentKeys(source) {
  return [...source.matchAll(COMMENT_RE)].map((m) => textOf(m[2]));
}

/** Keys only, so the quoting rules of one YAML level are all this has to know. */
function overlayKeys(path) {
  const raw = readFileSync(path, "utf-8");
  return [...raw.matchAll(/^"((?:[^"\\]|\\.)*)":/gm)].map((m) => m[1]);
}

/**
 * One overlay covers a whole example set, so the keys are checked against every
 * example in it. A comment repeated across two examples is translated once, and
 * that is the intended behaviour rather than an omission.
 */
function chapterSource(language, topic) {
  return readDocExamples(language, topic)
    .flatMap((example) => example.files.map((f) => f.content))
    .join("\n");
}

const translated = LOCALES.filter((l) => l !== DEFAULT_LOCALE);

const sets = LANGUAGES.flatMap((language) => exampleSetsFor(language).map((topic) => ({ language, topic })));

for (const { language, topic } of sets) {
  for (const locale of translated) {
    const path = join("examples", language, topic, `comments.${locale}.yaml`);
    if (!existsSync(path)) continue;

    test(`${language}/${topic} ${locale} overlay is valid YAML`, async () => {
      // The loader now falls back to English on a parse error rather than
      // taking the page down, so a broken file is silent at runtime. It has to
      // be loud here. A value beginning with an apostrophe — '0 and '1 — is
      // how this was found.
      const { parse } = await import("yaml");
      assert.doesNotThrow(() => parse(readFileSync(path, "utf-8")), `${path} is not valid YAML`);
    });

    test(`${language}/${topic} ${locale} overlay keys all match a comment`, () => {
      const present = new Set(commentKeys(chapterSource(language, topic)));

      for (const key of overlayKeys(path)) {
        assert.ok(
          present.has(key),
          `${path}: no comment matches\n  ${key}\n` +
            `The comment was probably edited. Update the key or the translation stops applying.`
        );
      }
    });

    test(`${language}/${topic} ${locale} overlay covers every comment`, () => {
      const mapped = new Set(overlayKeys(path));

      for (const key of commentKeys(chapterSource(language, topic))) {
        assert.ok(mapped.has(key), `${path}: no ${locale} text for\n  ${key}`);
      }
    });
  }
}
