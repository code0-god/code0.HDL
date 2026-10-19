import assert from "node:assert/strict";
import { test } from "node:test";

const { buildSearchIndex, searchAliases, searchTextbook } = await import("../lib/search.ts");
const { chaptersFor, readChapter, sectionsOf } = await import("../lib/learn.ts");

const aliases = searchAliases();

test("a syntax word finds the section that teaches it, under its chapter", () => {
  const hits = searchTextbook(buildSearchIndex("en"), "nonblocking", 40, aliases);
  assert.equal(hits[0].entry.course, "verilog");
  assert.equal(hits[0].entry.chapter, "registers-and-nonblocking");
  const sections = hits.filter((hit) => hit.entry.chapter === "registers-and-nonblocking" && hit.entry.section);
  assert.equal(sections[0].entry.section, "nonblocking-assignment", "the section whose heading names the term ranks first in its chapter");
});

test("an alias finds what the textbook spells differently, in either locale", () => {
  const english = buildSearchIndex("en");
  assert.equal(searchTextbook(english, "non-blocking").length, 0, "the textbook never spells it with a hyphen");
  assert.ok(searchTextbook(english, "non-blocking", 40, aliases).some((hit) => hit.entry.section === "nonblocking-assignment"));
  assert.ok(searchTextbook(buildSearchIndex("ko"), "논블로킹", 40, aliases).some((hit) => hit.entry.section === "nonblocking-assignment"));
});

test("every result leads to a chapter and section of the textbook, marked as a search visit", () => {
  for (const locale of ["en", "ko"]) {
    for (const query of ["mkReg", "when", "reset", "fsm", "testbench"]) {
      for (const { entry } of searchTextbook(buildSearchIndex(locale), query, 40, aliases)) {
        const chapter = chaptersFor(entry.course).find((candidate) => candidate.id === entry.chapter);
        assert.ok(chapter, `${query}: ${entry.course}/${entry.chapter} is not a chapter`);
        const expected = `/learn/${locale}/${entry.course}/${entry.chapter}?from=search${entry.section ? `#${entry.section}` : ""}`;
        assert.equal(entry.href, expected);
        if (entry.section) {
          const ids = sectionsOf(readChapter(entry.course, entry.chapter, locale).source).map((section) => section.id);
          assert.ok(ids.includes(entry.section), `${query}: ${entry.href} names no section`);
        }
      }
    }
  }
});

test("alias keys are single lower-case words, as queries are split", () => {
  for (const [key, alternatives] of Object.entries(aliases)) {
    assert.match(key, /^\S+$/, `alias key "${key}" has a space`);
    assert.equal(key, key.toLowerCase());
    assert.ok(alternatives.length > 0, `${key} lists no alternative`);
  }
});
