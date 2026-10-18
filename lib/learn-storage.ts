import { z } from "zod";

/**
 * What a reader did in the lessons, kept in this browser only and apart from
 * the Practice keys so nothing there changes shape.
 *
 * Three facts are recorded and never merged: which concept checks were
 * answered correctly, which lesson the reader last opened in each path, and
 * (read from the Practice progress, not written here) whether a graded
 * checkpoint passed. Running an example records nothing.
 */
export const LEARN_CHECKS_KEY = "code0hdl:learn-checks:v1";
export const LEARN_VISITED_KEY = "code0hdl:learn-visited:v1";
export const LEARN_CHECKS_EVENT = "code0hdl:learn-checks";

const CheckEntrySchema = z.strictObject({
  correct: z.boolean(),
  attempts: z.number().int().positive(),
});
/** `${track}/${lessonId}` → check id → result. */
const LearnChecksSchema = z.record(z.string(), z.record(z.string(), CheckEntrySchema));
/** track → last opened lesson id. */
const LearnVisitedSchema = z.record(z.string(), z.string());

export type LearnChecks = Readonly<Record<string, Readonly<Record<string, Readonly<z.infer<typeof CheckEntrySchema>>>>>>;
export type LearnVisited = Readonly<Record<string, string>>;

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

export function readLearnChecks(): LearnChecks {
  return readJson(LEARN_CHECKS_KEY, LearnChecksSchema, EMPTY_CHECKS);
}

/** Records one answer; a check once answered correctly stays correct. Returns false when storage refused. */
export function recordLearnCheck(lessonKey: string, checkId: string, correct: boolean): boolean {
  const checks = readLearnChecks();
  const previous = checks[lessonKey]?.[checkId];
  const next: LearnChecks = {
    ...checks,
    [lessonKey]: {
      ...checks[lessonKey],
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

export function recordLearnVisit(track: string, lessonId: string): boolean {
  return writeJson(LEARN_VISITED_KEY, { ...readLearnVisited(), [track]: lessonId });
}
