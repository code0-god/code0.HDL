import assert from "node:assert/strict";
import { test } from "node:test";
import { readDocExamples, topicsFor } from "./lab-helpers.mjs";

const { listPracticeProblems, practiceLanguages } = await import("../lib/practice.ts");
const allProblems = () => practiceLanguages().flatMap((language) => listPracticeProblems("en", language));

test("Practice metadata maps every problem to one exact docs example", () => {
  // Given public Practice metadata for every HDL
  const problems = allProblems();

  // When exact example identities are collected
  const identities = new Map();
  for (const problem of problems) {
    const [language, topic] = problem.metadata.relatedDocsPath.split("/");
    const examples = readDocExamples(language, topic);
    const matches = examples.filter((example) => example.id === problem.metadata.relatedExampleId);
    const identity = `${problem.metadata.relatedDocsPath}#${problem.metadata.relatedExampleId}`;
    identities.set(identity, [...(identities.get(identity) ?? []), problem.storageId]);

    assert.equal(matches.length, 1, `${problem.id} has no exact docs example`);
  }

  // Then every Practice problem has one exact mapping, including grouped examples
  const mappedProblemIds = [...identities.values()].flat();
  assert.equal(mappedProblemIds.length, problems.length);
  assert.equal(new Set(mappedProblemIds).size, problems.length);
  assert.ok(problems.every((problem) => problem.metadata.relatedExampleId.length > 0));
});

for (const language of ["bsv", "verilog", "chisel"]) {
  test(`${language} Practice launch order follows the mapped Docs examples`, () => {
    // Given every example of the HDL in chapter and prose order
    const docsOrder = topicsFor(language).flatMap((topic) =>
      readDocExamples(language, topic).map((example) => `${language}/${topic}#${example.id}`)
    );
    const docsPosition = new Map(docsOrder.map((identity, index) => [identity, index]));

    // When Practice problems are projected onto their exact Docs examples
    const problems = listPracticeProblems("en", language);
    const practicePositions = problems.map((problem) =>
      docsPosition.get(`${problem.metadata.relatedDocsPath}#${problem.metadata.relatedExampleId}`)
    );

    // Then each next problem appears no earlier in the learning documents
    assert.ok(problems.length > 0, `${language} ships no Practice problems`);
    assert.deepEqual(practicePositions, [...practicePositions].sort((left, right) => left - right));
  });
}
