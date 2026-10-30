import assert from "node:assert/strict";
import { test } from "node:test";
import { loadPracticeProblem } from "../lib/practice.ts";
import { referenceSource } from "../scripts/practice-observation/sources.mjs";
import { smokeBrowserGrades } from "../scripts/smoke-browser.mjs";
import { BASE } from "./lab-helpers.mjs";

test("all HDL Submit paths run starters and references in the actual browser", { timeout: 1_800_000 }, async () => {
  const cases = [["verilog", "basic-syntax/nibble-swap"], ["bsv", "first-steps/intro-counter"], ["chisel", "introduction/constant-scaler"]]
    .flatMap(([language, id]) => {
      const problem = loadPracticeProblem(id, "en", language);
      return [
        { language, problemId: id, label: "starter", source: problem.starter.content, expected: false },
        { language, problemId: id, label: "reference", source: referenceSource(problem), expected: true },
      ];
    });
  const results = await smokeBrowserGrades(BASE, cases, { testClients: true });
  assert.equal(results.length, 6);
  for (const result of results) assert.equal(result.ok, true, JSON.stringify(result));
});
