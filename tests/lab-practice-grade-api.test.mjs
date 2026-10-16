import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, resolve } from "node:path";
import { test, after, before } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 3500 + Math.floor(Math.random() * 400);
const BASE = `http://127.0.0.1:${PORT}`;
const ALLOWED_ORIGIN = "https://blog.example.com";
const STARTER = readFileSync(resolve(ROOT, "practice/bsv/types/bit-width/starter/Main.bsv"), "utf-8");
const DUT_TOP = "mkPracticeDut";
const SAFE_DUT_VERILOG =
  "`ifdef BSV_NO_INITIAL_BLOCKS\n`else\n`endif\nmodule mkPracticeDut(CLK, RST_N); input CLK; input RST_N;\nendmodule\n";
const DUT_VERILOG = SAFE_DUT_VERILOG.replace(
  "endmodule",
  '// synopsys translate_off\nalways @(*) $display("simulation assertion");\n// synopsys translate_on\nendmodule'
);
const DUT_BASE64 = Buffer.from(DUT_VERILOG).toString("base64");
const DUT_FRAME = `---BEGIN DUT VERILOG---\n${DUT_TOP}.v\n${Buffer.byteLength(DUT_VERILOG)}\n${DUT_BASE64}\n---END DUT VERILOG---\n`;
const MIB = 1024 * 1024;

let app;
let publicPiston;
let gradingPiston;
let publicPistonBase;
let gradingPistonBase;
let requestNumber = 0;
let malformedNextPistonResponse = false;
let unreadableNextPistonErrorResponse = false;
let heldPistonRequestCount = 0;
let resolveHeldPistonRequests;
const heldPistonRequests = [];
const pistonPayloads = [];
const publicPistonPayloads = [];
const gradingPistonPayloads = [];
const pistonResults = [];

function sendJson(response, body) {
  response.writeHead(200, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}

function isPhaseOnePayload(payload) {
  return (
    payload?.files?.[0]?.name === "main.sh" &&
    payload.files.some(({ name }) => ["Main.bsv", "Dut.v", "Main.scala"].includes(name)) &&
    payload.files.every(({ name }) => name !== "TrustedTestbench.v")
  );
}

function phaseOneResult(stdout = DUT_FRAME, stderr = "") {
  return {
    phase: "one",
    compile: { stderr: "" },
    run: { code: 0, stdout, stderr },
  };
}

function nextPistonResult(payload) {
  if (isPhaseOnePayload(payload)) {
    if (pistonResults[0]?.phase === "one") return pistonResults.shift();
    return { compile: { stderr: "" }, run: { code: 0, stdout: DUT_FRAME, stderr: "" } };
  }
  return (
    pistonResults.shift() ?? {
      compile: { stderr: "" },
      run: { code: 0, stdout: "", stderr: "" },
    }
  );
}

function waitForHeldPistonRequests(count, timeoutMs = 5_000) {
  heldPistonRequestCount = count;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      heldPistonRequestCount = 0;
      resolveHeldPistonRequests = undefined;
      reject(new Error(`Piston request was not held within ${timeoutMs}ms`));
    }, timeoutMs);
    resolveHeldPistonRequests = () => {
      clearTimeout(timeout);
      resolve();
    };
  });
}

function waitForHeldPistonRequest(timeoutMs = 5_000) {
  return waitForHeldPistonRequests(1, timeoutMs);
}

function releaseHeldPistonRequests() {
  const pending = heldPistonRequests.splice(0);
  heldPistonRequestCount = 0;
  for (const releaseRequest of pending) releaseRequest(nextPistonResult());
}

async function readRequest(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString("utf-8"));
}

async function waitForServer(timeoutMs = 90_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(BASE, { signal: AbortSignal.timeout(5_000) });
      if (response.ok) return;
    } catch (error) {
      if (!(error instanceof Error)) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`server did not come up on ${BASE}`);
}

function headers(forwardedFor) {
  requestNumber += 1;
  return {
    "Content-Type": "application/json",
    origin: BASE,
    "x-forwarded-for": forwardedFor ?? `10.24.0.${requestNumber}`,
  };
}

async function grade(body, forwardedFor) {
  return fetch(`${BASE}/api/practice/grade`, {
    method: "POST",
    headers: headers(forwardedFor),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
}

async function executeLab(body, forwardedFor) {
  return fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: headers(forwardedFor),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
}

async function executeInvalidJson(origin, forwarded = {}) {
  return fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: { ...headers(), ...forwarded, origin },
    body: "not json",
  });
}

before(async () => {
  publicPiston = createServer(async (request, response) => {
    const payload = await readRequest(request);
    pistonPayloads.push(payload);
    publicPistonPayloads.push(payload);

    if (heldPistonRequests.length < heldPistonRequestCount) {
      heldPistonRequests.push((result) => sendJson(response, result));
      if (heldPistonRequests.length === heldPistonRequestCount) {
        resolveHeldPistonRequests?.();
        resolveHeldPistonRequests = undefined;
      }
      return;
    }

    if (unreadableNextPistonErrorResponse) {
      unreadableNextPistonErrorResponse = false;
      response.writeHead(500, { "Content-Type": "text/plain", "Content-Encoding": "gzip" });
      response.end("not gzip");
      return;
    }

    if (malformedNextPistonResponse) {
      malformedNextPistonResponse = false;
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end("{");
      return;
    }

    sendJson(response, nextPistonResult(payload));
  });
  gradingPiston = createServer(async (request, response) => {
    const payload = await readRequest(request);
    pistonPayloads.push(payload);
    gradingPistonPayloads.push(payload);
    sendJson(response, pistonResults.shift() ?? { compile: { stderr: "" }, run: { code: 0, stdout: "", stderr: "" } });
  });
  await new Promise((resolve) => publicPiston.listen(0, "127.0.0.1", resolve));
  const address = publicPiston.address();
  if (!address || typeof address === "string") throw new Error("Piston did not bind a TCP port");
  publicPistonBase = `http://127.0.0.1:${address.port}`;
  await new Promise((resolve) => gradingPiston.listen(0, "127.0.0.1", resolve));
  const gradingAddress = gradingPiston.address();
  if (!gradingAddress || typeof gradingAddress === "string") throw new Error("grading Piston did not bind a TCP port");
  gradingPistonBase = `http://127.0.0.1:${gradingAddress.port}`;

  const pistonEnvironment = { PISTON_PUBLIC_URL: publicPistonBase, PISTON_GRADING_URL: gradingPistonBase };
  execFileSync("npx", ["next", "build"], { cwd: ROOT, stdio: "inherit", env: { ...process.env, ...pistonEnvironment, LAB_ALLOWED_ORIGINS: ALLOWED_ORIGIN } });
  app = spawn("npx", ["next", "start", "-p", String(PORT)], {
    cwd: ROOT,
    stdio: "ignore",
    env: {
      ...process.env,
      ...pistonEnvironment,
      PISTON_MAX_CONCURRENT_JOBS: "8",
      TRUSTED_PROXY_HOPS: "1",
      LAB_ALLOWED_ORIGINS: ALLOWED_ORIGIN,
    },
  });
  await waitForServer();
}, { timeout: 300_000 });

after(async () => {
  if (app && app.exitCode === null && app.signalCode === null) {
    const exited = once(app, "exit");
    app.kill("SIGTERM");
    await exited;
  }
  if (publicPiston) {
    await new Promise((resolveClose) => publicPiston.close(resolveClose));
  }
  if (gradingPiston) {
    await new Promise((resolveClose) => gradingPiston.close(resolveClose));
  }
});

test("same host with the wrong scheme is rejected", async () => {
  const response = await executeInvalidJson(BASE.replace("http://", "https://"));

  assert.equal(response.status, 403);
  assert.equal((await response.json()).error, "origin_not_allowed");
});

test("same origin uses the trusted forwarded scheme and host", async () => {
  const origin = "https://lab.example.com";
  const response = await executeInvalidJson(origin, {
    "x-forwarded-proto": "http, https",
    "x-forwarded-host": "attacker.example, lab.example.com",
  });

  assert.equal(response.status, 400);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
});

test("explicit allowed origin remains accepted", async () => {
  const response = await executeInvalidJson(ALLOWED_ORIGIN);

  assert.equal(response.status, 400);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), ALLOWED_ORIGIN);
});

test("malformed successful Piston JSON returns backend error with CORS", async () => {
  malformedNextPistonResponse = true;

  const response = await executeLab({
    language: "lab",
    files: [{ name: "main.sh", content: "true" }],
  });

  assert.equal(response.status, 502);
  assert.equal((await response.json()).error, "execution_backend_error");
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), BASE);
});

test("unreadable non-OK Piston body returns backend error with CORS", async () => {
  unreadableNextPistonErrorResponse = true;

  const response = await executeLab({
    language: "lab",
    files: [{ name: "main.sh", content: "true" }],
  });

  assert.equal(response.status, 502);
  assert.equal((await response.json()).error, "execution_backend_error");
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), BASE);
});

test("grade accepts only a non-empty known problemId and source", async () => {
  const beforePayloads = pistonPayloads.length;
  const extraKey = await grade({
    problemId: "types/bit-width",
    source: "package Main; endpackage",
    command: "echo client-controlled",
  });
  const emptySource = await grade({ problemId: "types/bit-width", source: " \n" });
  const oversized = await grade({
    problemId: "types/bit-width",
    source: "x".repeat(256 * 1024 + 1),
  });
  const unknown = await grade({ problemId: "unknown/problem", source: "package Main; endpackage" });

  assert.equal(extraKey.status, 400);
  assert.equal(emptySource.status, 400);
  assert.equal(oversized.status, 400);
  assert.equal(unknown.status, 400);
  assert.equal(pistonPayloads.length, beforePayloads);
});

test("grade rejects UTF-8 source above the declared byte cap", async () => {
  // Given: source whose UTF-16 length is below the cap but UTF-8 length is above it
  const source = "한".repeat(Math.floor((256 * 1024) / Buffer.byteLength("한")) + 1);
  const beforePayloads = pistonPayloads.length;
  assert(source.length < 256 * 1024);
  assert(Buffer.byteLength(source) > 256 * 1024);

  // When: grading that source
  const response = await grade({ problemId: "types/bit-width", source });

  // Then: it is rejected before Piston execution
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "invalid grade request");
  assert.equal(pistonPayloads.length, beforePayloads);
});

test("grade isolates learner Verilog from trusted grading files and strips an exact pass marker", async () => {
  const beforePublicPayloads = publicPistonPayloads.length;
  const beforeGradingPayloads = gradingPistonPayloads.length;
  pistonResults.push({
    compile: { stderr: "compile warning" },
    run: { code: 0, stdout: "learner output\nPRACTICE_PASS\n", stderr: "run warning" },
  });

  const response = await grade({
    problemId: "types/bit-width",
    source: STARTER,
  });
  const verdict = await response.json();
  const [compilePayload, gradePayload] = pistonPayloads.slice(-2);
  const publicPayloads = publicPistonPayloads.slice(beforePublicPayloads);
  const gradingPayloads = gradingPistonPayloads.slice(beforeGradingPayloads);

  assert.equal(response.status, 200);
  assert.deepEqual(verdict, {
    passed: true,
    stdout: "learner output\n",
    stderr: "run warning",
    compileStderr: "compile warning",
  });
  assert.equal(compilePayload.language, "lab");
  assert.equal(compilePayload.version, "*");
  assert.equal(compilePayload.stdin, "");
  assert.equal(compilePayload.compile_memory_limit, 256 * MIB);
  assert.equal(compilePayload.run_memory_limit, 512 * MIB);
  assert.deepEqual(
    compilePayload.files.map((file) => file.name),
    ["main.sh", "Main.bsv", "PracticeDut.bsv"]
  );
  assert.equal(compilePayload.files[1].content, STARTER);
  assert.match(compilePayload.files[0].content, /-remove-dollar.*-g mkPracticeDut PracticeDut\.bsv/);
  assert.doesNotMatch(compilePayload.files[0].content, /mkTestbench|Testbench\.bsv/);
  assert.equal(compilePayload.files.some((file) => /Testbench/.test(file.content)), false);
  assert.deepEqual(publicPayloads, [compilePayload]);
  assert.equal(
    publicPayloads.some((payload) => payload.files.some((file) => file.name === "TrustedTestbench.v" || /PRACTICE_PASS/.test(file.content))),
    false,
    "hidden testbench reached public Piston"
  );
  assert.deepEqual(
    gradePayload.files.map((file) => file.name),
    ["main.sh", "TrustedTestbench.v", "mkPracticeDut.v"]
  );
  assert.equal(gradePayload.compile_memory_limit, 256 * MIB);
  assert.equal(gradePayload.run_memory_limit, 512 * MIB);
  assert.equal(gradePayload.files.some((file) => file.name === "Main.bsv"), false);
  assert.equal(gradePayload.files[2].content, SAFE_DUT_VERILOG);
  assert.match(gradePayload.files[0].content, /mv -- TrustedTestbench\.v mkTestbench\.v/);
  assert.match(gradePayload.files[0].content, /bsc -verilog -e mkTestbench -vsim iverilog/);
  assert.match(gradePayload.files[0].content, /rm -f -- main\.sh mkTestbench\.v 'mkPracticeDut\.v'/);
  assert.match(gradePayload.files[1].content, /PRACTICE_PASS/);
  assert.equal(gradePayload.files.some((file) => /\.bsv$|\.bo$/.test(file.name)), false);
  assert.deepEqual(gradingPayloads, [gradePayload]);
});

test("grade passes only a successful run with a standalone marker", async () => {
  pistonResults.push({
    compile: { stderr: "" },
    run: { code: 0, stdout: "not PRACTICE_PASS by itself\n", stderr: "" },
  });
  const inlineMarker = await grade({
    problemId: "types/bit-width",
    source: STARTER,
  });

  pistonResults.push({
    compile: { stderr: "" },
    run: { code: 1, stdout: "PRACTICE_PASS\n", stderr: "failed" },
  });
  const failedRun = await grade({
    problemId: "types/bit-width",
    source: STARTER,
  });

  pistonResults.push({
    compile: { stderr: "" },
    run: { code: 0, stdout: "PRACTICE_PASS\nPRACTICE_PASS\n", stderr: "" },
  });
  const duplicateMarker = await grade({
    problemId: "types/bit-width",
    source: STARTER,
  });

  assert.equal((await inlineMarker.json()).passed, false);
  assert.deepEqual(await failedRun.json(), {
    passed: false,
    stdout: "",
    stderr: "failed",
    compileStderr: "",
  });
  assert.deepEqual(await duplicateMarker.json(), {
    passed: false,
    stdout: "",
    stderr: "",
    compileStderr: "",
  });
});

test("grade treats null Piston code as failed run", async () => {
  pistonResults.push({
    compile: { stderr: "" },
    run: { code: null, signal: "SIGKILL", stdout: "timed out\n", stderr: "signal stop" },
  });

  const response = await grade({
    problemId: "types/bit-width",
    source: STARTER,
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    passed: false,
    stdout: "timed out\n",
    stderr: "signal stop",
    compileStderr: "",
  });
});

test("grade rejects learner source that can disclose files or forge the pass signal before Piston", async () => {
  const beforePayloads = pistonPayloads.length;
  const fileDisclosure = STARTER.replace(
    "function Bit#(8) zeroExtendNibble(Bit#(4) value);",
    'import "BVI" module mkLeak(Empty);\nendmodule\n\nfunction Bit#(8) zeroExtendNibble(Bit#(4) value);'
  );
  const forgedMarker = STARTER.replace(
    "function Bit#(8) zeroExtendNibble(Bit#(4) value);",
    'function Bit#(8) zeroExtendNibble(Bit#(4) value);\n  $display("PRACTICE_PASS");\n  $finish(0);'
  );

  const disclosureResponse = await grade({ problemId: "types/bit-width", source: fileDisclosure });
  const markerResponse = await grade({ problemId: "types/bit-width", source: forgedMarker });

  assert.equal(disclosureResponse.status, 400);
  assert.equal((await disclosureResponse.json()).error, "invalid practice source");
  assert.equal(markerResponse.status, 400);
  assert.equal((await markerResponse.json()).error, "invalid practice source");
  assert.equal(pistonPayloads.length, beforePayloads);
});

test("grade preserves only learner prefix and rejects a changed server-owned suffix", async () => {
  const beforePayloads = pistonPayloads.length;
  const correction = STARTER.replace("return { value, 4'b0000 };", "return zeroExtend(value);");
  pistonResults.push({
    compile: { stderr: "" },
    run: { code: 0, stdout: "PRACTICE_PASS\n", stderr: "" },
  });

  const correctionResponse = await grade({ problemId: "types/bit-width", source: correction });
  const changedSuffix = await grade({
    problemId: "types/bit-width",
    source: STARTER.replace("$finish(0);", "$finish(1);"),
  });
  const [compilePayload, gradePayload] = pistonPayloads.slice(beforePayloads);

  assert.equal((await correctionResponse.json()).passed, true);
  assert.equal(changedSuffix.status, 400);
  assert.equal((await changedSuffix.json()).error, "invalid practice source");
  assert.equal(compilePayload.files[1].content, correction);
  assert.equal(gradePayload.files.some((file) => file.name === "Main.bsv"), false);
  assert.equal(pistonPayloads.length, beforePayloads + 2);
});

test("grade treats malformed or truncated phase-one artifacts as a backend error", async () => {
  const beforePayloads = pistonPayloads.length;
  for (const stdout of ["---BEGIN DUT VERILOG---\nmkPracticeDut.v\n3\nYWJj\n", "---BEGIN DUT VERILOG---\nmkPracticeDut.v\n3\nnot base64!\n---END DUT VERILOG---\n"]) {
    pistonResults.push(phaseOneResult(stdout));
    const response = await grade({ problemId: "types/bit-width", source: STARTER });

    assert.equal(response.status, 502);
    assert.equal((await response.json()).error, "execution_backend_error");
  }
  assert.equal(pistonPayloads.length, beforePayloads + 2);
});

test("grade rejects unsafe generated Verilog before a hidden job exists", async () => {
  const beforePayloads = pistonPayloads.length;
  for (const source of [
    "module mkPracticeDut; initial begin $display(\"PRACTICE_PASS\"); $finish; end endmodule\n",
    "`include \"secret.v\"\nmodule mkPracticeDut; endmodule\n",
    "module mkPracticeDut; wire value; assign value = other.value; endmodule\n",
  ]) {
    const encoded = Buffer.from(source).toString("base64");
    pistonResults.push(phaseOneResult(`---BEGIN DUT VERILOG---\nmkPracticeDut.v\n${Buffer.byteLength(source)}\n${encoded}\n---END DUT VERILOG---\n`));
    const response = await grade({ problemId: "types/bit-width", source: STARTER });
    assert.equal(response.status, 502);
    assert.equal((await response.json()).error, "execution_backend_error");
  }
  assert.equal(pistonPayloads.length, beforePayloads + 3);
});

test("grade reports phase-one compile failures without invoking the hidden grader", async () => {
  const beforePayloads = pistonPayloads.length;
  pistonResults.push({
    phase: "one",
    compile: { stderr: "" },
    run: { code: 1, stdout: "", stderr: "Main.bsv:4: type error" },
  });

  const response = await grade({ problemId: "types/bit-width", source: STARTER });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    passed: false,
    stdout: "",
    stderr: "",
    compileStderr: "Main.bsv:4: type error",
  });
  assert.equal(pistonPayloads.length, beforePayloads + 1);
});

test("grade validation completes before execution slot acquisition", async () => {
  const held = waitForHeldPistonRequests(8);
  const labRequests = Array.from({ length: 8 }, (_, index) =>
    executeLab(
      { language: "lab", files: [{ name: "main.sh", content: "true" }] },
      `198.51.100.${index + 1}`
    )
  );
  let invalidGradeResponse;
  let labResponses;
  try {
    await held;
    invalidGradeResponse = await grade({
      problemId: "unknown/problem",
      source: "package Main; endpackage",
    });
  } finally {
    releaseHeldPistonRequests();
    labResponses = await Promise.all(labRequests);
  }

  assert.equal(invalidGradeResponse.status, 400);
  assert.equal((await invalidGradeResponse.json()).error, "unknown practice problem");
  for (const labResponse of labResponses) assert.equal(labResponse.status, 200);
});

test("a client cannot hold a grade and lab execution slot concurrently", async () => {
  // Given: one active lab job from a client
  const client = "198.51.100.20";
  const held = waitForHeldPistonRequest();
  const labRequest = executeLab({
    language: "lab",
    files: [{ name: "main.sh", content: "true" }],
  }, client);
  let gradeResponse;
  let labResponse;
  try {
    await held;
    gradeResponse = await grade({
      problemId: "types/bit-width",
      source: STARTER,
    }, client);
  } finally {
    releaseHeldPistonRequests();
    labResponse = await labRequest;
  }

  assert.equal(gradeResponse.status, 503);
  assert.equal((await gradeResponse.json()).error, "client_busy");
  assert.equal(gradeResponse.headers.get("Access-Control-Allow-Origin"), BASE);
  assert.equal(labResponse.status, 200);
});

test("different clients can use separate execution slots before global saturation", async () => {
  // Given: one active lab job from a client
  const held = waitForHeldPistonRequest();
  const labRequest = executeLab(
    { language: "lab", files: [{ name: "main.sh", content: "true" }] },
    "198.51.100.21"
  );
  let gradeResponse;
  let labResponse;
  try {
    await held;

    // When: a different client starts a grade execution
    gradeResponse = await grade(
      { problemId: "types/bit-width", source: STARTER },
      "198.51.100.22"
    );
  } finally {
    releaseHeldPistonRequests();
    labResponse = await labRequest;
  }

  // Then: the second client receives an execution slot
  assert.equal(gradeResponse.status, 200);
  assert.equal(labResponse.status, 200);
});

const VERILOG_ID = "module/carry-out";
const VERILOG_STARTER = readFileSync(resolve(ROOT, `practice/verilog/${VERILOG_ID}/starter/Main.v`), "utf-8");
const VERILOG_MARKER = "// ---- public testbench: read-only below this line ----";
const CHISEL_ID = "data-types/carry-adder";
const CHISEL_STARTER = readFileSync(resolve(ROOT, `practice/chisel/${CHISEL_ID}/starter/Main.scala`), "utf-8");

function hdlFrame(source) {
  const encoded = Buffer.from(source).toString("base64");
  return `---BEGIN DUT VERILOG---\nDut.v\n${Buffer.byteLength(source)}\n${encoded}\n---END DUT VERILOG---\n`;
}

test("Verilog grading sends only the design above the public testbench and grades it with the trusted bench", async () => {
  const beforePublic = publicPistonPayloads.length;
  const beforeGrading = gradingPistonPayloads.length;
  const design = "module adder4(input [3:0] a, input [3:0] b, output [4:0] sum);\n  assign sum = a + b;\nendmodule\n";
  pistonResults.push(phaseOneResult(hdlFrame(design)));
  pistonResults.push({ compile: { stderr: "" }, run: { code: 0, stdout: "PRACTICE_PASS\n", stderr: "" } });

  const response = await grade({ problemId: VERILOG_ID, language: "verilog", source: VERILOG_STARTER });
  const verdict = await response.json();
  const [compilePayload] = publicPistonPayloads.slice(beforePublic);
  const [gradePayload] = gradingPistonPayloads.slice(beforeGrading);

  assert.equal(response.status, 200);
  assert.equal(verdict.passed, true);
  assert.deepEqual(compilePayload.files.map((file) => file.name), ["main.sh", "Dut.v"]);
  assert.equal(compilePayload.files[1].content, VERILOG_STARTER.slice(0, VERILOG_STARTER.indexOf(VERILOG_MARKER)));
  assert.doesNotMatch(compilePayload.files[1].content, /module tb\b|\$display/);
  assert.equal(compilePayload.run_memory_limit, 256 * MIB);
  assert.match(compilePayload.files[0].content, /iverilog -g2012 -o dut\.check -s adder4 Dut\.v/);
  assert.deepEqual(gradePayload.files.map((file) => file.name), ["main.sh", "TrustedTestbench.v", "Dut.v"]);
  assert.equal(gradePayload.files[2].content, design);
  assert.match(gradePayload.files[0].content, /iverilog -g2012 -s practice_tb -o sim\.out TrustedTestbench\.v Dut\.v/);
  assert.match(gradePayload.files[1].content, /module practice_tb/);
  assert.equal(publicPistonPayloads.slice(beforePublic).some((payload) => payload.files.some((file) => file.name === "TrustedTestbench.v")), false);
});

test("Chisel grading elaborates the graded class on the public executor and grades only firtool Verilog", async () => {
  const beforePublic = publicPistonPayloads.length;
  const beforeGrading = gradingPistonPayloads.length;
  const lowered = "module CarryAdder(\n  input clock, reset,\n  input [3:0] io_a, io_b,\n  output [4:0] io_sum\n);\n  assign io_sum = {1'h0, io_a} + {1'h0, io_b};\nendmodule\n";
  pistonResults.push(phaseOneResult(hdlFrame(lowered)));
  pistonResults.push({ compile: { stderr: "" }, run: { code: 1, stdout: "case 1 + 15: expected 16, got 0\n", stderr: "" } });

  const response = await grade({ problemId: CHISEL_ID, language: "chisel", source: CHISEL_STARTER });
  const verdict = await response.json();
  const [compilePayload] = publicPistonPayloads.slice(beforePublic);
  const [gradePayload] = gradingPistonPayloads.slice(beforeGrading);

  assert.equal(response.status, 200);
  assert.equal(verdict.passed, false);
  assert.deepEqual(compilePayload.files.map((file) => file.name), ["main.sh", "Main.scala", "PracticeEmit.scala"]);
  assert.equal(compilePayload.files[1].content, CHISEL_STARTER);
  assert.match(compilePayload.files[2].content, /emitCHIRRTL\(new CarryAdder\)/);
  assert.match(compilePayload.files[0].content, /firtool .*--default-layer-specialization=disable/);
  assert.equal(compilePayload.run_memory_limit, 704 * MIB);
  assert.deepEqual(gradePayload.files.map((file) => file.name), ["main.sh", "TrustedTestbench.v", "Dut.v"]);
  assert.equal(gradePayload.files[2].content, lowered);
  assert.equal(gradePayload.files.some((file) => /\.scala$/.test(file.name)), false);
});

test("Verilog and Chisel grading reject unsafe sources and artifacts before a hidden job exists", async () => {
  const before = pistonPayloads.length;
  const changedBench = VERILOG_STARTER.replace("$finish;", "$display(\"PRACTICE_PASS\"); $finish;");
  for (const body of [
    { problemId: VERILOG_ID, language: "verilog", source: changedBench },
    { problemId: VERILOG_ID, language: "verilog", source: VERILOG_STARTER.replace("module adder4", "module practice_tb; endmodule\nmodule adder4") },
    { problemId: CHISEL_ID, language: "chisel", source: `${CHISEL_STARTER}\nobject PracticeEmit\n` },
    { problemId: CHISEL_ID, language: "verilog", source: VERILOG_STARTER },
  ]) {
    const response = await grade(body);
    assert.equal(response.status, 400, JSON.stringify(body).slice(0, 80));
  }
  assert.equal(pistonPayloads.length, before);

  for (const artifact of [
    "module CarryAdder; initial $display(\"PRACTICE_PASS\"); endmodule\n",
    "module CarryAdder; endmodule\nmodule practice_tb; endmodule\n",
    "module Other; endmodule\n",
    "`define X 1\nmodule CarryAdder; endmodule\n",
  ]) {
    pistonResults.push(phaseOneResult(hdlFrame(artifact)));
    const response = await grade({ problemId: CHISEL_ID, language: "chisel", source: CHISEL_STARTER });
    assert.equal(response.status, 502);
    assert.equal((await response.json()).error, "execution_backend_error");
  }
  assert.equal(pistonPayloads.length, before + 4);
});
