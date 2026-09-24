import { z } from "zod";

export const PRACTICE_PROGRESS_KEY = "code0hdl:practice-progress:v1";
export const PRACTICE_DRAFTS_KEY = "code0hdl:practice-drafts:v1";
export const PRACTICE_RAIL_SCROLL_KEY = "code0hdl:practice-rail-scroll:v1";
export const PRACTICE_SPLIT_PERCENT_KEY = "code0hdl:practice-split-percent:v1";
export const PRACTICE_PROGRESS_EVENT = "code0hdl:practice-progress";
export const PRACTICE_DRAFT_CHANGE_EVENT = "code0hdl:practice-draft-change";
export const PRACTICE_SPLIT_DEFAULT_PERCENT = 40;
export const PRACTICE_SPLIT_MIN_PERCENT = 25;
export const PRACTICE_SPLIT_MAX_PERCENT = 60;

const ProgressEntrySchema = z.strictObject({
  status: z.enum(["attempted", "solved"]),
  attempts: z.number().int().positive(),
});
const PracticeProgressSchema = z.record(z.string(), ProgressEntrySchema);
const PracticeDraftsSchema = z.record(z.string(), z.string());
const PracticeRailScrollSchema = z.number().nonnegative();
const PracticeSplitPercentSchema = z.number()
  .min(PRACTICE_SPLIT_MIN_PERCENT)
  .max(PRACTICE_SPLIT_MAX_PERCENT);

export type PracticeProgress = Readonly<
  Record<string, Readonly<z.infer<typeof ProgressEntrySchema>>>
>;
export type PracticeDrafts = Readonly<Record<string, string>>;
export type PracticeDraftChangeEvent = CustomEvent<Readonly<{ problemId: string }>>;

const EMPTY_PROGRESS: PracticeProgress = Object.freeze({});
const EMPTY_DRAFTS: PracticeDrafts = Object.freeze({});

function parseProgress(raw: string | null): PracticeProgress {
  if (raw === null) return EMPTY_PROGRESS;
  try {
    const value: unknown = JSON.parse(raw);
    const parsed = PracticeProgressSchema.safeParse(value);
    return parsed.success ? parsed.data : EMPTY_PROGRESS;
  } catch (error) {
    if (error instanceof DOMException || error instanceof Error) return EMPTY_PROGRESS;
    throw error;
  }
}

function parseDrafts(raw: string | null): PracticeDrafts {
  if (raw === null) return EMPTY_DRAFTS;
  try {
    const value: unknown = JSON.parse(raw);
    const parsed = PracticeDraftsSchema.safeParse(value);
    return parsed.success ? parsed.data : EMPTY_DRAFTS;
  } catch (error) {
    if (error instanceof DOMException || error instanceof Error) return EMPTY_DRAFTS;
    throw error;
  }
}

export function readPracticeProgress(): PracticeProgress {
  if (typeof window === "undefined") return EMPTY_PROGRESS;
  try {
    return parseProgress(window.localStorage.getItem(PRACTICE_PROGRESS_KEY));
  } catch (error) {
    if (error instanceof DOMException || error instanceof Error) return EMPTY_PROGRESS;
    throw error;
  }
}

function writePracticeProgress(progress: PracticeProgress): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(PRACTICE_PROGRESS_KEY, JSON.stringify(progress));
    return true;
  } catch (error) {
    if (error instanceof DOMException || error instanceof Error) return false;
    throw error;
  }
}

export function recordPracticeAttempt(problemId: string, passed: boolean): PracticeProgress {
  const progress = readPracticeProgress();
  const previous = progress[problemId];
  const next: PracticeProgress = {
    ...progress,
    [problemId]: {
      status: passed || previous?.status === "solved" ? "solved" : "attempted",
      attempts: (previous?.attempts ?? 0) + 1,
    },
  };
  if (!writePracticeProgress(next)) return EMPTY_PROGRESS;
  window.dispatchEvent(new CustomEvent(PRACTICE_PROGRESS_EVENT));
  return next;
}

export function readPracticeDrafts(): PracticeDrafts {
  if (typeof window === "undefined") return EMPTY_DRAFTS;
  try {
    return parseDrafts(window.localStorage.getItem(PRACTICE_DRAFTS_KEY));
  } catch (error) {
    if (error instanceof DOMException || error instanceof Error) return EMPTY_DRAFTS;
    throw error;
  }
}

function writePracticeDrafts(drafts: PracticeDrafts): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(PRACTICE_DRAFTS_KEY, JSON.stringify(drafts));
    return true;
  } catch (error) {
    if (error instanceof DOMException || error instanceof Error) return false;
    throw error;
  }
}

export function readPracticeDraft(problemId: string): string | null {
  return readPracticeDrafts()[problemId] ?? null;
}

export function savePracticeDraft(problemId: string, source: string): boolean {
  if (!writePracticeDrafts({ ...readPracticeDrafts(), [problemId]: source })) return false;
  window.dispatchEvent(new CustomEvent<Readonly<{ problemId: string }>>(
    PRACTICE_DRAFT_CHANGE_EVENT,
    { detail: { problemId } },
  ));
  return true;
}

export function clearPracticeDraft(problemId: string): boolean {
  const next = Object.fromEntries(
    Object.entries(readPracticeDrafts()).filter(([id]) => id !== problemId),
  );
  if (!writePracticeDrafts(next)) return false;
  window.dispatchEvent(new CustomEvent<Readonly<{ problemId: string }>>(
    PRACTICE_DRAFT_CHANGE_EVENT,
    { detail: { problemId } },
  ));
  return true;
}

export function isPracticeStorageEvent(event: Pick<StorageEvent, "key">): boolean {
  return event.key === PRACTICE_PROGRESS_KEY || event.key === PRACTICE_DRAFTS_KEY;
}

export function readPracticeRailScrollTop(): number {
  if (typeof window === "undefined") return 0;
  try {
    const parsed = PracticeRailScrollSchema.safeParse(
      Number(window.sessionStorage.getItem(PRACTICE_RAIL_SCROLL_KEY) ?? 0),
    );
    return parsed.success ? parsed.data : 0;
  } catch (error) {
    if (error instanceof DOMException || error instanceof Error) return 0;
    throw error;
  }
}

export function savePracticeRailScrollTop(scrollTop: number): boolean {
  if (typeof window === "undefined") return false;
  const parsed = PracticeRailScrollSchema.safeParse(scrollTop);
  if (!parsed.success) return false;
  try {
    window.sessionStorage.setItem(PRACTICE_RAIL_SCROLL_KEY, String(parsed.data));
    return true;
  } catch (error) {
    if (error instanceof DOMException || error instanceof Error) return false;
    throw error;
  }
}

export function readPracticeSplitPercent(): number {
  if (typeof window === "undefined") return PRACTICE_SPLIT_DEFAULT_PERCENT;
  try {
    const raw = window.sessionStorage.getItem(PRACTICE_SPLIT_PERCENT_KEY);
    if (raw === null) return PRACTICE_SPLIT_DEFAULT_PERCENT;
    const parsed = PracticeSplitPercentSchema.safeParse(Number(raw));
    return parsed.success ? parsed.data : PRACTICE_SPLIT_DEFAULT_PERCENT;
  } catch (error) {
    if (error instanceof DOMException || error instanceof Error) {
      return PRACTICE_SPLIT_DEFAULT_PERCENT;
    }
    throw error;
  }
}

export function savePracticeSplitPercent(percent: number): boolean {
  if (typeof window === "undefined") return false;
  const parsed = PracticeSplitPercentSchema.safeParse(percent);
  if (!parsed.success) return false;
  try {
    window.sessionStorage.setItem(PRACTICE_SPLIT_PERCENT_KEY, String(parsed.data));
    return true;
  } catch (error) {
    if (error instanceof DOMException || error instanceof Error) return false;
    throw error;
  }
}
