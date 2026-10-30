#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { smokeBrowser, smokeBrowserGrades } from "./smoke-browser.mjs";
import { loadPracticeProblem } from "../lib/practice.ts";
import { referenceSource } from "./practice-observation/sources.mjs";
import runtimeManifest from "../lib/chisel-runtime/manifest.json" with { type: "json" };

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const key = process.argv[i].replace(/^--/, "");
  args[key] = key === "grade" ? true : process.argv[++i];
}
if (!args.origin) throw new Error("--origin is required");
const origin = new URL(args.origin).origin;
process.env.LAB_BASE_URL = origin;
const { allExamples, headers } = await import("../tests/lab-helpers.mjs");
const evidence = { origin, startedAt: new Date().toISOString(), deployedSha: null, steps: [] };
const step = (name, ok, detail = {}) => {
  evidence.steps.push({ name, ok, ...detail });
  console.log(`${ok ? "ok" : "FAIL"} ${name}${detail.note ? `: ${detail.note}` : ""}`);
};
async function request(path, init = {}) {
  const response = await fetch(origin + path, { ...init, signal: AbortSignal.timeout(15_000) });
  const text = await response.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  return { status: response.status, body };
}
const post = (body) => request("/api/practice/grade", {
  method: "POST", headers: headers(), body: JSON.stringify(body),
});
try {
  const home = await request("/");
  step("home page answers", home.status === 200 && typeof home.body === "string" && home.body.includes("data-home-demo"));
  const version = await request("/api/version");
  evidence.deployedSha = version.body?.deployed ?? null;
  step("version endpoint answers", version.status === 200 && typeof version.body === "object" &&
    version.body !== null && "deployed" in version.body);
  if (args.sha) step("deployed commit matches", evidence.deployedSha === args.sha, { expected: args.sha, actual: evidence.deployedSha });
  const retired = await request("/api/lab/execute", { method: "POST", headers: headers(), body: "{}" });
  step("server execution route is absent", retired.status === 404, { status: retired.status });
  const jar = runtimeManifest.assets.find((asset) => asset.name === "bootstrap.jar");
  const assetUrl = `${origin}/chisel-runtime/${runtimeManifest.setHash}/${jar.name}`;
  const range = await fetch(assetUrl, { headers: { Range: "bytes=0-3", "Accept-Encoding": "gzip, br" },
    signal: AbortSignal.timeout(15_000) });
  const bytes = Buffer.from(await range.arrayBuffer());
  step("Chisel JAR ranges remain uncompressed", range.status === 206 &&
    range.headers.get("content-encoding") === null &&
    range.headers.get("content-range") === `bytes 0-3/${jar.size}` &&
    range.headers.get("etag") === `"${jar.sha256}"` &&
    bytes.equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])),
  { status: range.status, headers: Object.fromEntries(range.headers) });

  const examples = [["verilog", "module", "half-adder"], ["bsv", "introduction", "cycle-boundary"], ["chisel", "introduction", "generator"]]
    .map(([language, topic, id]) => {
      const example = allExamples().find((entry) => entry.language === language && entry.topic === topic && entry.example.id === id)?.example;
      if (!example) throw new Error(`Missing smoke example: ${language}/${topic}/${id}`);
      return { language, topic, id, example };
    });
  try {
    for (const result of await smokeBrowser(origin, examples, 1_320_000))
      step(`${result.language} browser Run`, result.ok, result);
  } catch (error) {
    step("browser Run completes", false, { note: error instanceof Error ? error.message : String(error) });
  }

  if (args.grade) {
    const cases = [["verilog", "basic-syntax/nibble-swap"], ["bsv", "first-steps/intro-counter"], ["chisel", "introduction/constant-scaler"]]
      .flatMap(([language, problemId]) => {
        const problem = loadPracticeProblem(problemId, "en", language);
        return [
          { language, problemId, label: "starter", source: problem.starter.content, expected: false },
          { language, problemId, label: "reference", source: referenceSource(problem), expected: true },
        ];
      });
    const results = await smokeBrowserGrades(origin, cases);
    for (const result of results) step(`${result.language} browser Submit ${result.label}`, result.ok, result);
    const trace = results.find((result) => result.language === "verilog" && result.label === "reference")?.evidence.gradeCalls[0]?.request;
    if (!trace) throw new Error("No real browser trace available for API boundary smoke");
    for (const [name, payload] of [
      ["source upload", { language: "verilog", problemId: trace.problemId, source: "module d; endmodule" }],
      ["forged verdict", { ...trace, passed: true }],
      ["malformed trace", { ...trace, records: [[0, "PRACTICE_PASS"]] }],
    ]) {
      const response = await post(payload);
      step(`grade API rejects ${name}`, response.status === 400, response);
    }
    const forged = structuredClone(trace);
    forged.records[1][1] = "11111111";
    const wrong = await post(forged);
    step("grade API rejects forged output values", wrong.status === 200 && wrong.body?.passed === false, wrong);
  }
} catch (error) {
  step("smoke completes", false, { note: error instanceof Error ? error.message : String(error) });
} finally {
  evidence.finishedAt = new Date().toISOString();
  evidence.ok = evidence.steps.every((entry) => entry.ok);
  const out = resolve(args.out ?? `.omo/evidence/smoke-${Date.now()}.json`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(evidence, null, 2));
  console.log(`${evidence.ok ? "SMOKE PASSED" : "SMOKE FAILED"}: ${out}`);
  process.exitCode = evidence.ok ? 0 : 1;
}
