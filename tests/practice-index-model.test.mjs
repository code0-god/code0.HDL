import assert from "node:assert/strict";
import { test } from "node:test";

import { createPracticeIndexModel } from "../components/practice/practice-index-model.ts";

const GROUPS = [
  { id: "later-group", problems: [{ id: "canonical-first" }, { id: "canonical-second" }] },
  { id: "last-group", problems: [{ id: "canonical-third" }] },
];

test("solved progress takes precedence over a draft", () => {
  // Given
  const progress = { "canonical-first": { status: "solved", attempts: 1 } };
  const drafts = { "canonical-first": "edited" };

  // When
  const model = createPracticeIndexModel(GROUPS, progress, drafts);

  // Then
  assert.equal(model.statusByProblemId["canonical-first"], "solved");
  assert.equal(model.continueProblemId, null);
});

test("attempts and draft key existence project in-progress state", () => {
  // Given
  const groups = [...GROUPS, { id: "extra", problems: [{ id: "untouched" }] }];
  const progress = { "canonical-first": { status: "attempted", attempts: 99 } };
  const drafts = { "canonical-second": "edited", "canonical-third": "" };

  // When
  const model = createPracticeIndexModel(groups, progress, drafts);

  // Then
  assert.deepEqual(model.statusByProblemId, {
    "canonical-first": "in-progress",
    "canonical-second": "in-progress",
    "canonical-third": "in-progress",
    untouched: "untouched",
  });
});

test("canonical flattened order ignores unknown stored IDs", () => {
  // Given
  const progress = {
    unknown: { status: "attempted", attempts: 1 },
    "canonical-third": { status: "attempted", attempts: 1 },
  };
  const drafts = { "unknown-draft": "edited", "canonical-second": "edited" };

  // When
  const model = createPracticeIndexModel(GROUPS, progress, drafts);

  // Then
  assert.deepEqual(model.statusByProblemId, {
    "canonical-first": "untouched",
    "canonical-second": "in-progress",
    "canonical-third": "in-progress",
  });
  assert.equal(model.continueProblemId, "canonical-second");
});

test("solved and untouched problems produce no Continue candidate", () => {
  // Given
  const progress = { "canonical-first": { status: "solved", attempts: 4 } };

  // When
  const model = createPracticeIndexModel(GROUPS, progress, {});

  // Then
  assert.equal(model.continueProblemId, null);
});
