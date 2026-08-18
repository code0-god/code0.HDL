import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import {
  PRACTICE_DRAFTS_KEY,
  PRACTICE_PROGRESS_EVENT,
  PRACTICE_PROGRESS_KEY,
  PRACTICE_RAIL_SCROLL_KEY,
  PRACTICE_SPLIT_PERCENT_KEY,
  clearPracticeDraft,
  readPracticeDraft,
  readPracticeProgress,
  readPracticeRailScrollTop,
  readPracticeSplitPercent,
  recordPracticeAttempt,
  savePracticeDraft,
  savePracticeRailScrollTop,
  savePracticeSplitPercent,
} from "../lib/practice-storage.ts";
import { localeFromPath, replacePathLocale } from "../lib/locale-path.ts";

class MemoryStorage {
  values = new Map();

  getItem(key) {
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    this.values.set(key, value);
  }

  removeItem(key) {
    this.values.delete(key);
  }
}

function installWindow(storage) {
  const events = [];
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: storage,
      sessionStorage: storage,
      dispatchEvent(event) {
        events.push(event.type);
        return true;
      },
    },
  });
  return events;
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

test("recordPracticeAttempt increments attempts without downgrading solved status", () => {
  // Given empty browser storage
  const storage = new MemoryStorage();
  const events = installWindow(storage);

  // When failed, passed, and failed grade responses are recorded
  recordPracticeAttempt("types/bit-width", false);
  recordPracticeAttempt("types/bit-width", true);
  const progress = recordPracticeAttempt("types/bit-width", false);

  // Then attempts increase, solved remains solved, and each write announces once
  assert.deepEqual(progress, {
    "types/bit-width": { status: "solved", attempts: 3 },
  });
  assert.deepEqual(events, [
    PRACTICE_PROGRESS_EVENT,
    PRACTICE_PROGRESS_EVENT,
    PRACTICE_PROGRESS_EVENT,
  ]);
  assert.equal(storage.values.has(PRACTICE_PROGRESS_KEY), true);
});

test("readPracticeProgress rejects malformed and invalid persisted records", () => {
  // Given malformed JSON, then a structurally invalid attempt count
  const storage = new MemoryStorage();
  installWindow(storage);
  storage.setItem(PRACTICE_PROGRESS_KEY, "{");

  // When progress is read
  const malformed = readPracticeProgress();
  storage.setItem(PRACTICE_PROGRESS_KEY, JSON.stringify({ problem: { status: "attempted", attempts: 0 } }));
  const invalid = readPracticeProgress();

  // Then both untrusted values fall back to empty progress
  assert.deepEqual(malformed, {});
  assert.deepEqual(invalid, {});
});

test("practice drafts use a separate key and clear without changing progress", () => {
  // Given solved progress and an edited source draft
  const storage = new MemoryStorage();
  installWindow(storage);
  recordPracticeAttempt("types/bit-width", true);

  // When draft is saved and cleared
  assert.equal(savePracticeDraft("types/bit-width", "edited source"), true);
  assert.equal(readPracticeDraft("types/bit-width"), "edited source");
  assert.equal(clearPracticeDraft("types/bit-width"), true);

  // Then only draft disappears and both contracts keep separate keys
  assert.equal(readPracticeDraft("types/bit-width"), null);
  assert.deepEqual(readPracticeProgress(), {
    "types/bit-width": { status: "solved", attempts: 1 },
  });
  assert.equal(storage.values.has(PRACTICE_DRAFTS_KEY), true);
  assert.notEqual(PRACTICE_DRAFTS_KEY, PRACTICE_PROGRESS_KEY);
});

test("practice rail scroll uses tab storage and rejects invalid positions", () => {
  // Given empty tab-scoped storage
  const storage = new MemoryStorage();
  installWindow(storage);

  // When a valid rail position is saved
  assert.equal(savePracticeRailScrollTop(704), true);

  // Then it is restored from its own session key
  assert.equal(readPracticeRailScrollTop(), 704);
  assert.equal(storage.values.has(PRACTICE_RAIL_SCROLL_KEY), true);

  // Given invalid persisted positions, Then the rail starts safely at zero
  storage.setItem(PRACTICE_RAIL_SCROLL_KEY, "-1");
  assert.equal(readPracticeRailScrollTop(), 0);
  storage.setItem(PRACTICE_RAIL_SCROLL_KEY, "not-a-number");
  assert.equal(readPracticeRailScrollTop(), 0);
});

test("storage failures return safe fallbacks only for Error values", () => {
  // Given browser storage blocked by a DOMException
  const blockedStorage = {
    getItem() {
      throw new DOMException("blocked", "SecurityError");
    },
    setItem() {
      throw new DOMException("blocked", "QuotaExceededError");
    },
  };
  installWindow(blockedStorage);

  // When persistence functions encounter expected browser failures
  // Then callers receive safe fallbacks
  assert.deepEqual(readPracticeProgress(), {});
  assert.equal(readPracticeDraft("types/bit-width"), null);
  assert.deepEqual(recordPracticeAttempt("types/bit-width", false), {});
  assert.equal(savePracticeDraft("types/bit-width", "source"), false);
  assert.equal(clearPracticeDraft("types/bit-width"), false);
  assert.equal(readPracticeRailScrollTop(), 0);
  assert.equal(savePracticeRailScrollTop(704), false);
  assert.equal(readPracticeSplitPercent(), 40);
  assert.equal(savePracticeSplitPercent(55), false);

  // Given a non-Error throw, Then it is not swallowed
  installWindow({ getItem() { throw "unexpected"; } });
  assert.throws(() => readPracticeProgress(), (error) => error === "unexpected");
});

test("practice split percent persists across problem routes in one tab", () => {
  const storage = new MemoryStorage();
  installWindow(storage);

  assert.equal(readPracticeSplitPercent(), 40);
  assert.equal(savePracticeSplitPercent(55), true);
  assert.equal(readPracticeSplitPercent(), 55);
  assert.equal(storage.values.get(PRACTICE_SPLIT_PERCENT_KEY), "55");

  storage.setItem(PRACTICE_SPLIT_PERCENT_KEY, "61");
  assert.equal(readPracticeSplitPercent(), 40);
  storage.setItem(PRACTICE_SPLIT_PERCENT_KEY, "not-a-number");
  assert.equal(readPracticeSplitPercent(), 40);
});

test("locale path helpers preserve Docs and Practice route tails", () => {
  // Given localized Docs, Practice, page routes, and unrelated paths
  const cases = [
    ["/docs/en/bsv/types", "ko", "/docs/ko/bsv/types"],
    ["/practice/en/bsv", "ko", "/practice/ko/bsv"],
    ["/practice/ko/bsv/types/bit-width", "en", "/practice/en/bsv/types/bit-width"],
    ["/en/about", "ko", "/ko/about"],
    ["/ko/privacy", "en", "/en/privacy"],
    ["/", "ko", "/"],
    ["/api/status", "ko", "/api/status"],
  ];

  // When locale detection and replacement run
  // Then localized route tails remain intact and unrelated paths remain unchanged
  for (const [path, locale, expected] of cases) {
    assert.equal(replacePathLocale(path, locale), expected);
  }
  assert.equal(localeFromPath("/practice/ko/bsv/types/bit-width"), "ko");
  assert.equal(localeFromPath("/docs/en/bsv/types"), "en");
  assert.equal(localeFromPath("/en/about"), "en");
  assert.equal(localeFromPath("/ko/privacy"), "ko");
  assert.equal(localeFromPath("/"), null);
  assert.equal(localeFromPath("/api/status"), null);
});
