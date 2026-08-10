"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { formatCurriculumNumber } from "@/lib/curriculum";
import {
  PRACTICE_PROGRESS_EVENT,
  readPracticeProgress,
  type PracticeProgress,
} from "@/lib/practice-storage";
import { SolvedMarker } from "./SolvedMarker";
import type { PracticeKind } from "@/lib/practice";

type PracticeListProblem = Readonly<{
  id: string;
  order: number;
  title: string;
  description: string;
  kind: PracticeKind;
}>;

type PracticeListGroup = Readonly<{
  id: string;
  label: string;
  /** Absent for a chapter whose problems need no line of their own. */
  description: string | undefined;
  countLabel: string;
  problems: readonly PracticeListProblem[];
}>;

export function PracticeProblemList({
  locale,
  groups,
  openLabel,
  solvedLabel,
  kindLabels,
}: {
  locale: Locale;
  groups: readonly PracticeListGroup[];
  openLabel: string;
  solvedLabel: string;
  kindLabels: Readonly<Record<PracticeKind, string>>;
}) {
  const [progress, setProgress] = useState<PracticeProgress>({});

  useEffect(() => {
    const sync = () => setProgress(readPracticeProgress());
    sync();
    window.addEventListener(PRACTICE_PROGRESS_EVENT, sync);
    return () => window.removeEventListener(PRACTICE_PROGRESS_EVENT, sync);
  }, []);

  return (
    <div className="mt-12 space-y-12">
      {groups.filter((group) => group.problems.length > 0).map((group) => (
        <section key={group.id} id={group.id} aria-labelledby={`${group.id}-heading`} className="scroll-mt-20">
          <div className={`mb-4 min-w-0 ${locale === "ko" ? "text-pretty [word-break:keep-all]" : ""}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id={`${group.id}-heading`} className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {group.label}
              </h2>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{group.countLabel}</span>
            </div>
            {group.description && (
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">{group.description}</p>
            )}
          </div>
          <ol className="divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {group.problems.map((problem) => (
              <li key={problem.id}>
                <Link
                  href={`/practice/${locale}/bsv/${problem.id}`}
                  data-curriculum-number={formatCurriculumNumber(problem.order)}
                  className="group grid min-w-0 gap-2 py-5 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-900/40 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:items-center sm:px-3"
                >
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {formatCurriculumNumber(problem.order)}
                  </span>
                  <span className={`min-w-0 ${locale === "ko" ? "text-pretty [word-break:keep-all]" : ""}`}>
                    <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {kindLabels[problem.kind]}
                    </span>
                    <span className="block font-semibold text-slate-900 group-hover:text-accent dark:text-slate-100">
                      {problem.title}
                    </span>
                    <span className="mt-1 block max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {problem.description}
                    </span>
                  </span>
                  <span className="flex items-center justify-between gap-4 sm:justify-end">
                    <span className="font-mono text-[11px] text-accent">{openLabel}</span>
                    <SolvedMarker solved={progress[problem.id]?.status === "solved"} label={solvedLabel} reserve />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
