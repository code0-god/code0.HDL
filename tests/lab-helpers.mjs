import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

export const BASE = process.env.LAB_BASE_URL ?? "http://localhost:3000";

export const LANGUAGES = ["verilog", "bsv", "chisel"];
export const LOCALES = ["en", "ko"];
export const DEFAULT_LOCALE = "en";

/**
 * The textbook's inventory, read the way lib/learn.ts reads it: course.yaml is
 * the one source of chapter order, and a chapter is a directory with
 * chapter.yaml. Parsed here with the yaml package because the lab suites run
 * under plain node, without the TypeScript loader.
 */
export const COURSES = ["fundamentals", "bsv", "verilog", "chisel"];

export function coursesFor() {
  return COURSES.filter((course) => existsSync(join(process.cwd(), "learn", course, "course.yaml")));
}

/** Every chapter of a course in official order: `{ id, part, meta }`. */
export function chaptersFor(course) {
  const dir = join(process.cwd(), "learn", course);
  if (!existsSync(join(dir, "course.yaml"))) return [];
  const courseMeta = parse(readFileSync(join(dir, "course.yaml"), "utf-8"));
  return courseMeta.parts.flatMap((part) =>
    part.chapters.map((id) => ({ id, part: part.id, meta: parse(readFileSync(join(dir, id, "chapter.yaml"), "utf-8")) }))
  );
}

export function allChapters() {
  return coursesFor().flatMap((course) => chaptersFor(course).map((chapter) => ({ course, ...chapter })));
}

/** Old lesson ids and old docs topics with the chapters they lead to, from learn/<course>/legacy.yaml. */
export function legacyFor(course) {
  const path = join(process.cwd(), "learn", course, "legacy.yaml");
  return existsSync(path) ? { lessons: {}, docs: {}, ...parse(readFileSync(path, "utf-8")) } : { lessons: {}, docs: {} };
}

/** The first chapter of an HDL course that lists a Practice problem. */
export function problemHome(language, problemId) {
  return chaptersFor(language).find((chapter) => (chapter.meta.problems ?? []).includes(problemId)) ?? null;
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
