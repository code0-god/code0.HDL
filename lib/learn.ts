import { existsSync, readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";
import { parse } from "yaml";
import { z } from "zod";
import { PageReferenceSchema, parseFrontmatter, type PageReference } from "./content.ts";
import { DEFAULT_LOCALE, LANGUAGES, LOCALES, asLanguage, type Language, type Locale } from "./i18n.ts";
import { listPracticeProblems } from "./practice.ts";
import { SECTION_ID_RE } from "./learn/section-ids.ts";

/**
 * The textbook: one course per HDL plus the language-neutral fundamentals,
 * each a single ordered table of contents of chapters. A chapter is a
 * directory with `chapter.yaml` and prose per locale; the course's
 * `course.yaml` is the one source of chapter order, part headings, and the
 * course copy. Runnable code is never written in a chapter: it names example
 * sets under examples/ and Practice problems under practice/, so each lives
 * once.
 *
 * Server only; imports stay relative so the node suites can load this module.
 * Example files themselves are read through lib/docs.ts, which the routes join
 * to this.
 */
const LEARN_DIR = join(process.cwd(), "learn");
const EXAMPLES_DIR = join(process.cwd(), "examples");

export const COURSES = ["fundamentals", ...LANGUAGES] as const;
export type Course = (typeof COURSES)[number];

export function asCourse(value: string | undefined | null): Course | null {
  return COURSES.find((course) => course === value) ?? null;
}

/** The HDL a course teaches; the fundamentals teach none. */
export function courseLanguage(course: Course): Language | null {
  return asLanguage(course);
}

const LocalizedTextSchema = z.object({ en: z.string().min(1), ko: z.string().min(1) }).strict();
const LocalizedListSchema = z.object({ en: z.array(z.string().min(1)), ko: z.array(z.string().min(1)) }).strict();
const ConceptIdSchema = z.string().regex(/^[a-z0-9-]+(?:\/[a-z0-9-]+)?$/);
const ChapterIdSchema = z.string().regex(/^[a-z]+(?:-[a-z0-9]+)*$/);
const ExampleKeySchema = z.string().regex(/^[a-z]+\/[a-z-]+#[a-z0-9-]+$/);
const SectionLinkSchema = z.string().regex(/^[a-z]+\/[a-z]+(?:-[a-z0-9]+)*(?:#[a-z0-9]+(?:-[a-z0-9]+)*)?$/);

export const CHECKPOINT_KINDS = ["concept", "run", "grade"] as const;
export type CheckpointKind = (typeof CHECKPOINT_KINDS)[number];

export const CourseMetaSchema = z
  .object({
    title: LocalizedTextSchema,
    summary: LocalizedTextSchema,
    outcomes: LocalizedListSchema,
    prerequisites: LocalizedTextSchema,
    /** The table of contents: parts in order, chapters in order within each. */
    parts: z
      .array(z.object({ id: z.string().regex(/^[a-z-]+$/), title: LocalizedTextSchema, chapters: z.array(ChapterIdSchema).min(1) }).strict())
      .min(1),
  })
  .strict();
export type CourseMeta = z.infer<typeof CourseMetaSchema>;

export const ChapterMetaSchema = z
  .object({
    title: LocalizedTextSchema,
    summary: LocalizedTextSchema,
    /** What the reader can do after the chapter; shown in the overview and the chapter head. */
    objectives: LocalizedListSchema.optional(),
    /** Concepts this chapter teaches; each is taught once per course. */
    provides: z.array(ConceptIdSchema).default([]),
    /** Concepts the reader needs first: taught earlier in this course or in the fundamentals. */
    requires: z.array(ConceptIdSchema).default([]),
    /** Example sets the prose runs, as `hdl/set#id`; the chapter is that example's home when it lists it first. */
    examples: z.array(ExampleKeySchema).default([]),
    /** Practice problems of this course's HDL the chapter leads to. */
    problems: z.array(z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/)).default([]),
    /**
     * What completes the chapter: `concept` by its checks, `run` by running an
     * example, `grade` by the server grading the named problem. Recorded apart;
     * none implies another.
     */
    checkpoint: z.object({ kind: z.enum(CHECKPOINT_KINDS), problem: z.string().optional() }).strict(),
    /** Fundamentals chapters that fill a gap this chapter tends to expose. */
    remediation: z.array(ChapterIdSchema).default([]),
    /** Chapters or sections to read next to this one, as `course/chapter#section`. */
    related: z.array(SectionLinkSchema).default([]),
    provenance: z.array(PageReferenceSchema).default([]),
  })
  .strict()
  .refine((meta) => meta.checkpoint.kind !== "grade" || (meta.checkpoint.problem && meta.problems.includes(meta.checkpoint.problem)), {
    message: "a grade checkpoint names one of the chapter's problems",
    path: ["checkpoint", "problem"],
  });
export type ChapterMeta = z.infer<typeof ChapterMetaSchema>;

/** Where the addresses of the old lessons and chapters now lead. */
export const LegacySchema = z
  .object({
    /** Old lesson id → chapter id. */
    lessons: z.record(z.string(), ChapterIdSchema).default({}),
    /** Old docs topic → the chapters that absorbed it, primary first. */
    docs: z.record(z.string(), z.array(ChapterIdSchema).min(1)).default({}),
  })
  .strict();
export type Legacy = z.infer<typeof LegacySchema>;

export interface ChapterSummary {
  course: Course;
  id: string;
  meta: ChapterMeta;
  /** Zero-based position in the course's table of contents. */
  position: number;
  part: { id: string; title: { en: string; ko: string } };
}

export interface Section {
  id: string;
  title: string;
  /** 2 for `##`, 3 for `###`. */
  level: 2 | 3;
}

export interface ExampleRef {
  key: string;
  language: Language;
  set: string;
  id: string;
}

/** An id is unique within a set, not necessarily within a merged chapter. */
export function resolveExampleRef(examples: readonly ExampleRef[], id?: string, set?: string): ExampleRef | undefined {
  const matches = examples.filter((ref) => (!id || ref.id === id) && (!set || `${ref.language}/${ref.set}` === set));
  return matches.length === 1 ? matches[0] : undefined;
}

/** Keep the original anchor for the first id and qualify later collisions. */
export function exampleAnchor(examples: readonly ExampleRef[], key: string): string {
  const [set, id] = key.split("#");
  return examples.find((ref) => ref.id === id)?.key === key
    ? `example-${id}`
    : `example-${set.split("/")[1]}-${id}`;
}

export interface Chapter extends ChapterSummary {
  title: string;
  summary: string;
  objectives: readonly string[];
  source: string;
  locale: Locale;
  fellBack: boolean;
  examples: ExampleRef[];
  sections: Section[];
  previous: ChapterSummary | null;
  next: ChapterSummary | null;
}

const CONCEPTS_PATH = join(LEARN_DIR, "concepts.yaml");

/**
 * Parsed metadata by path, kept while the file is unchanged. A Practice page
 * asks for the home chapter of every problem, and each answer walks the whole
 * table of contents; without this every walk re-read and re-validated every
 * chapter.yaml, which made one page take over a minute to build. The key
 * includes the file's mtime and size, so an edit in development is read
 * again on the next request.
 */
const yamlCache = new Map<string, { stamp: string; value: unknown }>();

function readYaml<T>(path: string, schema: z.ZodType<T>, what: string): T {
  const stats = statSync(path);
  const stamp = `${stats.mtimeMs}:${stats.size}`;
  const cached = yamlCache.get(path);
  if (cached && cached.stamp === stamp) return cached.value as T;
  const value = parseYaml(path, schema, what);
  yamlCache.set(path, { stamp, value });
  return value;
}

function parseYaml<T>(path: string, schema: z.ZodType<T>, what: string): T {
  let raw: unknown;
  try {
    raw = parse(readFileSync(path, "utf-8"));
  } catch (error) {
    throw new Error(`${path} is not valid YAML\n${String(error)}`);
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new Error(`${path} is not a valid ${what}\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

export function concepts(): Record<string, { en: string; ko: string }> {
  return readYaml(CONCEPTS_PATH, z.record(ConceptIdSchema, LocalizedTextSchema), "concept registry");
}

export function conceptLabel(id: string, locale: Locale): string {
  return concepts()[id]?.[locale] ?? id;
}

export function courseMeta(course: Course): CourseMeta {
  return readYaml(join(LEARN_DIR, course, "course.yaml"), CourseMetaSchema, "course");
}

export function legacyFor(course: Course): Legacy {
  const path = join(LEARN_DIR, course, "legacy.yaml");
  return existsSync(path) ? readYaml(path, LegacySchema, "legacy map") : { lessons: {}, docs: {} };
}

/** Courses that ship a table of contents, fundamentals first. */
export function courses(): Course[] {
  return COURSES.filter((course) => existsSync(join(LEARN_DIR, course, "course.yaml")));
}

/** Every chapter of a course in its official order, from course.yaml. */
export function chaptersFor(course: Course): ChapterSummary[] {
  if (!existsSync(join(LEARN_DIR, course, "course.yaml"))) return [];
  const meta = courseMeta(course);
  const chapters: ChapterSummary[] = [];
  for (const part of meta.parts) {
    for (const id of part.chapters) {
      chapters.push({
        course,
        id,
        meta: readYaml(join(LEARN_DIR, course, id, "chapter.yaml"), ChapterMetaSchema, "chapter"),
        position: chapters.length,
        part: { id: part.id, title: part.title },
      });
    }
  }
  return chapters;
}

export function allChapters(): ChapterSummary[] {
  return courses().flatMap((course) => chaptersFor(course));
}

/** The chapter that teaches a concept: the fundamentals first, then the course asked for. */
export function chapterTeaching(concept: string, course: Course): ChapterSummary | null {
  const inFundamentals = chaptersFor("fundamentals").find((chapter) => chapter.meta.provides.includes(concept));
  if (inFundamentals) return inFundamentals;
  return chaptersFor(course).find((chapter) => chapter.meta.provides.includes(concept)) ?? null;
}

/** The chapter an example belongs to: the first in course order that lists it. */
export function exampleHome(course: Course, key: string): ChapterSummary | null {
  return chaptersFor(course).find((chapter) => chapter.meta.examples.includes(key)) ?? null;
}

/** The chapter a Practice problem returns to: the first in course order that lists it. */
export function problemHome(language: Language, problemId: string): ChapterSummary | null {
  return chaptersFor(language).find((chapter) => chapter.meta.problems.includes(problemId)) ?? null;
}

/** Mirrors the one example shape lib/docs.ts reads: `examples/<hdl>/<set>/<id>/example.yaml`. */
export function exampleExists(set: string, id: string): boolean {
  const [language, name] = set.split("/");
  return existsSync(join(EXAMPLES_DIR, language, name, id, "example.yaml"));
}

function exampleRef(key: string): ExampleRef {
  const [set, id] = key.split("#");
  const [language, name] = set.split("/");
  const known = asLanguage(language);
  if (!known || !exampleExists(set, id)) throw new Error(`example ${key} does not exist`);
  return { key, language: known, set: name, id };
}

/** The `##`/`###` headings carrying a `{#id}` marker, in reading order. */
export function sectionsOf(source: string): Section[] {
  const sections: Section[] = [];
  for (const match of source.matchAll(/^(#{2,3}) (.+?)$/gm)) {
    const id = SECTION_ID_RE.exec(match[2]);
    if (!id) continue;
    sections.push({ id: id[1], title: match[2].slice(0, id.index).trim(), level: match[1].length as 2 | 3 });
  }
  return sections;
}

/** Headings that should carry an id but do not: every `##` in the textbook must be linkable. */
export function unanchoredHeadings(source: string): string[] {
  return [...source.matchAll(/^## (.+?)$/gm)].map((match) => match[1]).filter((title) => !SECTION_ID_RE.test(title));
}

/** How many judged activities a chapter's prose carries. */
export function countChecks(source: string): number {
  return (source.match(/<(?:Check|PredictTable)\b/g) ?? []).length;
}

/**
 * The ids of a chapter's judged activities, in reading order. Progress counts
 * only these: an answer stored under an id the chapter no longer asks (a check
 * of a former lesson, or one that was replaced) stays in storage but does not
 * count towards the chapter.
 */
export function checkIds(source: string): string[] {
  return [...source.matchAll(/<(?:Check|PredictTable)\b[^>]*?\bid="([^"]+)"/g)].map((match) => match[1]);
}

export function readChapter(course: Course, id: string, locale: Locale): Chapter {
  const chapters = chaptersFor(course);
  const position = chapters.findIndex((chapter) => chapter.id === id);
  if (position < 0) throw new Error(`Unknown ${course} chapter: ${id}`);
  const summary = chapters[position];
  const dir = join(LEARN_DIR, course, id);
  const wanted = join(dir, `${locale}.mdx`);
  const fellBack = !existsSync(wanted);
  const path = fellBack ? join(dir, `${DEFAULT_LOCALE}.mdx`) : wanted;
  const served: Locale = fellBack ? DEFAULT_LOCALE : locale;
  const source = readFileSync(path, "utf-8");
  parseFrontmatter(source, path);
  return {
    ...summary,
    title: summary.meta.title[served],
    summary: summary.meta.summary[served],
    objectives: summary.meta.objectives?.[served] ?? [],
    source,
    locale: served,
    fellBack,
    examples: summary.meta.examples.map(exampleRef),
    sections: sectionsOf(source),
    previous: chapters[position - 1] ?? null,
    next: chapters[position + 1] ?? null,
  };
}

export type { PageReference };

/** Where an old lesson address now leads: the chapter that absorbed the lesson, or null. */
export function legacyLessonTarget(course: Course, lessonId: string): string | null {
  return legacyFor(course).lessons[lessonId] ?? null;
}

/** The chapters an old docs topic was merged into, primary first; empty when the topic is unknown. */
export function legacyDocsTargets(language: Language, topic: string): ChapterSummary[] {
  const ids = legacyFor(language).docs[topic] ?? [];
  const chapters = chaptersFor(language);
  return ids.flatMap((id) => chapters.filter((chapter) => chapter.id === id));
}

/**
 * The in-page anchors an old docs topic carried, `example-<id>` and
 * `practice-<id>`, each mapped to the textbook path that now carries that
 * anchor: an example's home chapter, a problem's home chapter. Paths only, so
 * the compatibility page can never be steered off the site.
 */
export function legacyDocsAnchors(language: Language, topic: string, locale: Locale): Record<string, string> {
  const anchors: Record<string, string> = {};
  const setDir = join(EXAMPLES_DIR, language, topic);
  const ids = existsSync(setDir) ? readdirSync(setDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : [];
  for (const id of ids) {
    const key = `${language}/${topic}#${id}`;
    const home = exampleHome(language, key);
    if (home) anchors[`example-${id}`] = `/learn/${locale}/${language}/${home.id}#${exampleAnchor(home.meta.examples.map(exampleRef), key)}`;
  }
  for (const problem of listPracticeProblems(DEFAULT_LOCALE, language)) {
    if (problem.metadata.relatedExample.split("#")[0] !== `${language}/${topic}`) continue;
    const home = problemHome(language, problem.id);
    const anchor = `practice-${problem.id.replace("/", "-")}`;
    if (home) anchors[anchor] = `/learn/${locale}/${language}/${home.id}#${anchor}`;
  }
  return anchors;
}

/** Chapter ids per course, the shape the storage migration takes. */
export function chapterIdsByCourse(): Record<string, string[]> {
  return Object.fromEntries(courses().map((course) => [course, chaptersFor(course).map((chapter) => chapter.id)]));
}

/** Old lesson id → chapter id per course, the other input of the storage migration. */
export function legacyLessonsByCourse(): Record<string, Record<string, string>> {
  return Object.fromEntries(courses().map((course) => [course, legacyFor(course).lessons]));
}

/**
 * Every rule the textbook has to satisfy, as a list of messages so a test can
 * show all of them at once. Empty means: the table of contents names each
 * chapter directory exactly once and nothing else; required concepts are taught
 * earlier; every example, problem, remediation, related target, and legacy
 * target exists; both locales exist with the same section ids in the same
 * order; every example set of the course's HDL has a home chapter.
 */
export function validateTextbook(): string[] {
  const errors: string[] = [];
  const registry = concepts();
  const fundamentals = chaptersFor("fundamentals");
  const fundamentalsConcepts = new Set(fundamentals.flatMap((chapter) => chapter.meta.provides));

  for (const course of courses()) {
    const chapters = chaptersFor(course);
    const language = courseLanguage(course);
    const problems = language ? listPracticeProblems("en", language) : [];
    const problemIds = new Set(problems.map((problem) => problem.id));
    const problemOrder = new Map(problems.map((problem) => [problem.id, problem.metadata.order]));
    const taught = new Set<string>(course === "fundamentals" ? [] : fundamentalsConcepts);
    const ids = new Set(chapters.map((chapter) => chapter.id));
    const listed = chapters.map((chapter) => chapter.id);
    if (new Set(listed).size !== listed.length) errors.push(`${course}: course.yaml lists a chapter twice`);
    for (const entry of readdirSync(join(LEARN_DIR, course), { withFileTypes: true })) {
      if (entry.isDirectory() && existsSync(join(LEARN_DIR, course, entry.name, "chapter.yaml")) && !ids.has(entry.name)) {
        errors.push(`${course}/${entry.name}: chapter directory is not in course.yaml`);
      }
    }
    const legacy = legacyFor(course);
    for (const [old, target] of Object.entries(legacy.lessons)) {
      if (!ids.has(target)) errors.push(`${course}: legacy lesson ${old} points at unknown chapter ${target}`);
      if (ids.has(old)) errors.push(`${course}: legacy lesson id ${old} is also a chapter id`);
    }
    for (const [topic, targets] of Object.entries(legacy.docs)) {
      for (const target of targets) if (!ids.has(target)) errors.push(`${course}: legacy docs ${topic} points at unknown chapter ${target}`);
    }
    const homed = new Set<string>();

    chapters.forEach((chapter, index) => {
      const where = `${course}/${chapter.id}`;
      const refs = chapter.meta.examples.map(exampleRef);
      const sources: Partial<Record<Locale, string>> = {};
      for (const locale of LOCALES) {
        const path = join(LEARN_DIR, course, chapter.id, `${locale}.mdx`);
        if (!existsSync(path)) errors.push(`${where}: missing ${locale}.mdx`);
        else sources[locale] = readFileSync(path, "utf-8");
      }
      for (const [locale, source] of Object.entries(sources)) {
        for (const title of unanchoredHeadings(source)) errors.push(`${where}/${locale}: heading "${title}" has no {#id}`);
        const sectionIds = sectionsOf(source).map((section) => section.id);
        if (new Set(sectionIds).size !== sectionIds.length) errors.push(`${where}/${locale}: duplicate section ids`);
        if (/^(#{2,3}) (.+?)\{#([^}]*)\}\s*$/m.test(source) && sectionIds.length === 0) errors.push(`${where}/${locale}: malformed section id marker`);
      }
      if (sources.en && sources.ko) {
        const en = sectionsOf(sources.en).map((section) => `${section.level}:${section.id}`);
        const ko = sectionsOf(sources.ko).map((section) => `${section.level}:${section.id}`);
        if (en.join(" ") !== ko.join(" ")) errors.push(`${where}: ko and en section ids differ (en: ${en.join(" ")}; ko: ${ko.join(" ")})`);
        if (countChecks(sources.en) !== countChecks(sources.ko)) errors.push(`${where}: ko and en have a different number of checks`);
        if (checkIds(sources.en).join(" ") !== checkIds(sources.ko).join(" ")) errors.push(`${where}: ko and en check ids differ`);
        if (checkIds(sources.en).length !== countChecks(sources.en)) errors.push(`${where}: every check needs an id`);
        for (const [, attributes] of sources.en.matchAll(/<Example\b([^>]*)\/>/g)) {
          const id = /\bid="([^"]+)"/.exec(attributes)?.[1];
          const set = /\bset="([^"]+)"/.exec(attributes)?.[1];
          const file = /\bfile="([^"]+)"/.exec(attributes)?.[1];
          const ref = resolveExampleRef(refs, id, set);
          if (!ref) errors.push(`${where}: <Example id=${id} set=${set}> must identify one of ${chapter.meta.examples.join(", ")}`);
          else if (file) {
            const yaml = join(EXAMPLES_DIR, ref.language, ref.set, ref.id, "example.yaml");
            const files = (parse(readFileSync(yaml, "utf-8")) as { files: string[] }).files;
            if (!files.includes(file)) errors.push(`${where}: ${file} is not a file of ${ref.key}`);
          }
        }
      }
      for (const concept of chapter.meta.requires) {
        if (!registry[concept]) errors.push(`${where}: requires unknown concept ${concept}`);
        else if (!taught.has(concept)) errors.push(`${where}: requires ${concept}, which no earlier chapter teaches`);
      }
      for (const concept of chapter.meta.provides) {
        if (!registry[concept]) errors.push(`${where}: provides unknown concept ${concept}`);
        if (taught.has(concept) && !fundamentalsConcepts.has(concept)) errors.push(`${where}: ${concept} is already taught in this course`);
        if (course !== "fundamentals" && fundamentalsConcepts.has(concept)) errors.push(`${where}: ${concept} belongs to the fundamentals`);
        if (course === "fundamentals" && concept.includes("/")) errors.push(`${where}: fundamentals teach language-neutral concepts only`);
        if (language && !concept.startsWith(`${language}/`)) errors.push(`${where}: ${concept} is not a ${language} concept`);
        taught.add(concept);
      }
      for (const key of chapter.meta.examples) {
        const [set, id] = key.split("#");
        if (language && !set.startsWith(`${language}/`)) errors.push(`${where}: example ${key} belongs to another HDL`);
        if (!exampleExists(set, id)) errors.push(`${where}: example ${key} does not exist`);
        else if (!homed.has(key) && sources.en) {
          // The home chapter shows every file, so the figure anchor `#example-<id>` exists where the old docs anchor is sent.
          const [hdl, name] = set.split("/");
          const files = (parse(readFileSync(join(EXAMPLES_DIR, hdl, name, id, "example.yaml"), "utf-8")) as { files: string[] }).files;
          for (const file of files) {
            const shown = [...sources.en.matchAll(/<Example\b([^>]*)\/>/g)].some(([, attributes]) => {
              const tagId = /\bid="([^"]+)"/.exec(attributes)?.[1] ?? (chapter.meta.examples.length === 1 ? id : undefined);
              const tagSet = /\bset="([^"]+)"/.exec(attributes)?.[1];
              return resolveExampleRef(refs, tagId, tagSet)?.key === key && /\bfile="([^"]+)"/.exec(attributes)?.[1] === file;
            });
            if (!shown) errors.push(`${where}: home chapter of ${key} never shows ${file}`);
          }
        }
        homed.add(key);
      }
      for (const problem of chapter.meta.problems) {
        if (!language) errors.push(`${where}: the fundamentals name no Practice problems`);
        else if (!problemIds.has(problem)) errors.push(`${where}: problem ${problem} is not a ${language} Practice problem`);
      }
      if (language) {
        // Launch order and chapter order agree: a chapter lists its problems in launch order.
        const orders = chapter.meta.problems.map((problem) => problemOrder.get(problem) ?? 0);
        if (orders.some((order, index) => index > 0 && order < orders[index - 1])) errors.push(`${where}: problems are not listed in launch order`);
      }
      if (chapter.meta.checkpoint.kind === "run" && chapter.meta.examples.length === 0) errors.push(`${where}: a run checkpoint needs an example`);
      if (chapter.meta.checkpoint.kind === "concept" && sources.en && countChecks(sources.en) < 3) errors.push(`${where}: a concept checkpoint needs at least three checks`);
      for (const remediation of chapter.meta.remediation) {
        if (!fundamentals.some((candidate) => candidate.id === remediation)) errors.push(`${where}: remediation ${remediation} is not a fundamentals chapter`);
      }
      for (const link of chapter.meta.related) {
        const [target, section] = link.split("#");
        const [targetCourse, targetChapter] = target.split("/");
        const known = asCourse(targetCourse);
        const summary = known ? chaptersFor(known).find((candidate) => candidate.id === targetChapter) : undefined;
        if (!summary) errors.push(`${where}: related ${link} is not a chapter`);
        else if (section) {
          const source = readFileSync(join(LEARN_DIR, known!, targetChapter, "en.mdx"), "utf-8");
          if (!sectionsOf(source).some((candidate) => candidate.id === section)) errors.push(`${where}: related ${link} names no section`);
        }
      }
      void index;
    });

    if (language) {
      const setsDir = join(EXAMPLES_DIR, language);
      for (const set of existsSync(setsDir) ? readdirSync(setsDir) : []) {
        const setDir = join(setsDir, set);
        for (const id of readdirSync(setDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)) {
          if (!homed.has(`${language}/${set}#${id}`)) errors.push(`${course}: example ${language}/${set}#${id} has no chapter`);
        }
      }
      for (const problem of problems) {
        const home = chapters.find((chapter) => chapter.meta.problems.includes(problem.id));
        if (!home) errors.push(`${course}: problem ${problem.id} has no chapter`);
        else if (!homed.has(problem.metadata.relatedExample)) errors.push(`${course}: problem ${problem.id} names example ${problem.metadata.relatedExample}, which no chapter shows`);
      }
      // Every old docs topic (= example set) has a destination, so no old address is orphaned.
      for (const set of existsSync(setsDir) ? readdirSync(setsDir) : []) {
        if (!legacy.docs[set]) errors.push(`${course}: legacy.yaml names no chapters for the old docs topic ${set}`);
      }
    }
  }
  return errors;
}
