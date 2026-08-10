"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatCurriculumNumber } from "@/lib/curriculum";
import type { Locale } from "@/lib/i18n";
import {
  PRACTICE_PROGRESS_EVENT,
  readPracticeProgress,
  type PracticeProgress,
} from "@/lib/practice-storage";
import { SolvedMarker } from "./SolvedMarker";

type RailProblem = Readonly<{ id: string; order: number; title: string }>;
type RailGroup = Readonly<{ id: string; label: string; problems: readonly RailProblem[] }>;

export function ProblemRail({
  locale,
  label,
  groups,
  currentId,
  solvedLabel,
}: {
  locale: Locale;
  label: string;
  groups: readonly RailGroup[];
  currentId: string;
  solvedLabel: string;
}) {
  const [progress, setProgress] = useState<PracticeProgress>({});

  useEffect(() => {
    const sync = () => setProgress(readPracticeProgress());
    sync();
    window.addEventListener(PRACTICE_PROGRESS_EVENT, sync);
    return () => window.removeEventListener(PRACTICE_PROGRESS_EVENT, sync);
  }, []);

  return (
    <nav aria-label={label} className="text-sm">
      <h2 className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </h2>
      <div className="grid grid-cols-2 items-start gap-x-2 gap-y-3 sm:grid-cols-3 lg:block lg:space-y-3">
        {groups.filter((group) => group.problems.length > 0).map((group) => (
          <section key={group.id} aria-labelledby={`rail-${group.id}`}>
            <h3 id={`rail-${group.id}`} className="mb-1 px-2.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {group.label}
            </h3>
            <ul className="space-y-px">
              {group.problems.map((problem) => {
                const current = problem.id === currentId;
                return (
                  <li key={problem.id}>
                    <Link
                      href={`/practice/${locale}/bsv/${problem.id}`}
                      data-curriculum-number={formatCurriculumNumber(problem.order)}
                      aria-current={current ? "page" : undefined}
                      className={`flex items-start justify-between gap-2 rounded-md px-2.5 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        current
                          ? "bg-slate-100 font-medium text-accent dark:bg-slate-800/70"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                      }`}
                    >
                      <span className={`grid min-w-0 grid-cols-[1.75rem_minmax(0,1fr)] gap-1 ${locale === "ko" ? "text-pretty [word-break:keep-all]" : ""}`}>
                        <span aria-hidden className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {formatCurriculumNumber(problem.order)}
                        </span>
                        <span>{problem.title}</span>
                      </span>
                      <SolvedMarker solved={progress[problem.id]?.status === "solved"} label={solvedLabel} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  );
}
