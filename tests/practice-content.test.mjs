import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";

const { groupPracticeProblems, listPracticeProblems, loadPracticeGrader } =
  await import("../lib/practice.ts");

const expectedIds = [
  "types/narrowing",
  "types/bit-width",
  "types/signedness",
  "types/polymorphism",
  "types/width-proviso",
  "modules-and-interfaces/value-method",
  "modules-and-interfaces/action-method",
  "modules-and-interfaces/actionvalue-method",
  "scheduling/implicit-condition",
  "rules/atomic-update",
  "static-and-dynamic-semantics/ordered-rule-transitions",
  "data-types/tagged-union",
  "typeclasses-and-provisos/priority-instance",
  "variable-declarations-and-statements/overloaded-literals",
  "expressions/parity-frame",
];

const expectedMetadataKeys = [
  "description",
  "kind",
  "order",
  "relatedDocsPath",
  "relatedExampleId",
  "runCommand",
  "title",
  "waveform",
];

const expectedRelatedExampleIds = {
  "rules/atomic-update": "atomic-update",
  "static-and-dynamic-semantics/ordered-rule-transitions": "ordered-rule-transitions",
  "types/bit-width": "bit-width",
  "types/narrowing": "narrowing",
  "types/signedness": "signedness",
  "types/polymorphism": "polymorphism",
  "types/width-proviso": "width-proviso",
  "modules-and-interfaces/value-method": "value-method",
  "modules-and-interfaces/action-method": "action-method",
  "modules-and-interfaces/actionvalue-method": "actionvalue-method",
  "scheduling/implicit-condition": "implicit-condition",
  "data-types/tagged-union": "pattern-matching",
  "typeclasses-and-provisos/priority-instance": "priority-instance",
  "variable-declarations-and-statements/overloaded-literals": "overloaded-literals",
  "expressions/parity-frame": "bit-composition",
};

test("Practice groups follow their mapped Learn chapters", () => {
  // Given problems whose directories and mapped Learn chapters can differ
  // When the Practice curriculum is grouped
  const groups = groupPracticeProblems("ko");

  // Then each group identity and membership come from its Learn chapter
  assert.deepEqual(
    groups.map((group) => ({
      topic: group.topic,
      ids: group.problems.map((problem) => problem.id),
    })),
    [
      {
        topic: "types",
        ids: expectedIds.slice(0, 5),
      },
      {
        topic: "modules-and-interfaces",
        ids: expectedIds.slice(5, 9),
      },
      {
        topic: "static-and-dynamic-semantics",
        ids: expectedIds.slice(9, 11),
      },
      {
        topic: "user-defined-types",
        ids: expectedIds.slice(11, 12),
      },
      {
        topic: "typeclasses-and-provisos",
        ids: expectedIds.slice(12, 13),
      },
      {
        topic: "variable-declarations-and-statements",
        ids: expectedIds.slice(13, 14),
      },
      {
        topic: "expressions",
        ids: expectedIds.slice(14),
      },
    ]
  );
});

for (const locale of ["en", "ko"]) {
  test(`practice problems load in ${locale}`, () => {
    const problems = listPracticeProblems(locale);

    assert.deepEqual(
      problems.map((problem) => problem.id),
      expectedIds
    );

    for (const [index, problem] of problems.entries()) {
      const directory = join("practice", "bsv", problem.id);
      const rawMetadata = parse(readFileSync(join(directory, "problem.yaml"), "utf-8"));
      const emitsWaveform = false;

      assert.equal(problem.locale, locale);
      assert.ok(problem.source.trim().length > 0, `${problem.id} has empty ${locale} prose`);
      assert.equal(problem.starter.name, "Main.bsv");
      assert.ok(problem.starter.content.trim().length > 0, `${problem.id} has empty starter`);
      assert.deepEqual(Object.keys(problem.metadata).sort(), expectedMetadataKeys);
      assert.deepEqual(Object.keys(rawMetadata.title).sort(), ["en", "ko"]);
      assert.deepEqual(Object.keys(rawMetadata.description).sort(), ["en", "ko"]);
      assert.equal(problem.metadata.title, rawMetadata.title[locale]);
      assert.equal(problem.metadata.description, rawMetadata.description[locale]);
      assert.equal(problem.metadata.order, index + 1);
      assert.ok(["implementation", "verification"].includes(problem.metadata.kind));
      assert.match(problem.metadata.relatedDocsPath, /^bsv\/[a-z-]+$/);
      assert.match(problem.metadata.relatedExampleId, /\S/);
      assert.equal(problem.metadata.relatedExampleId, expectedRelatedExampleIds[problem.id]);
      assert.equal(problem.metadata.waveform, emitsWaveform);
      assert.equal(problem.metadata.runCommand.includes("+bscvcd"), emitsWaveform);
      assert.equal("grader" in problem, false);
      assert.equal("graderCommand" in problem, false);
      assert.doesNotMatch(JSON.stringify(problem), /Testbench\.bsv/);
      // Practice follows the chapter section grammar: numbered sections in
      // Korean, plain ones in English, in one fixed order.
      assert.deepEqual(
        [...problem.source.matchAll(/^## (.+)$/gm)].map((section) => section[1]),
        locale === "en"
          ? ["Problem", "Requirements", "Hints and concept"]
          : ["1. 문제", "2. 요구 사항", "3. 힌트와 개념"]
      );
      assert.match(problem.source, locale === "en" ? /^## Requirements\n\n-/m : /^## 2\. 요구 사항\n\n-/m);
      assert.deepEqual(
        [...problem.source.matchAll(/^<summary>(.+)<\/summary>$/gm)].map((hint) => hint[1]),
        locale === "en" ? ["Hint 1", "Hint 2", "Concept"] : ["힌트 1", "힌트 2", "개념 설명"]
      );
      assert.doesNotMatch(problem.source, /Related docs:|관련 문서:/);
      if (problem.metadata.kind === "implementation") {
        assert.match(problem.starter.content, /TODO:/, `${problem.id} implementation starter needs a TODO skeleton`);
      } else {
        assert.doesNotMatch(problem.starter.content, /TODO:/, `${problem.id} verification starter must hide the defect location`);
      }
    }
  });
}

test("practice directories contain both locales and no duplicated identity", () => {
  for (const id of expectedIds) {
    const directory = join("practice", "bsv", id);
    for (const locale of ["en", "ko"]) {
      assert.ok(existsSync(join(directory, `${locale}.mdx`)), `${id} is missing ${locale}.mdx`);
    }

    const metadata = parse(readFileSync(join(directory, "problem.yaml"), "utf-8"));
    assert.equal("id" in metadata, false, `${id} repeats its path-derived id`);
    assert.equal("language" in metadata, false, `${id} repeats its fixed language`);
  }
});

test("private practice graders contain only trusted Verilog and optional public adapters", () => {
  for (const id of expectedIds) {
    const grader = loadPracticeGrader(id);

    assert.deepEqual(Object.keys(grader).sort(), ["adapter", "top", "trustedTestbench"]);
    assert.equal(Object.isFrozen(grader), true);
    assert.match(grader.top, /^mk[A-Za-z0-9_]+$/);
    assert.equal(grader.trustedTestbench.name, "TrustedTestbench.v");
    assert.match(grader.trustedTestbench.content, /module mkTestbench/);
    assert.match(grader.trustedTestbench.content, new RegExp(`\\b${grader.top}\\s+[A-Za-z_]`));
    assert.doesNotMatch(grader.trustedTestbench.content, new RegExp(`module\\s+${grader.top}\\b`));
    if (grader.adapter) assert.equal(grader.adapter.name, "PracticeDut.bsv");
    assert.throws(() => {
      grader.top = "changed";
    });
  }
});
