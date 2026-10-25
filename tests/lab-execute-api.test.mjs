/**
 * Verifies /api/lab/execute route structure, origin allowlist, and saturation reject.
 * Runs against a Next.js server it starts itself and a mock public Piston
 * endpoint: an API contract check, not a check that production executes
 * anything. The live smoke is scripts/smoke-live.mjs.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { createConnection } from "node:net";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let PORT = 0;
let BASE = "";
const MAX_CONCURRENT_JOBS = 8;
const MIB = 1024 * 1024;

let server;
let piston;
let pistonBase;
let heldPistonRequestCount = 0;
let resolveHeldPistonRequests;
const heldPistonRequests = [];
const pistonPayloads = [];

function sendPistonJson(response) {
  response.writeHead(200, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ compile: null, run: { code: 0, stdout: "", stderr: "" } }));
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

function releaseHeldPistonRequests() {
  const pending = heldPistonRequests.splice(0);
  heldPistonRequestCount = 0;
  for (const response of pending) sendPistonJson(response);
}

async function readPistonRequest(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString("utf-8"));
}

async function reservePort() {
  const reservation = createServer();
  await new Promise((resolve) => reservation.listen(0, "127.0.0.1", resolve));
  const address = reservation.address();
  if (!address || typeof address === "string") throw new Error("Port reservation failed");
  await new Promise((resolveClose) => reservation.close(resolveClose));
  return address.port;
}

function waitForNextReady(child, timeoutMs = 90_000) {
  return new Promise((resolveReady, rejectReady) => {
    let output = "";
    const timeout = setTimeout(() => {
      cleanup();
      rejectReady(new Error(`Next.js did not become ready within ${timeoutMs}ms\n${output}`));
    }, timeoutMs);
    const onData = (chunk) => {
      output += chunk.toString("utf8");
      if (/Ready in|✓ Ready/.test(output)) {
        cleanup();
        resolveReady();
      }
    };
    const onExit = (code, signal) => {
      cleanup();
      rejectReady(new Error(`Next.js exited before ready (${code ?? signal})\n${output}`));
    };
    const cleanup = () => {
      clearTimeout(timeout);
      child.stdout?.off("data", onData);
      child.stderr?.off("data", onData);
      child.off("exit", onExit);
    };
    child.stdout?.on("data", onData);
    child.stderr?.on("data", onData);
    child.once("exit", onExit);
  });
}

function openIncompleteRequest(index, body = Buffer.from("{")) {
  return new Promise((resolveSocket, reject) => {
    const socket = createConnection({ host: "127.0.0.1", port: PORT });
    socket.on("error", reject);
    socket.setTimeout(8_000, () => socket.destroy());
    socket.once("connect", () => {
      const prefix = [
          "POST /api/lab/execute HTTP/1.1",
          `Host: 127.0.0.1:${PORT}`,
          `Origin: http://127.0.0.1:${PORT}`,
          "Content-Type: application/json",
          `x-forwarded-for: 10.90.0.${index + 1}`,
          "Transfer-Encoding: chunked",
          "Connection: keep-alive",
          "",
          body.byteLength.toString(16),
          "",
        ].join("\r\n");
      socket.write(
        Buffer.concat([Buffer.from(prefix), body, Buffer.from("\r\n")]),
        () => resolveSocket(socket)
      );
    });
  });
}

function waitForRawResponse(socket, marker, timeoutMs) {
  return new Promise((resolveResponse, reject) => {
    let response = "";
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error(`raw response did not contain ${marker} within ${timeoutMs}ms`));
    }, timeoutMs);
    const onData = (chunk) => {
      response += chunk.toString("utf-8");
      if (response.includes(marker)) {
        cleanup();
        resolveResponse(response);
      }
    };
    const onClose = () => {
      cleanup();
      reject(new Error(`socket closed before response contained ${marker}`));
    };
    const onError = (error) => {
      cleanup();
      reject(error);
    };
    const cleanup = () => {
      clearTimeout(timeout);
      socket.off("data", onData);
      socket.off("close", onClose);
      socket.off("error", onError);
    };
    socket.on("data", onData);
    socket.once("close", onClose);
    socket.once("error", onError);
  });
}

function closeSocket(socket) {
  if (socket.destroyed) return Promise.resolve();
  return new Promise((resolveClose) => {
    socket.once("close", resolveClose);
    socket.destroy();
  });
}

function clientIdentityForTrustedProxyHops(trustedProxyHops) {
  const script = [
    'import { readFileSync } from "node:fs";',
    'import ts from "typescript";',
    'const source = readFileSync("./lib/lab/rateLimit.ts", "utf8");',
    'const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;',
    'const { clientIp } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);',
    'console.log(clientIp(new Request("http://lab.test", { headers: { "x-forwarded-for": "203.0.113.1, 198.51.100.1" } })));',
  ].join(" ");
  return execFileSync(
    process.execPath,
    ["--input-type=module", "--eval", script],
    {
      cwd: ROOT,
      env: { ...process.env, TRUSTED_PROXY_HOPS: trustedProxyHops },
    }
  )
    .toString("utf-8")
    .trim();
}

before(async () => {
  piston = createServer(async (request, response) => {
    const payload = await readPistonRequest(request);
    pistonPayloads.push(payload);

    if (heldPistonRequests.length < heldPistonRequestCount) {
      heldPistonRequests.push(response);
      if (heldPistonRequests.length === heldPistonRequestCount) {
        resolveHeldPistonRequests?.();
        resolveHeldPistonRequests = undefined;
      }
      return;
    }

    sendPistonJson(response);
  });
  await new Promise((resolve) => piston.listen(0, "127.0.0.1", resolve));
  const address = piston.address();
  if (!address || typeof address === "string") throw new Error("Piston did not bind a TCP port");
  pistonBase = `http://127.0.0.1:${address.port}`;
  PORT = await reservePort();
  BASE = `http://127.0.0.1:${PORT}`;

  const pistonEnvironment = { PISTON_PUBLIC_URL: pistonBase, PISTON_GRADING_URL: pistonBase };
  execFileSync("npx", ["next", "build"], { cwd: ROOT, stdio: "pipe", env: { ...process.env, ...pistonEnvironment } });
  server = spawn(resolve(ROOT, "node_modules/.bin/next"), ["start", "-p", String(PORT)], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    // One trusted hop, so x-forwarded-for means something here and the tests
    // below can each speak as a different caller. Without it every request in
    // the file shares one budget and they exhaust it on each other.
    env: {
      ...process.env,
      ...pistonEnvironment,
      PISTON_MAX_CONCURRENT_JOBS: String(MAX_CONCURRENT_JOBS),
      TRUSTED_PROXY_HOPS: "1",
    },
  });
  await waitForNextReady(server);
}, { timeout: 300_000 });

after(async () => {
  if (server && server.exitCode === null && server.signalCode === null) {
    const exited = once(server, "exit");
    server.kill("SIGTERM");
    await exited;
  }
  if (piston) {
    await new Promise((resolveClose) => piston.close(resolveClose));
  }
});

test("OPTIONS preflight without origin is rejected (403)", async () => {
  const res = await fetch(`${BASE}/api/lab/execute`, { method: "OPTIONS" });
  assert.equal(res.status, 403);
});

test("OPTIONS preflight with allowed origin (self) is accepted (200)", async () => {
  const res = await fetch(`${BASE}/api/lab/execute`, {
    method: "OPTIONS",
    headers: { origin: `http://127.0.0.1:${PORT}` },
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), `http://127.0.0.1:${PORT}`);
});

test("POST without origin is rejected (403)", async () => {
  const res = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ language: "verilog", files: [{ name: "test.v", content: "module m;" }] }),
  });
  assert.equal(res.status, 403);
  const json = await res.json();
  assert.equal(json.error, "origin_not_allowed");
});

test("POST with disallowed origin is rejected (403)", async () => {
  const res = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: {
      origin: "https://evil.example.com",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ language: "verilog", files: [{ name: "test.v", content: "module m;" }] }),
  });
  assert.equal(res.status, 403);
  const json = await res.json();
  assert.equal(json.error, "origin_not_allowed");
});

test("POST with allowed origin (self) but invalid JSON is rejected (400)", async () => {
  const res = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: {
      origin: `http://127.0.0.1:${PORT}`,
      "Content-Type": "application/json",
    },
    body: "not json",
  });
  assert.equal(res.status, 400);
  const json = await res.json();
  assert.equal(json.error, "invalid JSON body");
});

test("POST with unsupported language is rejected (400)", async () => {
  const res = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: {
      origin: `http://127.0.0.1:${PORT}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      language: "python",
      files: [{ name: "test.py", content: "print('hi')" }],
    }),
  });
  assert.equal(res.status, 400);
  const json = await res.json();
  assert.match(json.error, /unsupported language/);
});

test("POST with non-string language is rejected (400)", async () => {
  const res = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: {
      origin: `http://127.0.0.1:${PORT}`,
      "Content-Type": "application/json",
      "x-forwarded-for": "10.92.0.1",
    },
    body: JSON.stringify({
      language: { toString: null, valueOf: null },
      files: [{ name: "test.v", content: "module m;" }],
    }),
  });

  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /unsupported language/);
});

test("POST with empty files array is rejected (400)", async () => {
  const res = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: {
      origin: `http://127.0.0.1:${PORT}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ language: "verilog", files: [] }),
  });
  assert.equal(res.status, 400);
  const json = await res.json();
  assert.match(json.error, /files must be/);
});

test("POST with oversized payload is rejected (400)", async () => {
  const huge = "x".repeat(300 * 1024); // 300KB > 256KB limit
  const res = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: {
      origin: `http://127.0.0.1:${PORT}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      language: "verilog",
      files: [{ name: "test.v", content: huge }],
    }),
  });
  assert.equal(res.status, 400);
  const json = await res.json();
  assert.match(json.error, /payload too large/);
});

test("POST rejects UTF-8 file contents above the declared byte cap", async () => {
  // Given: a source whose UTF-16 length is below the cap but UTF-8 length is above it
  const oversized = "한".repeat(Math.floor((256 * 1024) / Buffer.byteLength("한")) + 1);
  assert(oversized.length < 256 * 1024);
  assert(Buffer.byteLength(oversized) > 256 * 1024);

  // When: submitting that source to the execution boundary
  const response = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: {
      origin: `http://127.0.0.1:${PORT}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ language: "verilog", files: [{ name: "test.v", content: oversized }] }),
  });

  // Then: validation rejects it before execution
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /payload too large/);
});

test("POST rejects UTF-8 stdin above the declared byte cap", async () => {
  // Given: stdin whose UTF-16 length is below the cap but UTF-8 length is above it
  const oversized = "한".repeat(Math.floor((16 * 1024) / Buffer.byteLength("한")) + 1);
  assert(oversized.length < 16 * 1024);
  assert(Buffer.byteLength(oversized) > 16 * 1024);

  // When: submitting that stdin to the execution boundary
  const response = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: {
      origin: `http://127.0.0.1:${PORT}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      language: "verilog",
      files: [{ name: "test.v", content: "module m; endmodule" }],
      stdin: oversized,
    }),
  });

  // Then: validation rejects it before execution
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "stdin too large");
});

test("POST transport body over the hard cap is rejected (413)", async () => {
  const res = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: {
      origin: `http://127.0.0.1:${PORT}`,
      "Content-Type": "application/json",
      "x-forwarded-for": "10.91.0.1",
    },
    body: "x".repeat(2 * 1024 * 1024 + 1),
  });

  assert.equal(res.status, 413);
  assert.equal((await res.json()).error, "request body too large");
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), `http://127.0.0.1:${PORT}`);
});

test("POST with illegal filename is rejected (400)", async () => {
  const res = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: {
      origin: `http://127.0.0.1:${PORT}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      language: "verilog",
      files: [{ name: "../evil.v", content: "module m;" }],
    }),
  });
  assert.equal(res.status, 400);
  const json = await res.json();
  assert.match(json.error, /illegal filename/);
});

test("POST routes Run execution to configured public Piston", async () => {
  const beforePayloads = pistonPayloads.length;
  const files = [{ name: "main.rs", content: "fn main() {}" }];

  const response = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: {
      origin: `http://127.0.0.1:${PORT}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ language: "rust", files, stdin: "input" }),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    language: "rust",
    compile: null,
    run: { code: 0, stdout: "", stderr: "" },
  });
  assert.deepEqual(pistonPayloads.slice(beforePayloads), [
    {
      language: "rust",
      version: "*",
      files,
      stdin: "input",
      compile_memory_limit: 704 * MIB,
      run_memory_limit: 256 * MIB,
    },
  ]);
});

test("Verilog and BSV server execution aliases are rejected without Piston I/O", async () => {
  const cases = [
    { language: "verilog" }, { language: "iverilog" },
    { language: "bsv" }, { language: "bluespec" },
    { language: "lab", toolchain: "verilog" },
    { language: "shell", toolchain: "bsv" },
  ];
  for (const [index, body] of cases.entries()) {
    const beforePayloads = pistonPayloads.length;
    const response = await fetch(`${BASE}/api/lab/execute`, {
      method: "POST",
      headers: {
        origin: BASE, "Content-Type": "application/json",
        "x-forwarded-for": `10.92.0.${index + 1}`,
      },
      body: JSON.stringify({ ...body, files: [{ name: "main.sh", content: "true" }] }),
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, "browser_execution_required");
    assert.equal(pistonPayloads.length, beforePayloads);
  }
});

test("language-specific memory caps put dedicated compiler memory in the compile stage", async () => {
  const beforePayloads = pistonPayloads.length;
  const cases = [
    ["chisel", 704 * MIB],
    ["rust", 704 * MIB],
  ];

  for (const [language, compileMemory] of cases) {
    const response = await fetch(`${BASE}/api/lab/execute`, {
      method: "POST",
      headers: {
        origin: `http://127.0.0.1:${PORT}`,
        "Content-Type": "application/json",
        "x-forwarded-for": `10.93.0.${pistonPayloads.length + 1}`,
      },
      body: JSON.stringify({ language, files: [{ name: "source", content: "source" }] }),
    });
    assert.equal(response.status, 200);
  }

  assert.deepEqual(
    pistonPayloads.slice(beforePayloads).map(({ language, compile_memory_limit, run_memory_limit }) => ({
      language,
      compile_memory_limit,
      run_memory_limit,
    })),
    [
      { language: "chisel", compile_memory_limit: 704 * MIB, run_memory_limit: 256 * MIB },
      { language: "rust", compile_memory_limit: 704 * MIB, run_memory_limit: 256 * MIB },
    ]
  );
});

test("lab runtime uses allowlisted logical toolchain caps in the run stage", async () => {
  const beforePayloads = pistonPayloads.length;
  for (const toolchain of ["c", "rust", "chisel"]) {
    const response = await fetch(`${BASE}/api/lab/execute`, {
      method: "POST",
      headers: {
        origin: `http://127.0.0.1:${PORT}`,
        "Content-Type": "application/json",
        "x-forwarded-for": `10.94.0.${pistonPayloads.length + 1}`,
      },
      body: JSON.stringify({
        language: "lab",
        toolchain,
        files: [{ name: "main.sh", content: "true" }],
      }),
    });
    assert.equal(response.status, 200);
  }

  assert.deepEqual(
    pistonPayloads.slice(beforePayloads).map(({ compile_memory_limit, run_memory_limit }) => ({
      compile_memory_limit,
      run_memory_limit,
    })),
    [
      { compile_memory_limit: 256 * MIB, run_memory_limit: 704 * MIB },
      { compile_memory_limit: 256 * MIB, run_memory_limit: 704 * MIB },
      { compile_memory_limit: 256 * MIB, run_memory_limit: 704 * MIB },
    ]
  );
});

test("lab runtime without toolchain metadata uses the conservative Chisel profile", async () => {
  const beforePayloads = pistonPayloads.length;
  const response = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: {
      origin: `http://127.0.0.1:${PORT}`,
      "Content-Type": "application/json",
      "x-forwarded-for": "10.95.0.1",
    },
    body: JSON.stringify({ language: "lab", files: [{ name: "main.sh", content: "true" }] }),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(pistonPayloads.slice(beforePayloads).map(({ compile_memory_limit, run_memory_limit }) => ({
    compile_memory_limit,
    run_memory_limit,
  })), [{ compile_memory_limit: 256 * MIB, run_memory_limit: 704 * MIB }]);
});

test("malformed or unknown lab toolchain metadata is rejected before backend I/O", async () => {
  for (const toolchain of ["python", 7, null]) {
    const beforePayloads = pistonPayloads.length;
    const response = await fetch(`${BASE}/api/lab/execute`, {
      method: "POST",
      headers: {
        origin: `http://127.0.0.1:${PORT}`,
        "Content-Type": "application/json",
        "x-forwarded-for": `10.96.0.${beforePayloads + 1}`,
      },
      body: JSON.stringify({
        language: "lab",
        toolchain,
        files: [{ name: "main.sh", content: "true" }],
      }),
    });

    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, "unsupported lab toolchain");
    assert.equal(pistonPayloads.length, beforePayloads);
  }
});

test("missing public Piston configuration returns a backend error", { timeout: 30_000 }, async () => {
  const port = await reservePort();
  const base = `http://127.0.0.1:${port}`;
  const missingConfigurationServer = spawn(resolve(ROOT, "node_modules/.bin/next"), ["start", "-p", String(port)], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      PISTON_PUBLIC_URL: "",
      PISTON_GRADING_URL: "",
    },
  });

  try {
    await waitForNextReady(missingConfigurationServer);
    const response = await fetch(`${base}/api/lab/execute`, {
      method: "POST",
      headers: { origin: base, "Content-Type": "application/json" },
      body: JSON.stringify({ language: "rust", files: [{ name: "main.rs", content: "fn main() {}" }] }),
    });

    assert.equal(response.status, 502);
    const body = await response.json();
    assert.equal(body.error, "execution_backend_error");
    assert.match(body.message, /public endpoint is not configured/);
  } finally {
    if (missingConfigurationServer.exitCode === null && missingConfigurationServer.signalCode === null) {
      const exited = once(missingConfigurationServer, "exit");
      missingConfigurationServer.kill("SIGTERM");
      await exited;
    }
  }
});

test("saturation: concurrent request count enforces MAX_CONCURRENT_JOBS", async () => {
  const held = waitForHeldPistonRequests(MAX_CONCURRENT_JOBS);
  const promises = Array.from({ length: MAX_CONCURRENT_JOBS }, (_, index) =>
    fetch(`${BASE}/api/lab/execute`, {
      method: "POST",
      headers: {
        origin: `http://127.0.0.1:${PORT}`,
        "Content-Type": "application/json",
        "x-forwarded-for": `10.89.0.${index + 1}`,
      },
      body: JSON.stringify({
        language: "rust",
        files: [{ name: "main.rs", content: "fn main() {}" }],
      }),
    })
  );
  try {
    await held;
    const saturationResponse = await fetch(`${BASE}/api/lab/execute`, {
      method: "POST",
      headers: {
        origin: `http://127.0.0.1:${PORT}`,
        "Content-Type": "application/json",
        "x-forwarded-for": `10.89.0.${MAX_CONCURRENT_JOBS + 1}`,
      },
      body: JSON.stringify({
        language: "rust",
        files: [{ name: "main.rs", content: "fn main() {}" }],
      }),
    });
    assert.equal(saturationResponse.status, 503);
    const json = await saturationResponse.json();
    assert.equal(json.error, "server_busy");
    assert.match(json.message, /Too many concurrent jobs/);
  } finally {
    releaseHeldPistonRequests();
  }
  for (const response of await Promise.all(promises)) assert.equal(response.status, 200);
});

test("incomplete request bodies cannot consume execution slots", { timeout: 10_000 }, async () => {
  const sockets = await Promise.all(
    Array.from({ length: MAX_CONCURRENT_JOBS }, (_, index) => openIncompleteRequest(index))
  );

  try {
    await new Promise((resolveWait) => setTimeout(resolveWait, 250));
    const response = await fetch(`${BASE}/api/lab/execute`, {
      method: "POST",
      headers: {
        origin: `http://127.0.0.1:${PORT}`,
        "Content-Type": "application/json",
        "x-forwarded-for": "10.90.1.1",
      },
      body: JSON.stringify({ language: "not-supported", files: [] }),
      signal: AbortSignal.timeout(5_000),
    });

    assert.equal(response.status, 400, "incomplete bodies consumed every execution slot");
    assert.notEqual((await response.json()).error, "server_busy");
  } finally {
    await Promise.all(sockets.map(closeSocket));
  }
});

test("unfinished one-byte body receives 408 near the read deadline", { timeout: 8_000 }, async () => {
  const startedAt = Date.now();
  const socket = await openIncompleteRequest(20);

  try {
    const response = await waitForRawResponse(socket, "request body timeout", 7_000);
    const elapsedMs = Date.now() - startedAt;
    assert.match(response, /^HTTP\/1\.1 408/);
    assert(elapsedMs >= 4_500 && elapsedMs < 7_000, `408 arrived after ${elapsedMs}ms`);
  } finally {
    await closeSocket(socket);
  }
});

test("unfinished over-cap body receives prompt 413", { timeout: 5_000 }, async () => {
  const socket = await openIncompleteRequest(21, Buffer.alloc(2 * 1024 * 1024 + 1, 120));

  try {
    const response = await waitForRawResponse(socket, "request body too large", 3_000);
    assert.match(response, /^HTTP\/1\.1 413/);
  } finally {
    await closeSocket(socket);
  }
});

test("route structure: code exports POST and OPTIONS", async () => {
  const routePath = resolve(ROOT, "app", "api", "lab", "execute", "route.ts");
  const { readFileSync } = await import("fs");
  const content = readFileSync(routePath, "utf-8");
  assert(content.includes("export async function POST"), "POST export missing");
  assert(content.includes("export { OPTIONS }"), "OPTIONS export missing");
});

test("route structure: validates language with resolveLanguage", async () => {
  const routePath = resolve(ROOT, "app", "api", "lab", "execute", "route.ts");
  const { readFileSync } = await import("fs");
  const content = readFileSync(routePath, "utf-8");
  assert(content.includes("resolveLanguage"), "resolveLanguage import missing");
  assert(content.includes("unsupported language"), "language validation missing");
});

test("route structure: validates files with validateFiles", async () => {
  const routePath = resolve(ROOT, "app", "api", "lab", "execute", "route.ts");
  const { readFileSync } = await import("fs");
  const content = readFileSync(routePath, "utf-8");
  assert(content.includes("validateFiles"), "validateFiles import missing");
  assert(content.includes("filesResult"), "files validation missing");
});

// The limit is charged to an address a proxy wrote, not one the caller typed.
// Before this, x-forwarded-for was read leftmost-first: 12 requests on one
// forged address hit 429 and the next 6 on fresh forged addresses all passed,
// which is the whole limit gone the moment anything is in front of this app.
test("a forged x-forwarded-for prefix cannot mint a fresh budget", async () => {
  const real = `10.77.${Date.now() % 200}.5`;
  let sawLimit = false;

  for (let i = 0; i < 20; i++) {
    const res = await fetch(`${BASE}/api/lab/execute`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin: `http://127.0.0.1:${PORT}`,
        // A different forged head every time, the same real tail throughout.
        "x-forwarded-for": `203.0.113.${i}, ${real}`,
      },
      body: JSON.stringify({ language: "definitely-not-a-language", files: [] }),
    });
    if (res.status === 429) {
      sawLimit = true;
      break;
    }
  }

  assert.ok(sawLimit, "rotating the forged prefix kept resetting the rate limit");
});

test("a short trusted-proxy chain shares one untrusted budget", async () => {
  let sawLimit = false;

  for (let i = 0; i < 13; i++) {
    const res = await fetch(`${BASE}/api/lab/execute`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin: `http://127.0.0.1:${PORT}`,
        "x-forwarded-for": ",",
        "x-real-ip": `198.51.100.${i}`,
      },
      body: JSON.stringify({ language: "definitely-not-a-language", files: [] }),
    });
    if (res.status === 429) {
      sawLimit = true;
      break;
    }
  }

  assert.ok(sawLimit, "short proxy chains used client-controlled fallback identities");
});

test("invalid TRUSTED_PROXY_HOPS values fail closed", () => {
  // Given: non-integer proxy-hop configuration values
  const invalidValues = ["1.5", "NaN", "-1"];

  // When: client identity is resolved in a fresh process for each value
  // Then: none can trust a forwarded client address
  for (const invalidValue of invalidValues) {
    assert.equal(clientIdentityForTrustedProxyHops(invalidValue), "unproxied");
  }
  assert.equal(clientIdentityForTrustedProxyHops("1"), "198.51.100.1");
});

test("route structure: enforces origin allowlist", async () => {
  const routePath = resolve(ROOT, "lib", "lab", "server.ts");
  const { readFileSync } = await import("fs");
  const content = readFileSync(routePath, "utf-8");
  assert(content.includes("isOriginAllowed"), "origin check missing");
  assert(content.includes("origin_not_allowed"), "origin rejection missing");
});

test("route structure: enforces saturation reject", async () => {
  const routePath = resolve(ROOT, "lib", "lab", "server.ts");
  const { readFileSync } = await import("fs");
  const content = readFileSync(routePath, "utf-8");
  assert(content.includes("activeJobs >= MAX_CONCURRENT_JOBS"), "saturation check missing");
  assert.match(content, /PISTON_MAX_CONCURRENT_JOBS\s*\?\?\s*8/, "default concurrency is not 8");
  assert(content.includes("server_busy"), "saturation error missing");
  assert(content.includes("status: 503"), "saturation HTTP status missing");
});

test("route structure: proxies to Piston at /api/v2/execute", async () => {
  const routePath = resolve(ROOT, "lib", "lab", "server.ts");
  const { readFileSync } = await import("fs");
  const content = readFileSync(routePath, "utf-8");
  assert(content.includes("/api/v2/execute"), "Piston /api/v2/execute path missing");
  assert(content.includes("PISTON_PUBLIC_URL"), "public Piston URL env var missing");
  assert(content.includes("PISTON_GRADING_URL"), "grading Piston URL env var missing");
  assert(content.includes("fetch"), "Piston proxy fetch missing");
});

test("route structure: handles Piston backend errors (502)", async () => {
  const routePath = resolve(ROOT, "lib", "lab", "server.ts");
  const { readFileSync } = await import("fs");
  const content = readFileSync(routePath, "utf-8");
  assert(content.includes("execution_backend_error"), "backend error handling missing");
  assert(content.includes("status: 502"), "502 backend error status missing");
});
