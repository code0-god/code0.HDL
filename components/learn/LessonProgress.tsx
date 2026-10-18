"use client";

import { useEffect, useState } from "react";
import { LEARN_CHECKS_EVENT, readLearnChecks, recordLearnVisit } from "@/lib/learn-storage";
import { PRACTICE_PROGRESS_EVENT, readPracticeProgress } from "@/lib/practice-storage";
import type { Locale } from "@/lib/i18n";
import { LEARN_COPY } from "./copy";
import { STATUS_OK } from "./lab-styles";

/**
 * What this browser remembers about a lesson, as separate facts: how many of
 * its checks were answered correctly, and whether its graded problem passed.
 * Neither implies the other and running an example records nothing, so no
 * line here says "complete".
 */
export default function LessonProgress({
  lessonKey,
  totalChecks,
  gradeStorageId,
  locale,
  recordVisit,
}: {
  lessonKey: string;
  totalChecks: number;
  gradeStorageId?: string;
  locale: Locale;
  /** Set on the lesson page itself, so the path index can offer to continue here. */
  recordVisit?: Readonly<{ track: string; lessonId: string }>;
}) {
  const copy = LEARN_COPY[locale];
  const [correct, setCorrect] = useState<number | null>(null);
  const [passed, setPassed] = useState<boolean | null>(null);

  useEffect(() => {
    const read = () => {
      setCorrect(Object.values(readLearnChecks()[lessonKey] ?? {}).filter((entry) => entry.correct).length);
      if (gradeStorageId) setPassed(readPracticeProgress()[gradeStorageId]?.status === "solved");
    };
    read();
    if (recordVisit) recordLearnVisit(recordVisit.track, recordVisit.lessonId);
    window.addEventListener(LEARN_CHECKS_EVENT, read);
    window.addEventListener(PRACTICE_PROGRESS_EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(LEARN_CHECKS_EVENT, read);
      window.removeEventListener(PRACTICE_PROGRESS_EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, [lessonKey, gradeStorageId, recordVisit]);

  if (correct === null) return <span data-learn-progress className="block min-h-5" />;
  return (
    <span data-learn-progress className="block space-y-0.5 text-xs text-slate-600 dark:text-slate-400">
      {totalChecks > 0 && (
        <span className={`block ${correct === totalChecks ? STATUS_OK : ""}`}>{correct === totalChecks && "✓ "}{copy.checksProgress(correct, totalChecks)}</span>
      )}
      {gradeStorageId && passed !== null && (
        <span className={`block ${passed ? STATUS_OK : ""}`}>{passed ? `✓ ${copy.gradePassed}` : copy.gradeNotYet}</span>
      )}
    </span>
  );
}
