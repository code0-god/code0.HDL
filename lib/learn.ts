import { existsSync, readFileSync, readdirSync } from "fs";
import { join } from "path";
import { parse } from "yaml";
import { z } from "zod";
import { PageReferenceSchema, parseFrontmatter, type PageReference } from "./content.ts";
import { DEFAULT_LOCALE, LANGUAGES, LOCALES, asLanguage, type Language, type Locale } from "./i18n.ts";
import { listPracticeProblems } from "./practice.ts";

/**
 * The lesson paths: one language-neutral fundamentals path and one path per
 * HDL. A lesson is a directory with `lesson.yaml` and prose per locale, the
 * same shape as a chapter, but it does not own runnable code: it names the
 * chapter examples and Practice problems it reuses, so there is one copy of
 * each to keep correct.
 *
 * Server only; reads the filesystem like lib/docs.ts. Imports stay relative so
 * the node test suites can load this module without the Next alias; the full
 * example loader lives in lib/docs.ts and the route joins the two.
 */
const LEARN_DIR = join(process.cwd(), "learn");
const DOCS_DIR = join(process.cwd(), "docs");

export const TRACKS = ["fundamentals", ...LANGUAGES] as const;
export type Track = (typeof TRACKS)[number];

export function asTrack(value: string | undefined | null): Track | null {
  return TRACKS.find((track) => track === value) ?? null;
}

/** The HDL a track teaches; the fundamentals teach none. */
export function trackLanguage(track: Track): Language | null {
  return asLanguage(track);
}

const LocalizedTextSchema = z.object({ en: z.string().min(1), ko: z.string().min(1) }).strict();
const ConceptIdSchema = z.string().regex(/^[a-z0-9-]+(?:\/[a-z0-9-]+)?$/);
const LessonIdSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const CHECKPOINT_KINDS = ["concept", "run", "grade"] as const;
export type CheckpointKind = (typeof CHECKPOINT_KINDS)[number];

export const LessonMetaSchema = z
  .object({
    title: LocalizedTextSchema,
    summary: LocalizedTextSchema,
    order: z.number().int().nonnegative(),
    /** Concepts this lesson teaches; each is taught once per path. */
    provides: z.array(ConceptIdSchema).min(1),
    /** Concepts the reader needs first; taught earlier in this path or in the fundamentals. */
    requires: z.array(ConceptIdSchema).default([]),
    /** Chapter examples the prose runs, as `<Example id="…" file="…" />`. */
    examples: z.array(z.object({ docs: z.string().regex(/^[a-z]+\/[a-z-]+$/), id: z.string().min(1) }).strict()).default([]),
    /** Practice problems of this track's HDL that the lesson sends the reader to. */
    problems: z.array(z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/)).default([]),
    /** Chapters to read for the full rule set, optionally landing on one example. */
    reference: z.array(z.object({ docs: z.string().regex(/^[a-z]+\/[a-z-]+$/), example: z.string().optional() }).strict()).default([]),
    /**
     * What completes the lesson, and how it is judged: `concept` by the
     * in-page checks, `run` by executing the named example, `grade` by the
     * server grading the named problem. The three are recorded apart and none
     * is inferred from another.
     */
    checkpoint: z.object({ kind: z.enum(CHECKPOINT_KINDS), problem: z.string().optional() }).strict(),
    next: LessonIdSchema.optional(),
    /** Fundamentals lessons that fill a gap this lesson tends to expose. */
    remediation: z.array(LessonIdSchema).default([]),
    provenance: z.array(PageReferenceSchema).default([]),
  })
  .strict()
  .refine((meta) => meta.checkpoint.kind !== "grade" || (meta.checkpoint.problem && meta.problems.includes(meta.checkpoint.problem)), {
    message: "a grade checkpoint names one of the lesson's problems",
    path: ["checkpoint", "problem"],
  });

export type LessonMeta = z.infer<typeof LessonMetaSchema>;

export interface LessonSummary {
  track: Track;
  id: string;
  meta: LessonMeta;
}

/** A chapter example the lesson reuses; the route loads its files through lib/docs.ts. */
export interface LessonExampleRef {
  /** `docs` path and example id, the key the lab panel compares. */
  docs: string;
  language: Language;
  topic: string;
  id: string;
}

export interface Lesson extends LessonSummary {
  title: string;
  summary: string;
  source: string;
  locale: Locale;
  fellBack: boolean;
  examples: LessonExampleRef[];
  position: number;
  previous: LessonSummary | null;
  next: LessonSummary | null;
}

const CONCEPTS_PATH = join(LEARN_DIR, "concepts.yaml");

function readConcepts(): Record<string, { en: string; ko: string }> {
  const parsed = z.record(ConceptIdSchema, LocalizedTextSchema).safeParse(parse(readFileSync(CONCEPTS_PATH, "utf-8")));
  if (!parsed.success) throw new Error(`${CONCEPTS_PATH} is not a valid concept registry\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

export function concepts(): Record<string, { en: string; ko: string }> {
  return readConcepts();
}

export function conceptLabel(id: string, locale: Locale): string {
  return readConcepts()[id]?.[locale] ?? id;
}

function readMeta(track: Track, id: string): LessonMeta {
  const path = join(LEARN_DIR, track, id, "lesson.yaml");
  let raw: unknown;
  try {
    raw = parse(readFileSync(path, "utf-8"));
  } catch (error) {
    throw new Error(`${path} is not valid YAML\n${String(error)}`);
  }
  const parsed = LessonMetaSchema.safeParse(raw);
  if (!parsed.success) throw new Error(`${path} is not a valid lesson\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

/** Every lesson of a path in reading order. A directory is a lesson when it has `lesson.yaml`. */
export function lessonsFor(track: Track): LessonSummary[] {
  const dir = join(LEARN_DIR, track);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(dir, entry.name, "lesson.yaml")))
    .map((entry) => ({ track, id: entry.name, meta: readMeta(track, entry.name) }))
    .sort((a, b) => a.meta.order - b.meta.order || a.id.localeCompare(b.id));
}

/** Tracks that ship at least one lesson, fundamentals first. */
export function learnTracks(): Track[] {
  return TRACKS.filter((track) => lessonsFor(track).length > 0);
}

export function allLessons(): LessonSummary[] {
  return TRACKS.flatMap((track) => lessonsFor(track));
}

/** The lesson that teaches a concept: the fundamentals first, then the path asked for. */
export function lessonTeaching(concept: string, track: Track): LessonSummary | null {
  const inFundamentals = lessonsFor("fundamentals").find((lesson) => lesson.meta.provides.includes(concept));
  if (inFundamentals) return inFundamentals;
  return lessonsFor(track).find((lesson) => lesson.meta.provides.includes(concept)) ?? null;
}

/**
 * Mirrors the two example shapes lib/docs.ts accepts without loading the
 * files: `examples/<id>/example.yaml`, or one flat `example.yaml` whose id is
 * `default`.
 */
export function exampleExists(docs: string, id: string): boolean {
  const [language, topic] = docs.split("/");
  const dir = join(DOCS_DIR, language, topic);
  if (!existsSync(join(dir, `${DEFAULT_LOCALE}.mdx`))) return false;
  if (existsSync(join(dir, "examples"))) return existsSync(join(dir, "examples", id, "example.yaml"));
  return id === "default" && existsSync(join(dir, "example.yaml"));
}

function resolveExamples(meta: LessonMeta): LessonExampleRef[] {
  return meta.examples.map(({ docs, id }) => {
    const [language, topic] = docs.split("/");
    const known = asLanguage(language);
    if (!known || !exampleExists(docs, id)) throw new Error(`lesson example ${docs}#${id} does not exist`);
    return { docs, language: known, topic, id };
  });
}

export function readLesson(track: Track, id: string, locale: Locale): Lesson {
  const lessons = lessonsFor(track);
  const position = lessons.findIndex((lesson) => lesson.id === id);
  if (position < 0) throw new Error(`Unknown ${track} lesson: ${id}`);
  const summary = lessons[position];
  const dir = join(LEARN_DIR, track, id);
  const wanted = join(dir, `${locale}.mdx`);
  const fellBack = !existsSync(wanted);
  const path = fellBack ? join(dir, `${DEFAULT_LOCALE}.mdx`) : wanted;
  const served: Locale = fellBack ? DEFAULT_LOCALE : locale;
  const source = readFileSync(path, "utf-8");
  // Frontmatter is optional; the title lives in lesson.yaml so both locales share it.
  parseFrontmatter(source, path);
  return {
    ...summary,
    title: summary.meta.title[served],
    summary: summary.meta.summary[served],
    source,
    locale: served,
    fellBack,
    examples: resolveExamples(summary.meta),
    position,
    previous: lessons[position - 1] ?? null,
    next: lessons[position + 1] ?? null,
  };
}

export type { PageReference };

/** How many judged activities a lesson's prose carries; progress is counted against this. */
export function countChecks(source: string): number {
  return (source.match(/<(?:Check|PredictTable)\b/g) ?? []).length;
}

/**
 * Every rule the paths have to satisfy, as a list of messages so a test can
 * show all of them at once. Empty means the graph is sound: each required
 * concept is taught earlier, each concept is taught once per path, and every
 * example, problem, chapter, next lesson and remediation the metadata names
 * exists.
 */
export function validateLearnGraph(): string[] {
  const errors: string[] = [];
  const registry = readConcepts();
  const fundamentals = lessonsFor("fundamentals");
  const fundamentalsConcepts = new Set(fundamentals.flatMap((lesson) => lesson.meta.provides));

  for (const track of TRACKS) {
    const lessons = lessonsFor(track);
    const language = trackLanguage(track);
    const problemIds = language ? new Set(listPracticeProblems("en", language).map((problem) => problem.id)) : new Set<string>();
    const taught = new Set<string>(track === "fundamentals" ? [] : fundamentalsConcepts);
    const ids = new Set(lessons.map((lesson) => lesson.id));

    lessons.forEach((lesson, index) => {
      const where = `${track}/${lesson.id}`;
      for (const locale of LOCALES) {
        if (!existsSync(join(LEARN_DIR, track, lesson.id, `${locale}.mdx`))) errors.push(`${where}: missing ${locale}.mdx`);
      }
      if (lesson.meta.order !== index + 1) errors.push(`${where}: order ${lesson.meta.order} should be ${index + 1}`);
      for (const concept of lesson.meta.requires) {
        if (!registry[concept]) errors.push(`${where}: requires unknown concept ${concept}`);
        else if (!taught.has(concept)) errors.push(`${where}: requires ${concept}, which no earlier lesson teaches`);
      }
      for (const concept of lesson.meta.provides) {
        if (!registry[concept]) errors.push(`${where}: provides unknown concept ${concept}`);
        if (taught.has(concept) && !fundamentalsConcepts.has(concept)) errors.push(`${where}: ${concept} is already taught in this path`);
        if (track !== "fundamentals" && fundamentalsConcepts.has(concept)) errors.push(`${where}: ${concept} belongs to the fundamentals`);
        if (track === "fundamentals" && concept.includes("/")) errors.push(`${where}: fundamentals teach language-neutral concepts only`);
        if (language && !concept.startsWith(`${language}/`)) errors.push(`${where}: ${concept} is not a ${language} concept`);
        taught.add(concept);
      }
      for (const { docs, id } of lesson.meta.examples) {
        if (language && !docs.startsWith(`${language}/`)) errors.push(`${where}: example ${docs}#${id} belongs to another HDL`);
        if (!exampleExists(docs, id)) errors.push(`${where}: example ${docs}#${id} does not exist`);
      }
      for (const { docs, example } of lesson.meta.reference) {
        const [referenceLanguage, topic] = docs.split("/");
        if (!asLanguage(referenceLanguage) || !existsSync(join(DOCS_DIR, referenceLanguage, topic, `${DEFAULT_LOCALE}.mdx`))) errors.push(`${where}: reference ${docs} is not a chapter`);
        else if (example && !exampleExists(docs, example)) errors.push(`${where}: reference ${docs}#${example} does not exist`);
      }
      for (const problem of lesson.meta.problems) {
        if (!language) errors.push(`${where}: the fundamentals name no Practice problems`);
        else if (!problemIds.has(problem)) errors.push(`${where}: problem ${problem} is not a ${language} Practice problem`);
      }
      if (lesson.meta.checkpoint.kind === "run" && lesson.meta.examples.length === 0) errors.push(`${where}: a run checkpoint needs an example`);
      if (lesson.meta.next !== undefined) {
        if (!ids.has(lesson.meta.next)) errors.push(`${where}: next lesson ${lesson.meta.next} does not exist`);
        else if (lesson.meta.next !== lessons[index + 1]?.id) errors.push(`${where}: next ${lesson.meta.next} is not the following lesson`);
      } else if (index < lessons.length - 1) {
        errors.push(`${where}: a lesson that is not last names its next lesson`);
      }
      for (const remediation of lesson.meta.remediation) {
        if (!fundamentals.some((lesson) => lesson.id === remediation)) errors.push(`${where}: remediation ${remediation} is not a fundamentals lesson`);
      }
    });
  }
  return errors;
}
