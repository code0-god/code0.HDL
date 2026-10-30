import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { BASE, headers } from "./lab-helpers.mjs";

const expected = JSON.parse(readFileSync("practice/verilog/basic-syntax/nibble-swap/grader/expected.json", "utf8"));
const valid = () => ({ version: 1, revision: expected.revision, language: "verilog", locale: "en",
  problemId: "basic-syntax/nibble-swap", complete: true,
  records: expected.records.map((row) => [row.id, row.values.join(",")]) });
const post = (body, extra = {}) => fetch(`${BASE}/api/practice/grade`, {
  method: "POST", headers: { ...headers(), ...extra },
  body: typeof body === "string" ? body : JSON.stringify(body), signal: AbortSignal.timeout(15_000),
});

test("grade API compares a valid trace without source or execution", async () => {
  const response = await post(valid());
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { passed: true, stdout: "", stderr: "", compileStderr: "" });
});

test("grade API rejects wrong but well-formed observations", async () => {
  const request = valid();
  request.records[1][1] = "11111111";
  const response = await post(request);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).passed, false);
});

for (const [label, body] of [
  ["source upload", () => ({ language: "verilog", problemId: valid().problemId, source: "module dut; endmodule" })],
  ["forged verdict", () => ({ ...valid(), passed: true })],
  ["invalid bits", () => ({ ...valid(), records: [[0, "PRACTICE_PASS"]] })],
  ["missing completion", () => ({ ...valid(), complete: false })],
  ["empty observations", () => ({ ...valid(), records: [] })],
  ["malformed JSON", () => "{"],
]) test(`grade API rejects ${label}`, async () => {
  assert.equal((await post(body())).status, 400);
});

test("grade API rejects stale plans and unknown problem paths", async () => {
  assert.equal((await post({ ...valid(), revision: "0".repeat(64) })).status, 409);
  assert.equal((await post({ ...valid(), problemId: "unknown/problem" })).status, 400);
  assert.equal((await post({ ...valid(), problemId: "../../grader" })).status, 400);
});

test("grade API enforces origin and bounded request body", async () => {
  assert.equal((await post(valid(), { Origin: "https://untrusted.example" })).status, 403);
  assert.equal((await post("x".repeat(1024 * 1024 + 1))).status, 413);
});

test("grade API rate budget cannot be reset by a forged forwarding prefix", async () => {
  const responses = [];
  for (let i = 0; i < 13; i++)
    responses.push(await post({}, { "x-forwarded-for": `198.51.100.${i}, 203.0.113.179` }));
  assert.deepEqual(responses.slice(0, 12).map((response) => response.status), Array(12).fill(400));
  assert.equal(responses[12].status, 429);
  assert.ok(Number(responses[12].headers.get("retry-after")) > 0);
});

test("observation endpoint exposes only a generated public plan", async () => {
  const response = await fetch(`${BASE}/api/practice/observation?language=verilog&problemId=basic-syntax%2Fnibble-swap`);
  assert.equal(response.status, 200);
  const plan = await response.json();
  assert.equal(plan.revision, expected.revision);
  assert.doesNotMatch(JSON.stringify(plan), /Reference\.v|CODE0_PRIVATE_EXPECTED|PRACTICE_PASS/);
  assert.equal((await fetch(`${BASE}/api/lab/execute`, { method: "POST" })).status, 404);
});
