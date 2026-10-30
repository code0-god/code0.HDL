import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { listPracticeProblems } from "../lib/practice.ts";
import { ObservationRequestSchema, observationsFromOutput } from "../lib/practice-observation.ts";
import { compareObservations, loadObservationPlan } from "../lib/practice-observation-server.ts";

const problems = ["verilog", "bsv", "chisel"].flatMap((language) => listPracticeProblems("en", language));
const expectedFor = (problem) => JSON.parse(readFileSync(join("practice", problem.language, problem.id, "grader/expected.json"), "utf8"));
const requestFor = (problem) => {
  const expected = expectedFor(problem);
  return { version: 1, language: problem.language, locale: "en", problemId: problem.id,
    revision: expected.revision, complete: true, records: expected.records.map((row) => [row.id, row.values.join(",")]) };
};

test("all 95 observation plans have matching private expectations and bounded public inputs", () => {
  assert.equal(problems.length, 95);
  for (const problem of problems) {
    const plan = loadObservationPlan(problem.language, problem.id);
    const request = requestFor(problem);
    assert.equal(plan.revision, request.revision, problem.id);
    assert.ok(Buffer.byteLength(JSON.stringify(plan.files)) < 256 * 1024, problem.id);
    assert.ok(ObservationRequestSchema.safeParse(request).success, problem.id);
    assert.equal(compareObservations(request).body.passed, true, problem.id);
    assert.doesNotMatch(JSON.stringify(plan), /CODE0_PRIVATE_EXPECTED|Reference\.(bsv|v|scala)|PRACTICE_PASS/);
  }
});

test("each problem rejects a plausible one-bit wrong output at its first checked observation", () => {
  for (const problem of problems) {
    const expected = expectedFor(problem);
    const request = requestFor(problem);
    const row = expected.records.findIndex((record) => record.masks.includes("1"));
    const field = expected.records[row].masks.indexOf("1");
    const values = request.records[row][1].split(",");
    values[field] = `${values[field][0] === "1" ? "0" : "1"}${values[field].slice(1)}`;
    request.records[row][1] = values.join(",");
    const result = compareObservations(request);
    assert.equal(result.status, 200, problem.id);
    assert.equal(result.body.passed, false, problem.id);
    assert.ok(result.body.stdout.length > 0);
    assert.deepEqual(Object.keys(result.body).sort(), ["compileStderr", "passed", "stderr", "stdout"]);
  }
});

test("masked unavailable payloads do not become required values", () => {
  const problem = problems.find((p) => p.language === "verilog" && p.id === "module/fifo-flags");
  const expected = expectedFor(problem);
  const request = requestFor(problem);
  const row = expected.records.findIndex((record) => record.masks.includes("0"));
  assert.ok(row >= 0);
  const field = expected.records[row].masks.indexOf("0");
  const values = request.records[row][1].split(",");
  values[field] = "x".repeat(values[field].length);
  request.records[row][1] = values.join(",");
  assert.equal(compareObservations(request).body.passed, true);
});

test("malformed, truncated, reordered and stale traces cannot pass", () => {
  const problem = problems.find((p) => p.language === "bsv" && p.id === "first-steps/intro-counter");
  const valid = requestFor(problem);
  assert.equal(ObservationRequestSchema.safeParse({ ...valid, source: "forged" }).success, false);
  assert.equal(ObservationRequestSchema.safeParse({ ...valid, complete: false }).success, false);
  assert.equal(ObservationRequestSchema.safeParse({ ...valid, records: [[0, "PRACTICE_PASS"]] }).success, false);
  assert.equal(compareObservations({ ...valid, records: valid.records.slice(1) }).body.passed, false);
  const reordered = structuredClone(valid);
  reordered.records[0][0] = 999;
  assert.equal(compareObservations(reordered).body.passed, false);
  assert.equal(compareObservations({ ...valid, revision: "0".repeat(64) }).status, 409);
});

test("output framing requires exactly one completion after all observation records", () => {
  assert.deepEqual(observationsFromOutput("compiler chatter\nO1 0 0101,1\nO1 END\n"), [[0, "0101,1"]]);
  for (const stdout of ["O1 0 0", "O1 END\nO1 END", "O1 END\nO1 0 0", "O1 0 0\nO1 ABORT 2\nO1 END", "O1 0 nope\nO1 END"])
    assert.equal(observationsFromOutput(stdout), null);
});

test("FSM completion preserves the original minimum latency rather than pinning the reference latency", () => {
  const problem = problems.find((p) => p.language === "bsv" && p.id === "finite-state-machines/ordered-steps");
  const expected = expectedFor(problem);
  const row = expected.records.findIndex((record) => record.minimum !== undefined);
  assert.ok(row >= 0);
  const request = requestFor(problem);
  const width = request.records[row][1].length;
  request.records[row][1] = "11".padStart(width, "0");
  assert.equal(compareObservations(request).body.passed, true);
  request.records[row][1] = "1".padStart(width, "0");
  assert.equal(compareObservations(request).body.passed, false);
});
