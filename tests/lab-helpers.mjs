import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const BASE = process.env.LAB_BASE_URL ?? "http://localhost:3000";

export const LANGUAGES = ["verilog", "bsv", "chisel"];
export const LOCALES = ["en", "ko"];
export const DEFAULT_LOCALE = "en";

/**
 * Topics are discovered rather than declared. BSV follows the BSV Language
 * Reference Guide and will outgrow the other two, so a fixed list here would
 * quietly stop covering the docs it is meant to guard.
 */
export function topicsFor(language) {
  const dir = join(process.cwd(), "docs", language);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(dir, e.name, "example.yaml")))
    .map((e) => {
      const meta = readFileSync(join(dir, e.name, "example.yaml"), "utf-8");
      const order = Number(/^order:\s*(\d+)$/m.exec(meta)?.[1] ?? Number.MAX_SAFE_INTEGER);
      return { name: e.name, order };
    })
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
    .map((topic) => topic.name);
}

export function allDocs() {
  return LANGUAGES.flatMap((language) => topicsFor(language).map((topic) => ({ language, topic })));
}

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

/**
 * One copy of the runnable code, shared by every translation — the same file
 * lib/docs.ts reads. Parsed here with a two-line YAML reader rather than a
 * dependency, because example.yaml is three keys.
 */
export function readDocExample(language, topic) {
  const dir = join(process.cwd(), "docs", language, topic);
  const meta = readFileSync(join(dir, "example.yaml"), "utf-8");
  const runtime = /^runtime:\s*(.+)$/m.exec(meta)?.[1].trim();
  const command = /^command:\s*"(.*)"$/m.exec(meta)?.[1];
  const files = [...meta.matchAll(/^  - (.+)$/gm)].map((m) => m[1].trim());

  const waveform = /^waveform:\s*true\s*$/m.test(meta);

  return {
    runtime,
    command,
    waveform,
    files: files.map((name) => ({
      name,
      content: readFileSync(join(dir, "example", name), "utf-8"),
    })),
  };
}

/**
 * Runs a doc example the way the panel does: through the lab shell, with the
 * doc's command as the entry script. The lab shell is the only runtime that
 * carries both the JVM setup Chisel needs and the VCD marker wrapper.
 */
export function runDocExample(example) {
  return execute("lab", [{ name: "main.sh", content: example.command }, ...example.files]);
}
