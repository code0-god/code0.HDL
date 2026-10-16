import assert from "node:assert/strict";
import { test } from "node:test";
import { practiceCopy } from "../components/practice/copy.ts";
import { LANGUAGES, LOCALES } from "../lib/i18n.ts";

const PRACTICE_COPY = Object.fromEntries(LOCALES.map((locale) => [locale, practiceCopy(locale, "bsv")]));

const CONTINUITY_KEYS = ["continuePractice", "inProgress", "chapterJump"];

test("Practice continuity copy exposes the typed locale schema without pinning prose", () => {
  // Given every machine-supported locale
  // When continuity fields are read through the exported copy schema
  // Then each field exists as nonempty localized data without fixing its wording
  assert.deepEqual(Object.keys(PRACTICE_COPY).sort(), [...LOCALES].sort());
  for (const locale of LOCALES) {
    for (const key of CONTINUITY_KEYS) {
      assert.equal(typeof PRACTICE_COPY[locale][key], "string");
      assert.notEqual(PRACTICE_COPY[locale][key].trim(), "");
    }
  }
});

test("Practice continuity labels are locale-specific values", () => {
  for (const key of CONTINUITY_KEYS) assert.notEqual(PRACTICE_COPY.en[key], PRACTICE_COPY.ko[key]);
});

test("Practice copy names the requested HDL instead of a fixed one", () => {
  for (const locale of LOCALES) {
    const titles = LANGUAGES.map((language) => practiceCopy(locale, language).indexTitle);
    assert.equal(new Set(titles).size, LANGUAGES.length);
    for (const language of LANGUAGES) {
      const copy = practiceCopy(locale, language);
      assert.doesNotMatch(copy.railLabel + copy.workspace.editorLabel + copy.workspace.outputEmpty, /\{(?:language|file)\}/);
    }
  }
});
