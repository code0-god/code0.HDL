"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatCurriculumNumber } from "@/lib/curriculum";
import type { Locale } from "@/lib/i18n";
import type { PracticeKind } from "@/lib/practice";
import {
  PRACTICE_DRAFT_CHANGE_EVENT,
  PRACTICE_PROGRESS_EVENT,
  isPracticeStorageEvent,
  readPracticeDrafts,
  readPracticeProgress,
} from "@/lib/practice-storage";
import { PRACTICE_COPY } from "./copy";
import { createPracticeIndexModel, type PracticeIndexModel } from "./practice-index-model";
import { SolvedMarker } from "./SolvedMarker";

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
  const [model, setModel] = useState<PracticeIndexModel>(() => createPracticeIndexModel(groups, {}, {}));
  const copy = PRACTICE_COPY[locale];
  const visibleGroups = groups.filter((group) => group.problems.length > 0);
  const continueGroup = visibleGroups.find((group) =>
    group.problems.some((problem) => problem.id === model.continueProblemId)
  );
  const continueProblem = continueGroup?.problems.find((problem) => problem.id === model.continueProblemId);

  useEffect(() => {
    const sync = () => setModel(createPracticeIndexModel(groups, readPracticeProgress(), readPracticeDrafts()));
    const syncStorage = (event: StorageEvent) => {
      if (isPracticeStorageEvent(event)) sync();
    };
    sync();
    window.addEventListener(PRACTICE_PROGRESS_EVENT, sync);
    window.addEventListener(PRACTICE_DRAFT_CHANGE_EVENT, sync);
    window.addEventListener("storage", syncStorage);
    return () => {
      window.removeEventListener(PRACTICE_PROGRESS_EVENT, sync);
      window.removeEventListener(PRACTICE_DRAFT_CHANGE_EVENT, sync);
      window.removeEventListener("storage", syncStorage);
    };
  }, [groups]);

  return (
    <div className="mt-12 space-y-12">
      {continueProblem && continueGroup && (
        <Link
          href={`/practice/${locale}/bsv/${continueProblem.id}`}
          data-practice-continue
          data-curriculum-number={formatCurriculumNumber(continueProblem.order)}
          className="group grid min-w-0 gap-2 border-y border-slate-200 py-4 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-slate-800 dark:hover:bg-slate-900/40 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:items-center sm:px-3"
        >
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {formatCurriculumNumber(continueProblem.order)}
          </span>
          <span className={`min-w-0 ${locale === "ko" ? "text-pretty [word-break:keep-all]" : ""}`}>
            <span data-practice-title className="block font-semibold text-slate-900 group-hover:text-accent dark:text-slate-100">
              {continueProblem.title}
            </span>
            <span data-practice-group className="mt-1 block text-sm text-slate-600 dark:text-slate-400">{continueGroup.label}</span>
          </span>
          <span className="font-mono text-[11px] text-accent">{copy.continuePractice}</span>
        </Link>
      )}

      <details data-practice-chapter-jump className="border-y border-slate-200 py-3 dark:border-slate-800">
        <summary className="cursor-pointer font-mono text-xs text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-300">
          {copy.chapterJump}
        </summary>
        <nav aria-label={copy.chapterJump} className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 md:grid-cols-2 xl:grid-cols-4">
          {visibleGroups.map((group) => (
            <a
              key={group.id}
              href={`#${group.id}`}
              className={`min-w-0 py-1 text-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${locale === "ko" ? "text-pretty [word-break:keep-all]" : ""}`}
            >
              {group.label}
            </a>
          ))}
        </nav>
      </details>

      {groups.filter((group) => group.problems.length > 0).map((group) => (
        <section key={group.id} id={group.id} tabIndex={-1} aria-labelledby={`${group.id}-heading`} className="scroll-mt-20">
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
            {group.problems.map((problem) => {
              const status = model.statusByProblemId[problem.id] ?? "untouched";
              return (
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
                      <span data-practice-title className="block font-semibold text-slate-900 group-hover:text-accent dark:text-slate-100">
                        {problem.title}
                      </span>
                      <span className="mt-1 block max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {problem.description}
                      </span>
                    </span>
                    <span className="flex items-center justify-between gap-4 sm:justify-end">
                      <span className="font-mono text-[11px] text-accent">{openLabel}</span>
                      {status === "solved" ? (
                        <span data-practice-status="solved"><SolvedMarker solved label={solvedLabel} /></span>
                      ) : status === "in-progress" ? (
                        <span data-practice-status="in-progress" className="font-mono text-[11px] text-slate-600 dark:text-slate-400">{copy.inProgress}</span>
                      ) : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
