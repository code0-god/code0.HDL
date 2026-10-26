#!/usr/bin/env node
/**
 * Real-execution smoke against a running site: the candidate a deploy is about
 * to swap in, or production. No site or executor is started or mocked here; the
 * browser-only Runs use the site's native Workers in headless Chrome; Chisel
 * and grading use /api/lab/execute and /api/practice/grade.
 *
 *   node scripts/smoke-live.mjs --origin https://hdl.code0.ai.kr [--sha <commit>] [--grade] [--out <file.json>]
 *
 * --origin  required; there is no default and localhost is not assumed.
 * --sha     the commit the caller intended to deploy; compared with /api/version.
 * --grade   also grade one reference solution and one wrong answer per HDL.
 * --out     where the evidence JSON goes (default .omo/evidence/smoke-<time>.json).
 *
 * Exit 0 only when every step passed. A backend error, a missing result, or a
 * mismatch is reported as that, never folded into a pass. Requests run one at
 * a time with a timeout and at most one retry on a network error or 429.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { smokeBrowser } from "./smoke-browser.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = parseArgs(process.argv.slice(2));
if (!args.origin) fail("--origin is required (the candidate or production origin); nothing is assumed");
let origin;
try {
  origin = new URL(args.origin).origin;
} catch {
  fail(`--origin ${args.origin} is not a URL`);
}
const TIMEOUT = Number(args.timeout ?? 120_000);
process.env.LAB_BASE_URL = origin;
const { allExamples, combinedOutput, extractWaveform, headers } = await import("../tests/lab-helpers.mjs");

/** One small, finite example per HDL; its example.yaml carries the expected output. */
const EXAMPLES = [
  ["verilog", "module", "half-adder"],
  ["bsv", "introduction", "cycle-boundary"],
  ["chisel", "introduction", "generator"],
];

/** One existing problem per HDL: the starter fails, the canonical correction passes. */
const GRADES = [
  { language: "verilog", problemId: "basic-syntax/nibble-swap", from: "assign swapped = value;", to: "assign swapped = {value[3:0], value[7:4]};" },
  { language: "bsv", problemId: "first-steps/intro-counter", from: "count <= count;", to: "count <= count + 1;" },
  { language: "chisel", problemId: "sequential-circuits/edge-counter", from: "  val rise = io.in\n", to: "  val last = RegNext(io.in, false.B)\n  val rise = io.in && !last\n" },
];
const STARTER_FILE = { verilog: "Main.v", bsv: "Main.bsv", chisel: "Main.scala" };

const evidence = {
  origin,
  startedAt: new Date().toISOString(),
  intendedSha: args.sha ?? null,
  deployedSha: null,
  steps: [],
};
const step = (name, ok, detail = {}) => {
  evidence.steps.push({ name, ok, ...detail });
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail.note ? ` — ${detail.note}` : ""}`);
  return ok;
};

async function request(path, init = {}) {
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT);
    try {
      const response = await fetch(`${origin}${path}`, { ...init, signal: controller.signal });
      clearTimeout(timer);
      if (response.status === 429 && attempt === 1) {
        await new Promise((resolveWait) => setTimeout(resolveWait, 5_000));
        continue;
      }
      const text = await response.text();
      let body = null;
      try {
        body = JSON.parse(text);
      } catch {
        body = text;
      }
      return { status: response.status, body };
    } catch (error) {
      clearTimeout(timer);
      lastError = error;
      if (attempt === 1) await new Promise((resolveWait) => setTimeout(resolveWait, 5_000));
    }
  }
  return { status: 0, body: null, error: String(lastError) };
}

// 1. The site answers and says which commit it is serving.
{
  const home = await request("/");
  step("home page answers", home.status === 200 && typeof home.body === "string" && home.body.includes("data-home-demo"), { status: home.status });
  const version = await request("/api/version");
  evidence.deployedSha = version.body?.deployed ?? null;
  const known = version.status === 200 && typeof version.body?.deployed === "string";
  step("deployed commit is reported", known, { status: version.status, deployed: evidence.deployedSha });
  if (args.sha) step("deployed commit matches the intended one", known && evidence.deployedSha === args.sha, { intended: args.sha, deployed: evidence.deployedSha });
}

// 2. Browser-only HDLs must reject server execution and run in real Workers.
const browserCases = [];
for (const [language, topic, id] of EXAMPLES) {
  const example = allExamples().find((entry) => entry.language === language && entry.topic === topic && entry.example.id === id)?.example;
  if (!example) {
    step(`${language}/${topic}#${id} example exists`, false);
    continue;
  }
  const { status, body } = await request("/api/lab/execute", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ language: "lab", toolchain: language, files: [{ name: "main.sh", content: example.command }, ...example.files] }),
  });
  if (language === "verilog" || language === "bsv") {
    step(`${language} public API requires browser execution`, status === 400 && body?.error === "browser_execution_required", {
      status, error: body?.error ?? null,
    });
    browserCases.push({ language, topic, id, example });
    continue;
  }
  const run = body?.run;
  const backendError = status !== 200 || !run;
  const exited = run?.code === 0 && !run?.signal;
  const stdout = run?.stdout ?? "";
  const expectedOut = example.expect?.stdout ? new RegExp(example.expect.stdout).test(stdout) : true;
  const waveformOk = example.waveform ? extractWaveform(stdout)?.toString("utf8").includes("$enddefinitions") === true : true;
  step(`${language}/${topic}#${id} executes with the expected output`, !backendError && exited && expectedOut && waveformOk, {
    status,
    backendError: backendError ? (body?.message ?? body?.error ?? "no run result") : null,
    exit: run?.code ?? null,
    expectedOutput: expectedOut,
    waveform: example.waveform ? waveformOk : "not declared",
    tail: combinedOutput(run).trim().split("\n").slice(-2),
  });
}
try {
  for (const result of await smokeBrowser(origin, browserCases, TIMEOUT)) {
    step(`${result.language}/${result.topic}#${result.id} executes with the expected output`, result.ok, result);
  }
} catch (error) {
  step("browser execution smoke completes", false, { note: error instanceof Error ? error.message : String(error) });
}

// 3. Grading distinguishes a failed answer from a backend fault.
if (args.grade) {
  for (const grade of GRADES) {
    const starter = readFileSync(join(ROOT, "practice", grade.language, grade.problemId, "starter", STARTER_FILE[grade.language]), "utf-8");
    const correction = starter.replace(grade.from, grade.to);
    if (correction === starter) {
      step(`${grade.language}/${grade.problemId} canonical edit applies`, false);
      continue;
    }
    for (const [label, source, expected] of [["starter is not passed", starter, false], ["reference passes", correction, true]]) {
      const { status, body } = await request("/api/practice/grade", {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({ problemId: grade.problemId, language: grade.language, source }),
      });
      const verdict = status === 200 && typeof body?.passed === "boolean";
      step(`${grade.language}/${grade.problemId} ${label}`, verdict && body.passed === expected, {
        status,
        backendError: verdict ? null : (body?.message ?? body?.error ?? "no verdict"),
        passed: verdict ? body.passed : null,
        compileStderr: verdict ? (body.compileStderr ?? "").split("\n").slice(0, 2) : undefined,
      });
    }
  }
}

evidence.finishedAt = new Date().toISOString();
evidence.ok = evidence.steps.every((entry) => entry.ok);
const out = args.out ?? join(ROOT, ".omo", "evidence", `smoke-${evidence.startedAt.replace(/[:.]/g, "-")}.json`);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(evidence, null, 2));
console.log(`${evidence.ok ? "SMOKE PASSED" : "SMOKE FAILED"} against ${origin} (deployed ${evidence.deployedSha ?? "unknown"}); evidence: ${out}`);
process.exit(evidence.ok ? 0 : 1);

function parseArgs(argv) {
  const parsed = {};
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    if (!argument.startsWith("--")) fail(`unexpected argument ${argument}`);
    const key = argument.slice(2);
    if (key === "grade") parsed.grade = true;
    else parsed[key] = argv[++index];
  }
  return parsed;
}

function fail(message) {
  console.error(`smoke-live: ${message}`);
  process.exit(2);
}
