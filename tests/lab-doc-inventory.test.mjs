/**
 * Shape checks on the textbook and the example tree. No server or Piston needed
 * — that an example runs is lab-doc-examples' job; this is about the tree being
 * well formed.
 *
 * Chapters are discovered rather than listed: course.yaml is the one reading
 * order, and a hard-coded roster would stop covering the textbook it exists to
 * guard the moment a chapter lands.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  LANGUAGES,
  LOCALES,
  DEFAULT_LOCALE,
  allChapters,
  chaptersFor,
  coursesFor,
  exampleSetsFor,
  readDocExamples,
} from "./lab-helpers.mjs";

const chapters = allChapters();

function chapterProse(course, id, locale) {
  const path = join("learn", course, id, `${locale}.mdx`);
  return existsSync(path) ? { path, source: readFileSync(path, "utf-8") } : null;
}

function readExampleExpectSchema() {
  const source = readFileSync(join("lib", "docs.ts"), "utf-8");
  const declaration = source.match(
    /export const ExampleExpectSchema = (z\.object\(\{[\s\S]*?\n\}\));/
  );
  assert.ok(declaration, "lib/docs.ts does not export ExampleExpectSchema");
  return Function("z", `"use strict"; return (${declaration[1]});`)(z);
}

test("example expectation schema preserves stdout patterns", () => {
  assert.deepEqual(readExampleExpectSchema().parse({ stdout: "MARKER" }), {
    stdout: "MARKER",
  });
});

test("doc runner checks expected output on its declared stream", () => {
  const runner = readFileSync(join("tests", "lab-doc-examples.test.mjs"), "utf-8");

  assert.match(
    runner,
    /assert\.match\(stdout, new RegExp\(example\.expect\.stdout\), detail\)/
  );
  assert.match(
    runner,
    /assert\.match\(stderr, new RegExp\(example\.expect\.stderr\), detail\)/
  );
  assert.doesNotMatch(
    runner,
    /assert\.match\(output, new RegExp\(example\.expect\.(?:stdout|stderr\)\), detail\))/
  );
});

test("every course carries chapters, and every HDL has a course", () => {
  assert.deepEqual(coursesFor().slice().sort(), ["bsv", "chisel", "fundamentals", "verilog"]);
  for (const course of coursesFor()) {
    assert.ok(chaptersFor(course).length > 0, `${course} has no chapter`);
  }
  for (const language of LANGUAGES) {
    assert.ok(chaptersFor(language).length > 0, `${language} has no course chapters`);
  }
});

test("every chapter has prose in the default locale, and in every translation", () => {
  for (const { course, id } of chapters) {
    const base = chapterProse(course, id, DEFAULT_LOCALE);
    assert.ok(base, `missing learn/${course}/${id}/${DEFAULT_LOCALE}.mdx`);
    assert.ok(base.source.trim().length > 0, `${base.path} is empty`);
    assert.doesNotMatch(base.source, /^---\n/, `${base.path} carries frontmatter; chapter.yaml holds the metadata`);
    for (const locale of LOCALES) {
      const prose = chapterProse(course, id, locale);
      assert.ok(prose, `missing learn/${course}/${id}/${locale}.mdx`);
      assert.match(prose.source, /^## \d+\. .+\{#[a-z0-9-]+\}\s*$/m, `${prose.path} has no numbered section with an id`);
    }
  }
});

test("every chapter names a title and a summary in both locales", () => {
  for (const { course, id, meta } of chapters) {
    for (const locale of LOCALES) {
      assert.ok(meta.title?.[locale]?.trim(), `learn/${course}/${id}/chapter.yaml has no ${locale} title`);
      assert.ok(meta.summary?.[locale]?.trim(), `learn/${course}/${id}/chapter.yaml has no ${locale} summary`);
    }
  }
});

test("every example set declares runnable examples", () => {
  for (const language of LANGUAGES) {
    const sets = exampleSetsFor(language);
    assert.ok(sets.length > 0, `${language} ships no example set`);
    for (const set of sets) {
      const examples = readDocExamples(language, set);
      assert.ok(examples.length > 0, `${language}/${set} declares no example`);
      for (const example of examples) {
        const where = `${language}/${set}#${example.id}`;
        assert.ok(example.runtime, `${where} declares no runtime`);
        assert.ok(example.command, `${where} declares no command`);
        assert.ok(example.files.length > 0, `${where} declares no files`);
        for (const file of example.files) {
          assert.ok(file.content.trim().length > 0, `${where}:${file.name} is empty`);
        }
      }
    }
  }
});

test("example ids are unique within a set", () => {
  for (const language of LANGUAGES) {
    for (const set of exampleSetsFor(language)) {
      const ids = readDocExamples(language, set).map((e) => e.id);
      assert.equal(new Set(ids).size, ids.length, `${language}/${set} repeats an example id`);
    }
  }
});

// A chapter with several examples cannot leave the block ambiguous. A chapter
// with one example may still name it: a merged chapter keeps the id its source
// used, and the id stays correct when a later chapter gains a second example.
test("Example blocks name an id whenever the chapter shows several", () => {
  for (const { course, id, meta } of chapters) {
    const keys = meta.examples ?? [];
    const ids = new Set(keys.map((key) => key.split("#")[1]));
    for (const locale of LOCALES) {
      const prose = chapterProse(course, id, locale);
      if (!prose) continue;
      for (const block of prose.source.match(/<Example[^>]*\/>/g) ?? []) {
        const named = /\bid="([^"]+)"/.exec(block)?.[1];
        if (keys.length > 1) assert.ok(named, `${prose.path}: ${block} must name an id`);
        if (named) assert.ok(ids.has(named), `${prose.path}: ${block} names no example of the chapter`);
      }
    }
  }
});

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Two examples in one chapter may hold a file of the same name — that is the
// point of giving each its own directory. Matching on the filename alone would
// let one chapter's `<Example file="Top.bsv" />` satisfy the check for another
// example's Top.bsv, so both attributes have to be on the same tag.
test("the home chapter renders every file its examples declare", () => {
  const homed = new Set();
  for (const { course, id, meta } of chapters) {
    const keys = meta.examples ?? [];
    const several = keys.length > 1;
    for (const key of keys) {
      if (homed.has(key)) continue; // a later chapter may revisit an example; the home chapter shows it
      homed.add(key);
      const [set, exampleId] = key.split("#");
      const [language, name] = set.split("/");
      const example = readDocExamples(language, name).find((candidate) => candidate.id === exampleId);
      assert.ok(example, `learn/${course}/${id}: example ${key} does not exist`);
      const prose = chapterProse(course, id, DEFAULT_LOCALE);
      assert.ok(prose, `learn/${course}/${id} has no ${DEFAULT_LOCALE} prose`);
      for (const file of example.files) {
        const tag = several
          ? new RegExp(
              `<Example(?=[^>]*\\bid="${escapeRe(example.id)}")` +
                `(?=[^>]*\\bfile="${escapeRe(file.name)}")[^>]*/>`
            )
          : new RegExp(`<Example(?=[^>]*\\bfile="${escapeRe(file.name)}")[^>]*/>`);
        assert.match(prose.source, tag, `${prose.path} never shows ${example.id}:${file.name}`);
      }
    }
  }
});

// CommonMark will not close a `**` run that sits between punctuation and a
// letter, so `**용어(term)**이다` renders the asterisks literally. Korean hits
// this constantly, because a 조사 follows the closer with no space.
test("emphasis closes where the renderer will honour it", () => {
  for (const { course, id } of chapters) {
    for (const locale of LOCALES) {
      const prose = chapterProse(course, id, locale);
      if (!prose) continue;
      assert.doesNotMatch(
        prose.source,
        /[)\]}"'][*_]{1,2}[^\s*_.,;:!?)\]}]/,
        `${prose.path}: emphasis closed after punctuation renders literally. ` +
          `Move the closer before the bracket: **용어**(term)이다.`
      );
    }
  }
});

test("examples are shared, not copied per locale", () => {
  for (const { course, id } of chapters) {
    for (const locale of LOCALES) {
      const prose = chapterProse(course, id, locale);
      if (!prose) continue;
      // A fenced block naming a file would be a second copy of code that lives
      // in examples/, free to drift away from the one CI actually runs.
      assert.doesNotMatch(
        prose.source,
        /^```[a-zA-Z0-9+#-]*[ \t]+[^\s`]+[ \t]*$/m,
        `${prose.path} carries its own copy of an example file`
      );
    }
  }
});
