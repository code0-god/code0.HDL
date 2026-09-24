import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import {
  PRACTICE_DRAFT_CHANGE_EVENT,
  PRACTICE_DRAFTS_KEY,
  PRACTICE_PROGRESS_EVENT,
  PRACTICE_PROGRESS_KEY,
  PRACTICE_RAIL_SCROLL_KEY,
  clearPracticeDraft,
  isPracticeStorageEvent,
  readPracticeDraft,
  readPracticeDrafts,
  readPracticeProgress,
  readPracticeRailScrollTop,
  readPracticeSplitPercent,
  recordPracticeAttempt,
  savePracticeDraft,
  savePracticeRailScrollTop,
  savePracticeSplitPercent,
} from "../lib/practice-storage.ts";
import {
  installPracticeWindow,
  MemoryStorage,
  removePracticeWindow,
} from "./helpers/practice-storage-fixture.mjs";

afterEach(removePracticeWindow);

test("recordPracticeAttempt preserves solved state and announces each successful write", () => {
  // Given
  const storage = new MemoryStorage();
  const events = installPracticeWindow(storage);

  // When
  recordPracticeAttempt("types/bit-width", false);
  recordPracticeAttempt("types/bit-width", true);
  const progress = recordPracticeAttempt("types/bit-width", false);

  // Then
  assert.deepEqual(progress, { "types/bit-width": { status: "solved", attempts: 3 } });
  assert.deepEqual(events, [PRACTICE_PROGRESS_EVENT, PRACTICE_PROGRESS_EVENT, PRACTICE_PROGRESS_EVENT]);
  assert.equal(storage.values.has(PRACTICE_PROGRESS_KEY), true);
});

test("storage readers reject malformed persisted records", () => {
  // Given
  const storage = new MemoryStorage();
  installPracticeWindow(storage);
  storage.setItem(PRACTICE_PROGRESS_KEY, "{");
  storage.setItem(PRACTICE_DRAFTS_KEY, JSON.stringify({ problem: 42 }));

  // When
  const progress = readPracticeProgress();
  const drafts = readPracticeDrafts();

  // Then
  assert.deepEqual(progress, {});
  assert.deepEqual(drafts, {});
  storage.setItem(PRACTICE_PROGRESS_KEY, JSON.stringify({ problem: { status: "attempted", attempts: 0 } }));
  assert.deepEqual(readPracticeProgress(), {});
});

test("draft writes use a separate key and preserve progress", () => {
  // Given
  const storage = new MemoryStorage();
  installPracticeWindow(storage);
  recordPracticeAttempt("types/bit-width", true);

  // When
  assert.equal(savePracticeDraft("types/bit-width", "edited source"), true);
  assert.equal(clearPracticeDraft("types/bit-width"), true);

  // Then
  assert.equal(readPracticeDraft("types/bit-width"), null);
  assert.deepEqual(readPracticeProgress(), { "types/bit-width": { status: "solved", attempts: 1 } });
  assert.equal(storage.values.has(PRACTICE_DRAFTS_KEY), true);
  assert.notEqual(PRACTICE_DRAFTS_KEY, PRACTICE_PROGRESS_KEY);
});

test("successful draft save and clear announce draft changes", () => {
  // Given
  const events = installPracticeWindow(new MemoryStorage());

  // When
  assert.equal(savePracticeDraft("canonical-first", "edited"), true);
  assert.equal(clearPracticeDraft("canonical-first"), true);

  // Then
  assert.deepEqual(events, [PRACTICE_DRAFT_CHANGE_EVENT, PRACTICE_DRAFT_CHANGE_EVENT]);
});

test("failed draft writes announce no draft change", () => {
  // Given
  const events = installPracticeWindow({
    getItem() { return null; },
    setItem() { throw new DOMException("blocked", "QuotaExceededError"); },
  });

  // When
  const saved = savePracticeDraft("canonical-first", "edited");
  const cleared = clearPracticeDraft("canonical-first");

  // Then
  assert.deepEqual([saved, cleared], [false, false]);
  assert.deepEqual(events, []);
});

test("native storage synchronization accepts only index-state keys", () => {
  // Given
  const keys = [PRACTICE_PROGRESS_KEY, PRACTICE_DRAFTS_KEY, PRACTICE_RAIL_SCROLL_KEY, null];

  // When
  const accepted = keys.map((key) => isPracticeStorageEvent({ key }));

  // Then
  assert.deepEqual(accepted, [true, true, false, false]);
});

test("browser storage Errors return safe fallbacks without swallowing non-Errors", () => {
  // Given
  installPracticeWindow({
    getItem() { throw new DOMException("blocked", "SecurityError"); },
    setItem() { throw new DOMException("blocked", "QuotaExceededError"); },
  });

  // When / Then
  assert.deepEqual(readPracticeProgress(), {});
  assert.equal(readPracticeDraft("types/bit-width"), null);
  assert.deepEqual(recordPracticeAttempt("types/bit-width", false), {});
  assert.equal(savePracticeDraft("types/bit-width", "source"), false);
  assert.equal(clearPracticeDraft("types/bit-width"), false);
  assert.equal(readPracticeRailScrollTop(), 0);
  assert.equal(savePracticeRailScrollTop(704), false);
  assert.equal(readPracticeSplitPercent(), 40);
  assert.equal(savePracticeSplitPercent(55), false);

  installPracticeWindow({ getItem() { throw "unexpected"; } });
  assert.throws(() => readPracticeProgress(), (error) => error === "unexpected");
});
