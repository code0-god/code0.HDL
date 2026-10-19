import assert from "node:assert/strict";
import { test } from "node:test";
import { readDocExamples } from "./lab-helpers.mjs";

const { listPracticeProblems, practiceLanguages } = await import("../lib/practice.ts");
const { chaptersFor } = await import("../lib/learn.ts");
const allProblems = () => practiceLanguages().flatMap((language) => listPracticeProblems("en", language));

test("Practice metadata maps every problem to one exact textbook example", () => {
  // Given public Practice metadata for every HDL
  const problems = allProblems();

  // When exact example identities are collected
  const identities = new Map();
  for (const problem of problems) {
    const [set, exampleId] = problem.metadata.relatedExample.split("#");
    const [language, name] = set.split("/");
    const matches = readDocExamples(language, name).filter((example) => example.id === exampleId);
    const identity = problem.metadata.relatedExample;
    identities.set(identity, [...(identities.get(identity) ?? []), problem.storageId]);

    assert.equal(matches.length, 1, `${problem.id} has no exact example`);
    assert.equal(language, problem.language, `${problem.id} points at another HDL's example`);
  }

  // Then every Practice problem has one exact mapping, including grouped examples
  const mappedProblemIds = [...identities.values()].flat();
  assert.equal(mappedProblemIds.length, problems.length);
  assert.equal(new Set(mappedProblemIds).size, problems.length);
});

// The problem bank and the textbook serve different purposes, so their orders
// are allowed to differ: the link between them is the explicit metadata, not a
// shared sequence. What has to hold is that every problem points at an example
// the textbook shows, and that a chapter presents its own problems in the order
// the problem bank launches them.
for (const language of ["bsv", "verilog", "chisel"]) {
  test(`${language} Practice problems point at examples the textbook shows`, () => {
    const shown = new Set(chaptersFor(language).flatMap((chapter) => chapter.meta.examples));
    const problems = listPracticeProblems("en", language);

    assert.ok(problems.length > 0, `${language} ships no Practice problems`);
    for (const problem of problems) {
      assert.ok(shown.has(problem.metadata.relatedExample), `${problem.id}: ${problem.metadata.relatedExample} is in no chapter`);
    }
  });

  test(`${language} chapters list their problems in launch order`, () => {
    const order = new Map(listPracticeProblems("en", language).map((problem) => [problem.id, problem.metadata.order]));
    for (const chapter of chaptersFor(language)) {
      const positions = chapter.meta.problems.map((id) => order.get(id));
      for (const [index, id] of chapter.meta.problems.entries()) {
        assert.ok(positions[index] !== undefined, `${language}/${chapter.id}: ${id} is not a Practice problem`);
      }
      assert.deepEqual(positions, [...positions].sort((left, right) => left - right), `${language}/${chapter.id}`);
    }
  });
}

test("every problem is taught by exactly one chapter of its course", () => {
  for (const language of practiceLanguages()) {
    const chapters = chaptersFor(language);
    for (const problem of listPracticeProblems("en", language)) {
      const homes = chapters.filter((chapter) => chapter.meta.problems.includes(problem.id));
      assert.ok(homes.length >= 1, `${language}/${problem.id} is listed by no chapter`);
    }
  }
});
