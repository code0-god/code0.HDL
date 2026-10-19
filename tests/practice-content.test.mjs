import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";

const { listPracticeProblems, loadPracticeGrader } = await import("../lib/practice.ts");
const { groupPracticeProblemsByChapter, practiceReturnHref } = await import("../lib/practice-textbook.ts");
const { chaptersFor } = await import("../lib/learn.ts");
const { VERILOG_TESTBENCH_MARKER, sanitizeChiselPracticeSource, sanitizeVerilogPracticeSource } =
  await import("../lib/practice-source.ts");

const expectedIds = [
  "first-steps/intro-counter",
  "first-steps/guarded-counter",
  "first-steps/rule-order",
  "lexical-elements/literal-value",
  "lexical-elements/literal-width",
  "lexical-elements/dont-care-default",
  "packages/package-value",
  "packages/package-guard",
  "packages/package-limit",
  "types/narrowing",
  "types/bit-width",
  "types/signedness",
  "types/polymorphism",
  "modules-and-interfaces/value-method",
  "modules-and-interfaces/action-method",
  "modules-and-interfaces/clear-enable-counter",
  "modules-and-interfaces/actionvalue-method",
  "scheduling/implicit-condition",
  "rules/atomic-update",
  "static-and-dynamic-semantics/rule-conflict",
  "static-and-dynamic-semantics/ordered-rule-transitions",
  "data-types/enum-stage",
  "data-types/struct-request",
  "data-types/tagged-union",
  "typeclasses-and-provisos/priority-instance",
  "types/width-proviso",
  "typeclasses-and-provisos/custom-bits",
  "variable-declarations-and-statements/overloaded-literals",
  "variable-declarations-and-statements/register-selection",
  "variable-declarations-and-statements/control-flow-function",
  "expressions/parity-frame",
  "expressions/select-op",
  "expressions/action-value",
  "expressions/rule-expression",
  "pattern-matching/nested-request",
  "pattern-matching/opcode-filter",
  "pattern-matching/tuple-fields",
  "finite-state-machines/ordered-steps",
  "finite-state-machines/repeat-action",
  "finite-state-machines/finish-after-await",
  "important-primitives/split-fields",
  "important-primitives/fifo-order",
  "important-primitives/fifof-backpressure",
  "guiding-the-compiler-with-attributes/always-ready-buffer",
  "guiding-the-compiler-with-attributes/always-enabled-counter",
  "guiding-the-compiler-with-attributes/implicit-condition-contract",
  "embedding-rtl-in-bsv/imported-register-write",
  "embedding-rtl-in-bsv/imported-register-read",
  "embedding-rtl-in-bsv/imported-register-parameter",
  "embedding-c-in-bsv/scalar-carrier",
  "embedding-c-in-bsv/signed-carrier",
  "embedding-c-in-bsv/vector-width",
];

/** The BSV chapters that carry problems, in course order. */
const expectedChapters = [
  "a-module-and-its-interface",
  "bool-bit-and-functions",
  "types-widths-and-conversion",
  "selection-and-dont-care",
  "registers-and-one-rule",
  "guards-hold-and-stop",
  "rules-sharing-state",
  "methods-value-action-actionvalue",
  "readiness-and-module-boundaries",
  "user-defined-types",
  "state-machines",
  "lexical-elements",
  "packages",
  "variables-loops-and-literal-context",
  "typeclasses-and-provisos",
  "pattern-matching",
  "rules-as-values",
  "finite-state-machines",
  "important-primitives",
  "guiding-the-compiler-with-attributes",
  "embedding-rtl-in-bsv",
  "embedding-c-in-bsv",
];

const expectedMetadataKeys = [
  "description",
  "kind",
  "order",
  "relatedExample",
  "runCommand",
  "title",
  "waveform",
];

const expectedRelatedExampleIds = {
  "first-steps/intro-counter": "cycle-boundary",
  "first-steps/guarded-counter": "guard-gap",
  "first-steps/rule-order": "overlap-scheduling",
  "lexical-elements/literal-value": "integer-literals",
  "lexical-elements/literal-width": "integer-literals",
  "lexical-elements/dont-care-default": "dont-care",
  "packages/package-value": "default",
  "packages/package-guard": "default",
  "packages/package-limit": "default",
  "rules/atomic-update": "atomic-update",
  "static-and-dynamic-semantics/rule-conflict": "rule-conflict",
  "static-and-dynamic-semantics/ordered-rule-transitions": "ordered-rule-transitions",
  "types/bit-width": "bit-width",
  "types/narrowing": "narrowing",
  "types/signedness": "signedness",
  "types/polymorphism": "polymorphism",
  "modules-and-interfaces/value-method": "value-method",
  "modules-and-interfaces/action-method": "action-method",
  "modules-and-interfaces/actionvalue-method": "actionvalue-method",
  "scheduling/implicit-condition": "implicit-condition",
  "data-types/enum-stage": "enum",
  "data-types/struct-request": "struct",
  "data-types/tagged-union": "pattern-matching",
  "typeclasses-and-provisos/priority-instance": "priority-instance",
  "types/width-proviso": "width-proviso",
  "typeclasses-and-provisos/custom-bits": "custom-bits",
  "variable-declarations-and-statements/overloaded-literals": "overloaded-literals",
  "variable-declarations-and-statements/register-selection": "register-selection",
  "variable-declarations-and-statements/control-flow-function": "control-flow-function",
  "expressions/parity-frame": "bit-composition",
  "expressions/action-value": "action-value",
  "expressions/rule-expression": "rule-expression",
  "pattern-matching/nested-request": "nested-pattern",
  "pattern-matching/opcode-filter": "filtered-case",
  "pattern-matching/tuple-fields": "match-assignment",
  "finite-state-machines/ordered-steps": "sequential-actions",
  "finite-state-machines/repeat-action": "repeat-loop",
  "finite-state-machines/finish-after-await": "await-completion",
  "important-primitives/split-fields": "split-vector",
  "important-primitives/fifo-order": "fifo-order",
  "important-primitives/fifof-backpressure": "fifof-status",
  "guiding-the-compiler-with-attributes/always-ready-buffer": "port-protocol",
  "guiding-the-compiler-with-attributes/always-enabled-counter": "port-protocol",
  "guiding-the-compiler-with-attributes/implicit-condition-contract":
    "rule-priority",
  "embedding-rtl-in-bsv/imported-register-write": "clocked-method",
  "embedding-rtl-in-bsv/imported-register-read": "clocked-method",
  "embedding-rtl-in-bsv/imported-register-parameter": "parameter-mapping",
  "embedding-c-in-bsv/scalar-carrier": "scalar-link",
  "embedding-c-in-bsv/signed-carrier": "packed-signed",
  "embedding-c-in-bsv/vector-width": "width-wrapper",
  "expressions/select-op": "bit-composition",
  "modules-and-interfaces/clear-enable-counter": "action-method",
};

test("Practice groups are the textbook chapters that teach the problems", () => {
  // Given problems whose directories and home chapters can differ
  // When the Practice curriculum is grouped
  const groups = groupPracticeProblemsByChapter("ko", "bsv");

  // Then the groups are the chapters that teach them, in course order
  assert.deepEqual(
    groups.map((group) => group.chapter.id),
    expectedChapters
  );

  // And every problem lands in exactly one group, in launch order
  const grouped = groups.flatMap((group) => group.problems.map((problem) => problem.id));
  assert.equal(new Set(grouped).size, grouped.length, "a problem appears in two groups");
  assert.deepEqual([...grouped].sort(), [...expectedIds].sort());
  for (const group of groups) {
    const orders = group.problems.map((problem) => problem.metadata.order);
    assert.deepEqual(orders, [...orders].sort((a, b) => a - b), `${group.chapter.id} is out of launch order`);
    // The chapter lists what it teaches: a group never holds a problem its chapter does not name.
    for (const problem of group.problems) {
      assert.ok(
        group.chapter.meta.problems.includes(problem.id),
        `${group.chapter.id} groups ${problem.id}, which its chapter.yaml does not list`
      );
    }
  }
});

test("the BSV course carries its whole problem bank, both kinds", () => {
  const problems = listPracticeProblems("en");

  assert.equal(problems.length, 52);
  assert.deepEqual(
    [...new Set(problems.map((problem) => problem.metadata.kind))].sort(),
    ["implementation", "verification"]
  );
  // Every chapter that teaches problems teaches at least one implementation.
  for (const group of groupPracticeProblemsByChapter("en", "bsv")) {
    assert.ok(group.problems.length > 0, `${group.chapter.id} has no problem`);
  }
});

test("every Practice group describes its chapter in both locales", () => {
  for (const locale of ["en", "ko"]) {
    for (const group of groupPracticeProblemsByChapter(locale, "bsv")) {
      const chapter = chaptersFor("bsv").find((candidate) => candidate.id === group.chapter.id);
      assert.match(chapter.meta.summary[locale], /\S/, `${locale}/${group.chapter.id}`);
      assert.match(chapter.meta.title[locale], /\S/, `${locale}/${group.chapter.id}`);
    }
  }
});

test("every problem returns to the chapter that teaches it", () => {
  for (const language of ["bsv", "verilog", "chisel"]) {
    for (const group of groupPracticeProblemsByChapter("ko", language)) {
      for (const problem of group.problems) {
        assert.equal(
          practiceReturnHref("ko", language, problem.id),
          `/learn/ko/${language}/${group.chapter.id}#practice-${problem.id.replace("/", "-")}`
        );
      }
    }
  }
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
      assert.match(problem.metadata.relatedExample, /^bsv\/[a-z-]+#[a-z0-9-]+$/);
      assert.equal(problem.metadata.relatedExample.split("#")[1], expectedRelatedExampleIds[problem.id]);
      assert.equal(problem.metadata.waveform, emitsWaveform);
      assert.equal(problem.metadata.runCommand.includes("+bscvcd"), emitsWaveform);
      assert.equal("grader" in problem, false);
      assert.equal("graderCommand" in problem, false);
      assert.doesNotMatch(JSON.stringify(problem), /Testbench\.bsv/);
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

test("package privacy exercises export only their public API", () => {
  const contracts = [
    ["package-value", "Tally(..), mkTally", "count"],
    ["package-guard", "Gate(..), mkGate", "capacity"],
    ["package-limit", "Meter(..), mkMeter", "budget"],
  ];

  for (const [slug, expectedExport, privateName] of contracts) {
    for (const sourcePath of ["starter/Main.bsv", "grader/Reference.bsv"]) {
      const source = readFileSync(
        join("practice", "bsv", "packages", slug, sourcePath),
        "utf-8"
      );
      const exportClause = source.match(/^export\s+([^;]+);/m)?.[1];

      assert.equal(exportClause, expectedExport, `${slug}/${sourcePath} public API`);
      assert.doesNotMatch(exportClause, new RegExp(`\\b${privateName}\\b`));
    }
  }
});

test("FIFOF backpressure starter exposes every capacity transition", () => {
  const source = readFileSync(
    join(
      "practice",
      "bsv",
      "important-primitives",
      "fifof-backpressure",
      "starter",
      "Main.bsv"
    ),
    "utf-8"
  );

  for (const label of ["empty:", "one:", "full:", "after deq:", "drained:"]) {
    assert.ok(source.includes(`$display("${label}`), `missing ${label} observation`);
  }
  assert.equal((source.match(/queue\.enq\(/g) ?? []).length, 3);
  assert.equal((source.match(/queue\.deq/g) ?? []).length, 3);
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

const NON_BSV = ["verilog", "chisel"];

for (const language of NON_BSV) {
  test(`${language} Practice follows its textbook chapters`, () => {
    const problems = listPracticeProblems("en", language);
    const groups = groupPracticeProblemsByChapter("en", language);
    const order = chaptersFor(language).map((chapter) => chapter.id);

    assert.ok(problems.length > 0);
    assert.deepEqual(problems.map((problem) => problem.metadata.order), problems.map((_, index) => index + 1));
    // The groups are chapters, in course order, and nothing is left ungrouped.
    assert.deepEqual(
      groups.map((group) => group.chapter.id),
      order.filter((id) => groups.some((group) => group.chapter.id === id))
    );
    assert.deepEqual(
      groups.flatMap((group) => group.problems.map((problem) => problem.id)).sort(),
      problems.map((problem) => problem.id).sort()
    );
    assert.deepEqual(
      [...new Set(problems.map((problem) => problem.metadata.kind))].sort(),
      ["implementation", "verification"]
    );
    for (const group of groups) {
      for (const locale of ["en", "ko"]) {
        assert.match(group.chapter.meta.summary[locale], /\S/, `${locale}/${language}/${group.chapter.id}`);
      }
      for (const problem of group.problems) {
        assert.match(problem.metadata.relatedExample, new RegExp(`^${language}/[a-z-]+#[a-z0-9-]+$`));
      }
    }
  });

  test(`${language} problems keep storage keys apart from BSV`, () => {
    for (const problem of listPracticeProblems("en", language)) {
      assert.equal(problem.language, language);
      assert.equal(problem.storageId, `${language}:${problem.id}`);
    }
  });

  test(`${language} graders are hand-written practice_tb benches around the graded top`, () => {
    for (const problem of listPracticeProblems("en", language)) {
      const grader = loadPracticeGrader(problem.id, language);
      assert.equal(grader.adapter, undefined);
      assert.equal(grader.trustedTestbench.name, "TrustedTestbench.v");
      assert.match(grader.trustedTestbench.content, /^\s*module practice_tb\s*;/m);
      assert.match(grader.trustedTestbench.content, new RegExp(`\\b${grader.top}\\s+[A-Za-z_]`));
      assert.equal((grader.trustedTestbench.content.match(/\$display\("PRACTICE_PASS"\)/g) ?? []).length, 1);
      assert.doesNotMatch(problem.source, /PRACTICE_PASS|practice_tb|TrustedTestbench/);
    }
  });
}

test("Verilog starters keep the graded design above the read-only public testbench", () => {
  for (const problem of listPracticeProblems("en", "verilog")) {
    assert.equal(problem.starter.name, "Main.v");
    const parts = problem.starter.content.split(VERILOG_TESTBENCH_MARKER);
    assert.equal(parts.length, 2, problem.id);
    assert.ok(sanitizeVerilogPracticeSource(problem.starter.content, problem.starter.content), problem.id);
    assert.match(parts[1], /\bmodule tb\b/);
  }
});

test("Chisel starters declare the graded class and a public chiseltest entry point", () => {
  for (const problem of listPracticeProblems("en", "chisel")) {
    const grader = loadPracticeGrader(problem.id, "chisel");
    assert.equal(problem.starter.name, "Main.scala");
    assert.match(problem.starter.content, new RegExp(`class ${grader.top}\\b[^(\\n]*extends`));
    assert.match(problem.starter.content, /object Main extends App/);
    assert.ok(sanitizeChiselPracticeSource(problem.starter.content), problem.id);
  }
});
