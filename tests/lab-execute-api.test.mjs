/**
 * Verifies /api/lab/execute route structure, origin allowlist, and saturation reject.
 * Runs against a live Next.js server; Piston need not be up (requests won't complete,
 * but origin/saturation checks happen before Piston is called).
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 3100 + Math.floor(Math.random() * 400);
const BASE = `http://127.0.0.1:${PORT}`;

let server;

async function waitForServer(timeoutMs = 90_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(BASE, { signal: AbortSignal.timeout(5000) });
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`server did not come up on ${BASE}`);
}

before(async () => {
  execFileSync("npx", ["next", "build"], { cwd: ROOT, stdio: "inherit" });
  server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    cwd: ROOT,
    stdio: "ignore",
    // One trusted hop, so x-forwarded-for means something here and the tests
    // below can each speak as a different caller. Without it every request in
    // the file shares one budget and they exhaust it on each other.
    env: { ...process.env, TRUSTED_PROXY_HOPS: "1" },
  });
  await waitForServer();
}, { timeout: 300_000 });

after(() => server?.kill("SIGTERM"));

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

test("saturation: concurrent request count enforces MAX_CONCURRENT_JOBS", async () => {
  // Launch 5 concurrent requests (MAX=4, so 5th hits saturation)
  // Note: These will fail at Piston (backend unreachable), but saturation check happens first
  const promises = [];
  for (let i = 0; i < 5; i++) {
    promises.push(
      fetch(`${BASE}/api/lab/execute`, {
        method: "POST",
        headers: {
          origin: `http://127.0.0.1:${PORT}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          language: "verilog",
          files: [{ name: "test.v", content: "module m; endmodule" }],
        }),
      })
    );
  }
  const results = await Promise.all(promises);

  // At least one must be 503 (saturation). Exact behavior depends on timing,
  // but we guarantee saturation rejects exist.
  const hasSaturation = results.some((r) => r.status === 503);
  assert(hasSaturation, "expected at least one 503 saturation reject");

  // 503 response must have server_busy error code
  const saturationResponse = results.find((r) => r.status === 503);
  if (saturationResponse) {
    const json = await saturationResponse.json();
    assert.equal(json.error, "server_busy");
    assert.match(json.message, /Too many concurrent jobs/);
  }
});

test("route structure: code exports POST and OPTIONS", async () => {
  const routePath = resolve(ROOT, "app", "api", "lab", "execute", "route.ts");
  const { readFileSync } = await import("fs");
  const content = readFileSync(routePath, "utf-8");
  assert(content.includes("export async function POST"), "POST export missing");
  assert(content.includes("export async function OPTIONS"), "OPTIONS export missing");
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
  assert(content.includes("filesError"), "files validation missing");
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

test("route structure: enforces origin allowlist", async () => {
  const routePath = resolve(ROOT, "app", "api", "lab", "execute", "route.ts");
  const { readFileSync } = await import("fs");
  const content = readFileSync(routePath, "utf-8");
  assert(content.includes("isOriginAllowed"), "origin check missing");
  assert(content.includes("origin_not_allowed"), "origin rejection missing");
});

test("route structure: enforces saturation reject", async () => {
  const routePath = resolve(ROOT, "app", "api", "lab", "execute", "route.ts");
  const { readFileSync } = await import("fs");
  const content = readFileSync(routePath, "utf-8");
  assert(content.includes("activeJobs >= MAX_CONCURRENT_JOBS"), "saturation check missing");
  assert(content.includes("server_busy"), "saturation error missing");
  assert(content.includes("status: 503"), "saturation HTTP status missing");
});

test("route structure: proxies to Piston at /api/v2/execute", async () => {
  const routePath = resolve(ROOT, "app", "api", "lab", "execute", "route.ts");
  const { readFileSync } = await import("fs");
  const content = readFileSync(routePath, "utf-8");
  assert(content.includes("/api/v2/execute"), "Piston /api/v2/execute path missing");
  assert(content.includes("PISTON_URL"), "Piston URL env var missing");
  assert(content.includes("fetch"), "Piston proxy fetch missing");
});

test("route structure: handles Piston backend errors (502)", async () => {
  const routePath = resolve(ROOT, "app", "api", "lab", "execute", "route.ts");
  const { readFileSync } = await import("fs");
  const content = readFileSync(routePath, "utf-8");
  assert(content.includes("execution_backend_error"), "backend error handling missing");
  assert(content.includes("status: 502"), "502 backend error status missing");
});
