import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { readDocExamples, topicsFor } from "./lab-helpers.mjs";

const { listPracticeProblems } = await import("../lib/practice.ts");
const { HOME_PATH } = await import("../lib/i18n.ts");
const page = readFileSync(resolve("app/docs/[locale]/[language]/[topic]/page.tsx"), "utf-8");

test("Practice metadata maps every problem to one exact docs example", () => {
  // Given public Practice metadata
  const problems = listPracticeProblems("en");

  // When exact example identities are collected
  const identities = new Map();
  for (const problem of problems) {
    const [language, topic] = problem.metadata.relatedDocsPath.split("/");
    const examples = readDocExamples(language, topic);
    const matches = examples.filter((example) => example.id === problem.metadata.relatedExampleId);
    const identity = `${problem.metadata.relatedDocsPath}#${problem.metadata.relatedExampleId}`;
    identities.set(identity, [...(identities.get(identity) ?? []), problem.id]);

    assert.equal(matches.length, 1, `${problem.id} has no exact docs example`);
  }

  // Then every Practice problem has one exact mapping, including grouped examples
  const mappedProblemIds = [...identities.values()].flat();
  assert.equal(mappedProblemIds.length, problems.length);
  assert.equal(new Set(mappedProblemIds).size, problems.length);
  assert.ok(problems.every((problem) => problem.metadata.relatedExampleId.length > 0));
});

test("Practice launch order follows the mapped Docs examples", () => {
  // Given every BSV example in chapter and prose order
  const docsOrder = topicsFor("bsv").flatMap((topic) =>
    readDocExamples("bsv", topic).map((example) => `bsv/${topic}#${example.id}`)
  );
  const docsPosition = new Map(docsOrder.map((identity, index) => [identity, index]));

  // When Practice problems are projected onto their exact Docs examples
  const problems = listPracticeProblems("en");
  const practicePositions = problems.map((problem) =>
    docsPosition.get(`${problem.metadata.relatedDocsPath}#${problem.metadata.relatedExampleId}`)
  );

  // Then each next problem appears later in the learning documents
  assert.deepEqual(practicePositions, [...practicePositions].sort((left, right) => left - right));
});

test("home practice steps link to the same learning chapter as their problem", () => {
  const problemsById = new Map(listPracticeProblems("en").map((problem) => [problem.id, problem]));

  for (const step of HOME_PATH.en) {
    if (!step.practiceId) continue;
    const problem = problemsById.get(step.practiceId);
    assert.ok(problem, `${step.practiceId} is not a public practice problem`);
    assert.equal(problem.metadata.relatedDocsPath, `bsv/${step.learnTopic}`);
  }
});

test("Docs page groups callouts by exact example identity", () => {
  // Given docs page source
  const related = readFileSync(resolve("components/docs/RelatedPracticeProblems.tsx"), "utf-8");

  // When its related Practice flow is inspected
  // Then metadata drives one callout directly after every matching Example
  assert.match(page, /relatedExampleId: problem\.metadata\.relatedExampleId/);
  assert.match(page, /relatedByExampleId\.get\(example\.id\)/);
  assert.match(page, /file === example\.files\.at\(-1\)\?\.name/);
  assert.match(page, /label=\{UI\[known\]\.demoRun\}/);
  assert.match(page, /actionLabel=\{relatedCopy\.openProblem\}/);
  assert.match(related, /\{actionLabel\}/);
  assert.equal((page.match(/<RelatedPracticeProblems\b/g) ?? []).length, 1);
  assert.doesNotMatch(page, /problem\.id\.split|problem\.id\.endsWith|unmatchedProblems/);
});
