import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import {
  PRACTICE_RAIL_SCROLL_KEY,
  PRACTICE_SPLIT_PERCENT_KEY,
  readPracticeRailScrollTop,
  readPracticeSplitPercent,
  savePracticeRailScrollTop,
  savePracticeSplitPercent,
} from "../lib/practice-storage.ts";
import { localeFromPath, replacePathLocale } from "../lib/locale-path.ts";
import {
  installPracticeWindow,
  MemoryStorage,
  removePracticeWindow,
} from "./helpers/practice-storage-fixture.mjs";

afterEach(removePracticeWindow);

test("rail scroll persists valid tab state and rejects invalid positions", () => {
  // Given
  const storage = new MemoryStorage();
  installPracticeWindow(storage);

  // When
  const saved = savePracticeRailScrollTop(704);

  // Then
  assert.equal(saved, true);
  assert.equal(readPracticeRailScrollTop(), 704);
  assert.equal(storage.values.has(PRACTICE_RAIL_SCROLL_KEY), true);
  storage.setItem(PRACTICE_RAIL_SCROLL_KEY, "-1");
  assert.equal(readPracticeRailScrollTop(), 0);
  storage.setItem(PRACTICE_RAIL_SCROLL_KEY, "not-a-number");
  assert.equal(readPracticeRailScrollTop(), 0);
});

test("split percent persists bounded tab state across routes", () => {
  // Given
  const storage = new MemoryStorage();
  installPracticeWindow(storage);

  // When
  const initial = readPracticeSplitPercent();
  const saved = savePracticeSplitPercent(55);

  // Then
  assert.deepEqual([initial, saved, readPracticeSplitPercent()], [40, true, 55]);
  assert.equal(storage.values.get(PRACTICE_SPLIT_PERCENT_KEY), "55");
  storage.setItem(PRACTICE_SPLIT_PERCENT_KEY, "61");
  assert.equal(readPracticeSplitPercent(), 40);
  storage.setItem(PRACTICE_SPLIT_PERCENT_KEY, "not-a-number");
  assert.equal(readPracticeSplitPercent(), 40);
});

test("locale helpers preserve textbook and Practice route tails", () => {
  // Given
  const cases = [
    ["/learn/en/bsv/types-widths-and-conversion", "ko", "/learn/ko/bsv/types-widths-and-conversion"],
    ["/practice/en/bsv", "ko", "/practice/ko/bsv"],
    ["/practice/ko/bsv/types/bit-width", "en", "/practice/en/bsv/types/bit-width"],
    ["/en/about", "ko", "/ko/about"],
    ["/ko/privacy", "en", "/en/privacy"],
    ["/", "ko", "/"],
    ["/api/status", "ko", "/api/status"],
  ];

  // When / Then
  for (const [path, locale, expected] of cases) assert.equal(replacePathLocale(path, locale), expected);
  assert.equal(localeFromPath("/practice/ko/bsv/types/bit-width"), "ko");
  assert.equal(localeFromPath("/learn/en/bsv/types-widths-and-conversion"), "en");
  assert.equal(localeFromPath("/en/about"), "en");
  assert.equal(localeFromPath("/ko/privacy"), "ko");
  assert.equal(localeFromPath("/"), null);
  assert.equal(localeFromPath("/api/status"), null);
});
