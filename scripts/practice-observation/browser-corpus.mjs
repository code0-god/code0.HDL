import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { listPracticeProblems } from "../../lib/practice.ts";
import { referenceSource } from "./sources.mjs";
import { smokeBrowserGrades } from "../smoke-browser.mjs";

const arg = (name) => process.argv.find((value) => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const origin = arg("origin");
assert.ok(origin, "--origin= URL is required");
const out = resolve(arg("out") ?? "reports/piston-removal-2026-10-27/browser-corpus.json");
const baseline = JSON.parse(readFileSync(resolve("reports/piston-removal-2026-10-27/baseline/results.json"), "utf8"));
const selected = arg("language");
const cases = (selected ? [selected] : ["verilog", "bsv", "chisel"]).flatMap((language) =>
  listPracticeProblems("en", language).flatMap((problem) => [
    { language, problemId: problem.id, label: "starter", source: problem.starter.content, expected: false },
    { language, problemId: problem.id, label: "reference", source: referenceSource(problem), expected: true },
  ]));
mkdirSync(dirname(out), { recursive: true });
const results = await smokeBrowserGrades(origin, cases, { testClients: true,
  onResult(result, records) {
    const old = baseline.find((entry) => entry.language === result.language &&
      entry.problemId === result.problemId && entry.variant === result.label);
    assert.ok(old);
    result.baselinePassed = old.passed;
    result.matchesBaseline = result.passed === old.passed;
    writeFileSync(out, JSON.stringify(records, null, 2));
    console.log("BROWSER_GRADE", records.length, `${result.language}/${result.problemId}/${result.label}`, result.ok, result.passed);
  },
});
const failures = results.filter((result) => !result.ok || !result.matchesBaseline);
console.log("BROWSER_CORPUS_COMPLETE", results.length, "failures", failures.length);
assert.equal(failures.length, 0, failures.map((result) => `${result.language}/${result.problemId}/${result.label}: ${result.panel}`).join("\n"));
