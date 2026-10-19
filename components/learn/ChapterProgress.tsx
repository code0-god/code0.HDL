"use client";

import { useEffect, useState } from "react";
import { LEARN_CHECKS_EVENT, migrateLearnStorage, readLearnChecks, recordLearnVisit, type LegacyLessonMap } from "@/lib/learn-storage";
import { PRACTICE_PROGRESS_EVENT, readPracticeProgress } from "@/lib/practice-storage";
import type { Locale } from "@/lib/i18n";
import { LEARN_COPY } from "./copy";
import { STATUS_OK } from "./lab-styles";

/**
 * What this browser remembers about a chapter, as separate facts: how many of
 * its checks were answered correctly, and whether its graded problem passed.
 * Neither implies the other and running an example records nothing, so no
 * line here says "complete". On a chapter page it also carries the one-time
 * migration of the older lesson records and records the visit, unless the
 * page was reached from a search result.
 */
export default function ChapterProgress({
  chapterKey,
  checkIds,
  gradeStorageId,
  locale,
  recordVisit,
  migration,
  compact = false,
}: {
  chapterKey: string;
  /** The chapter's current check ids; answers stored under any other id do not count. */
  checkIds: readonly string[];
  gradeStorageId?: string;
  locale: Locale;
  /** Set on the chapter page itself, so the course page can offer to continue here. */
  recordVisit?: Readonly<{ course: string; chapterId: string }>;
  /** The legacy lesson map and the chapter ids per course, for carrying v1 records forward. */
  migration?: Readonly<{ legacy: LegacyLessonMap; chapters: Readonly<Record<string, readonly string[]>> }>;
  /** One short status word instead of the two lines, for a table of contents. */
  compact?: boolean;
}) {
  const copy = LEARN_COPY[locale];
  const [correct, setCorrect] = useState<number | null>(null);
  const [passed, setPassed] = useState<boolean | null>(null);
  // A stable dependency for the effect: the ids themselves, not the array's identity.
  const checkKey = checkIds.join(" ");

  useEffect(() => {
    if (migration) migrateLearnStorage(migration.legacy, migration.chapters);
    const read = () => {
      const answered = readLearnChecks()[chapterKey] ?? {};
      setCorrect(checkKey.split(" ").filter((id) => id && answered[id]?.correct === true).length);
      if (gradeStorageId) setPassed(readPracticeProgress()[gradeStorageId]?.status === "solved");
    };
    read();
    // A chapter opened from a search result is a lookup, not a step along the course.
    const fromSearch = new URLSearchParams(window.location.search).get("from") === "search";
    if (recordVisit && !fromSearch) recordLearnVisit(recordVisit.course, recordVisit.chapterId);
    window.addEventListener(LEARN_CHECKS_EVENT, read);
    window.addEventListener(PRACTICE_PROGRESS_EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(LEARN_CHECKS_EVENT, read);
      window.removeEventListener(PRACTICE_PROGRESS_EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, [chapterKey, checkKey, gradeStorageId, recordVisit, migration]);

  if (correct === null) return <span data-learn-progress className="block min-h-5" />;
  const totalChecks = checkIds.length;
  const allChecks = totalChecks > 0 && correct === totalChecks;
  if (compact) {
    const started = correct > 0 || passed === true;
    const label = allChecks && (passed === null || passed) ? copy.progressChecksDone : started ? copy.progressStarted : copy.progressNone;
    return (
      <span data-learn-progress data-learn-progress-state={allChecks ? "checks-done" : started ? "started" : "none"} className={`text-xs ${allChecks ? STATUS_OK : "text-slate-500 dark:text-slate-400"}`}>
        {allChecks && "✓ "}{label}
      </span>
    );
  }
  return (
    <span data-learn-progress className="block space-y-0.5 text-xs text-slate-600 dark:text-slate-400">
      {totalChecks > 0 && (
        <span className={`block ${allChecks ? STATUS_OK : ""}`}>{allChecks && "✓ "}{copy.checksProgress(correct, totalChecks)}</span>
      )}
      {gradeStorageId && passed !== null && (
        <span className={`block ${passed ? STATUS_OK : ""}`}>{passed ? `✓ ${copy.gradePassed}` : copy.gradeNotYet}</span>
      )}
    </span>
  );
}
