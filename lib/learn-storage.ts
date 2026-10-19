import { z } from "zod";

/**
 * What a reader did in the textbook, kept in this browser only and apart from
 * the Practice keys so nothing there changes shape.
 *
 * Three facts are recorded and never merged: which checks were answered
 * correctly (per course and chapter), which chapter the reader last opened in
 * each course, and (read from the Practice progress, not written here) whether
 * a graded checkpoint passed. Running an example records nothing, and opening
 * a chapter from a search result does not move the continue position.
 *
 * Version 2 keys the records by `course/chapter`. Version 1 keyed them by
 * `track/lesson`; `migrateLearnStorage` carries v1 into v2 through the legacy
 * lesson map, keeps v1 untouched, and gives the same result when run again.
 */
export const LEARN_CHECKS_KEY = "code0hdl:learn-checks:v2";
export const LEARN_VISITED_KEY = "code0hdl:learn-visited:v2";
export const LEARN_CHECKS_V1_KEY = "code0hdl:learn-checks:v1";
export const LEARN_VISITED_V1_KEY = "code0hdl:learn-visited:v1";
export const LEARN_CHECKS_EVENT = "code0hdl:learn-checks";

const CheckEntrySchema = z.strictObject({
  correct: z.boolean(),
  attempts: z.number().int().positive(),
});
/** `${course}/${chapterId}` → check id → result. */
const LearnChecksSchema = z.record(z.string(), z.record(z.string(), CheckEntrySchema));
/** course → last opened chapter id. */
const LearnVisitedSchema = z.record(z.string(), z.string());

export type LearnChecks = Readonly<Record<string, Readonly<Record<string, Readonly<z.infer<typeof CheckEntrySchema>>>>>>;
export type LearnVisited = Readonly<Record<string, string>>;
/** Old lesson id → chapter id, per course, as learn/<course>/legacy.yaml states it. */
export type LegacyLessonMap = Readonly<Record<string, Readonly<Record<string, string>>>>;

const EMPTY_CHECKS: LearnChecks = Object.freeze({});
const EMPTY_VISITED: LearnVisited = Object.freeze({});

function readJson<T>(key: string, schema: z.ZodType<T>, empty: T): T {
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return empty;
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : empty;
  } catch (error) {
    if (error instanceof DOMException || error instanceof Error) return empty;
    throw error;
  }
}

function writeJson(key: string, value: unknown): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    if (error instanceof DOMException || error instanceof Error) return false;
    throw error;
  }
}

/** A chapter's checks as the union of what its former lessons recorded; a check once correct stays correct. */
function mergeChecks(into: Record<string, Record<string, { correct: boolean; attempts: number }>>, key: string, checks: Readonly<Record<string, { correct: boolean; attempts: number }>>): void {
  const target = { ...(into[key] ?? {}) };
  for (const [id, entry] of Object.entries(checks)) {
    const existing = target[id];
    target[id] = existing
      ? { correct: existing.correct || entry.correct, attempts: Math.max(existing.attempts, entry.attempts) }
      : { ...entry };
  }
  into[key] = target;
}

/**
 * Pure: the v2 records that v1 plus whatever v2 already holds amount to. A v1
 * key `track/lesson` maps through the legacy table to `course/chapter`; a key
 * that is already a chapter key maps to itself; a key that matches nothing is
 * left out (it names a lesson that no longer exists in any form). Running it on
 * its own output changes nothing.
 */
export function migratedLearnStorage(
  v1: { checks: LearnChecks; visited: LearnVisited },
  v2: { checks: LearnChecks; visited: LearnVisited },
  legacy: LegacyLessonMap,
  chapters: Readonly<Record<string, readonly string[]>>
): { checks: LearnChecks; visited: LearnVisited } {
  const chapterKey = (key: string): string | null => {
    const [course, id] = key.split("/");
    if (!course || !id) return null;
    if (chapters[course]?.includes(id)) return key;
    const mapped = legacy[course]?.[id];
    return mapped ? `${course}/${mapped}` : null;
  };
  const checks: Record<string, Record<string, { correct: boolean; attempts: number }>> = {};
  for (const [key, entries] of Object.entries(v1.checks)) {
    const target = chapterKey(key);
    if (target) mergeChecks(checks, target, entries);
  }
  for (const [key, entries] of Object.entries(v2.checks)) mergeChecks(checks, key, entries);
  const visited: Record<string, string> = {};
  for (const [course, id] of Object.entries(v1.visited)) {
    const target = chapterKey(`${course}/${id}`);
    if (target) visited[course] = target.split("/")[1];
  }
  Object.assign(visited, v2.visited);
  return { checks, visited };
}

/** Carries v1 into v2 in this browser. Safe to call on every page; v1 is never removed. */
export function migrateLearnStorage(legacy: LegacyLessonMap, chapters: Readonly<Record<string, readonly string[]>>): void {
  if (typeof window === "undefined") return;
  const v1 = { checks: readJson(LEARN_CHECKS_V1_KEY, LearnChecksSchema, EMPTY_CHECKS), visited: readJson(LEARN_VISITED_V1_KEY, LearnVisitedSchema, EMPTY_VISITED) };
  if (Object.keys(v1.checks).length === 0 && Object.keys(v1.visited).length === 0) return;
  const v2 = { checks: readLearnChecks(), visited: readLearnVisited() };
  const next = migratedLearnStorage(v1, v2, legacy, chapters);
  if (JSON.stringify(next.checks) !== JSON.stringify(v2.checks)) writeJson(LEARN_CHECKS_KEY, next.checks);
  if (JSON.stringify(next.visited) !== JSON.stringify(v2.visited)) writeJson(LEARN_VISITED_KEY, next.visited);
}

export function readLearnChecks(): LearnChecks {
  return readJson(LEARN_CHECKS_KEY, LearnChecksSchema, EMPTY_CHECKS);
}

/** Records one answer; a check once answered correctly stays correct. Returns false when storage refused. */
export function recordLearnCheck(chapterKey: string, checkId: string, correct: boolean): boolean {
  const checks = readLearnChecks();
  const previous = checks[chapterKey]?.[checkId];
  const next: LearnChecks = {
    ...checks,
    [chapterKey]: {
      ...checks[chapterKey],
      [checkId]: { correct: correct || previous?.correct === true, attempts: (previous?.attempts ?? 0) + 1 },
    },
  };
  if (!writeJson(LEARN_CHECKS_KEY, next)) return false;
  window.dispatchEvent(new CustomEvent(LEARN_CHECKS_EVENT));
  return true;
}

export function readLearnVisited(): LearnVisited {
  return readJson(LEARN_VISITED_KEY, LearnVisitedSchema, EMPTY_VISITED);
}

export function recordLearnVisit(course: string, chapterId: string): boolean {
  return writeJson(LEARN_VISITED_KEY, { ...readLearnVisited(), [course]: chapterId });
}
