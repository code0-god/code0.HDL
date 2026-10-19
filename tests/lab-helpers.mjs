import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

export const BASE = process.env.LAB_BASE_URL ?? "http://localhost:3000";

export const LANGUAGES = ["verilog", "bsv", "chisel"];
export const LOCALES = ["en", "ko"];
export const DEFAULT_LOCALE = "en";

/**
 * Topics are discovered rather than declared. BSV follows the BSV Language
 * Reference Guide and will outgrow the other two, so a fixed list here would
 * quietly stop covering the docs it is meant to guard.
 *
 * A directory is a chapter when it has prose in the default locale, and its
 * place in the reading order comes from that file's frontmatter. Mirrors
 * topicsFor in lib/docs.ts.
 */
function frontmatter(source) {
  const match = /^---\n([\s\S]*?)\n---/.exec(source);
  if (!match) return {};
  try {
    return parse(match[1]) ?? {};
  } catch {
    return {};
  }
}

export function topicsFor(language) {
  const dir = join(process.cwd(), "docs", language);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(dir, e.name, `${DEFAULT_LOCALE}.mdx`)))
    .map((e) => {
      const meta = frontmatter(
        readFileSync(join(dir, e.name, `${DEFAULT_LOCALE}.mdx`), "utf-8")
      );
      return { name: e.name, order: meta.order ?? Number.MAX_SAFE_INTEGER };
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
 * One copy of the runnable code, shared by every translation — the same files
 * lib/docs.ts reads: `examples/<hdl>/<set>/<id>/example.yaml` beside the files
 * it names. The set is the former chapter directory, so the `hdl/set#id` key a
 * chapter, a lesson, or a Practice problem names has not moved.
 *
 * Parsed with the yaml package now. The regex reader this replaced was
 * justified by example.yaml being three keys, which stopped being true.
 */
export function readDocExamples(language, set) {
  const dir = join(process.cwd(), "examples", language, set);
  if (!existsSync(dir)) return [];

  const load = (id, exampleDir) => {
    const meta = parse(readFileSync(join(exampleDir, "example.yaml"), "utf-8"));
    return {
      id,
      order: meta.order ?? Number.MAX_SAFE_INTEGER,
      runtime: meta.runtime,
      command: meta.command,
      waveform: meta.waveform === true,
      expect: meta.expect,
      provenance: meta.provenance,
      files: (meta.files ?? []).map((name) => ({
        name,
        content: readFileSync(join(exampleDir, name), "utf-8"),
      })),
    };
  };

  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(dir, e.name, "example.yaml")))
    .map((e) => load(e.name, join(dir, e.name)))
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

/** Every example set an HDL ships, in name order. */
export function exampleSetsFor(language) {
  const dir = join(process.cwd(), "examples", language);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
}

/** Every example in the tree, flattened, for the suites that run each one. */
export function allExamples() {
  return LANGUAGES.flatMap((language) =>
    exampleSetsFor(language).flatMap((topic) => readDocExamples(language, topic).map((example) => ({ language, topic, example })))
  );
}

/**
 * Runs a doc example the way the panel does: through the lab shell, with the
 * doc's command as the entry script. The lab shell is the only runtime that
 * carries both the JVM setup Chisel needs and the VCD marker wrapper.
 */
export function runDocExample(example) {
  return execute("lab", [{ name: "main.sh", content: example.command }, ...example.files]);
}
