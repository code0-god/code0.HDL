import { readFileSync } from "node:fs";
import { join } from "node:path";

export const BASE = process.env.LAB_BASE_URL ?? "http://localhost:3000";

export const LANGUAGES = ["verilog", "bsv", "chisel"];
export const TOPICS = ["basic-syntax", "module", "testbench", "waveform"];

// The execute route refuses a request with no Origin, so every call declares
// one. BASE is same-origin, which the route allows without an allowlist entry.
//
// Each request also claims a distinct client IP so the per-IP rate limit does
// not throttle the suite itself. That works because the app trusts
// x-forwarded-for — see the SECURITY note in lib/lab/rateLimit.ts.
let ipCounter = 0;
export function headers() {
  return {
    "Content-Type": "application/json",
    Origin: BASE,
    "x-forwarded-for": `10.9.${Math.floor(ipCounter / 250) % 250}.${ipCounter++ % 250}`,
  };
}

export async function executeRaw(payload) {
  const res = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(payload),
  });
  return { status: res.status, body: await res.json() };
}

export function execute(language, files, stdin = "") {
  return executeRaw({ language, files, stdin });
}

/**
 * Chisel's printf lands on stderr, not stdout — firtool lowers it to
 * $fwrite(32'h80000002, ...). Checking only stdout makes a working design look
 * silent, so treat both streams as program output.
 */
export function combinedOutput(run) {
  return `${run?.stdout ?? ""}\n${run?.stderr ?? ""}`;
}

/** Piston returns no files, so `run` base64s dump.vcd onto stdout. */
export function extractWaveform(stdout) {
  const match = /---BEGIN VCD---\n([\s\S]*?)\n---END VCD---/.exec(stdout ?? "");
  return match ? Buffer.from(match[1], "base64") : null;
}

// Kept in step with lib/docs.ts. Duplicated rather than imported because the
// suites run under plain node, with no TypeScript or path aliases.
const FENCE_RE = /^```[a-zA-Z0-9+#-]*[ \t]+([^\s`]+)[ \t]*\n([\s\S]*?)^```/gm;

function frontmatter(source) {
  const match = /^---\n([\s\S]*?)\n---/.exec(source);
  if (!match) return {};
  const out = {};
  for (const line of match[1].split("\n")) {
    const kv = /^([a-zA-Z_]+):\s*(.*)$/.exec(line);
    if (kv) out[kv[1]] = kv[2].trim().replace(/^"(.*)"$/, "$1");
  }
  return out;
}

/** The runnable example a doc carries: its command plus every named block. */
export function readDocExample(language, topic) {
  const source = readFileSync(join(process.cwd(), "docs", language, `${topic}.mdx`), "utf-8");
  const meta = frontmatter(source);
  const files = [...source.matchAll(FENCE_RE)].map((m) => ({ name: m[1], content: m[2] }));
  return { runtime: meta.runtime, command: meta.command, files };
}

/**
 * Runs a doc example the way the panel does: through the lab shell, with the
 * doc's command as the entry script. The lab shell is the only runtime that
 * carries both the JVM setup Chisel needs and the VCD marker wrapper.
 */
export function runDocExample(example) {
  return execute("lab", [{ name: "main.sh", content: example.command }, ...example.files]);
}
