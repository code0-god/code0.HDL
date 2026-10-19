import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { LANGUAGES, LOCALES } from "../lib/i18n.ts";
import { chaptersFor, courses } from "../lib/learn.ts";

const learnRoot = resolve(import.meta.dirname, "../learn");

test("header language inventory matches the routable course inventory", () => {
  assert.equal(LANGUAGES[0], "bsv");
  assert.deepEqual(
    [...LANGUAGES].sort(),
    courses().filter((course) => course !== "fundamentals").sort()
  );
});

test("every chapter the header can reach has content in every locale", () => {
  for (const course of courses()) {
    for (const chapter of chaptersFor(course)) {
      for (const locale of LOCALES) {
        assert.equal(
          existsSync(resolve(learnRoot, course, chapter.id, `${locale}.mdx`)),
          true,
          `${course}/${chapter.id} has no ${locale} prose`
        );
      }
    }
  }
});

for (const course of ["bsv", "chisel"]) {
  test(`the ${course} table of contents names each chapter once, in one order`, () => {
    const ids = chaptersFor(course).map((chapter) => chapter.id);
    assert.ok(ids.length > 0);
    assert.equal(new Set(ids).size, ids.length);
    // Position is the number the reader sees; it has to follow the list itself.
    assert.deepEqual(
      chaptersFor(course).map((chapter) => chapter.position),
      ids.map((_, index) => index)
    );
  });
}

test("the header offers every HDL as an equal tab instead of a primary menu", () => {
  const header = readFileSync(resolve(import.meta.dirname, "../components/chrome/SiteHeader.tsx"), "utf8");
  assert.match(header, /LANGUAGES\.map\(\(language\)/);
  assert.doesNotMatch(header, /HdlMenu|data-hdl-pane|language === "bsv"/);
  assert.equal(existsSync(resolve(import.meta.dirname, "../components/chrome/HdlMenu.tsx")), false);
});

test("the header names the three site destinations: textbook, Practice, search", () => {
  const header = readFileSync(resolve(import.meta.dirname, "../components/chrome/SiteHeader.tsx"), "utf8");
  assert.match(header, /const searchHref = `\/learn\/\$\{locale\}\/search`/);
  assert.match(header, /\{t\.learn\}/);
  assert.match(header, /\{t\.practice\}/);
  assert.match(header, /\{t\.search\}/);
});
