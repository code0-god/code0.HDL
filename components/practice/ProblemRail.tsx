"use client";

import Link from "next/link";
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { formatCurriculumNumber } from "@/lib/curriculum";
import type { Language, Locale } from "@/lib/i18n";
import {
  PRACTICE_PROGRESS_EVENT,
  readPracticeProgress,
  readPracticeRailScrollTop,
  savePracticeRailScrollTop,
  type PracticeProgress,
} from "@/lib/practice-storage";
import { SolvedMarker } from "./SolvedMarker";

type RailProblem = Readonly<{ id: string; storageId: string; order: number; title: string }>;
type RailGroup = Readonly<{ id: string; label: string; problems: readonly RailProblem[] }>;

let cachedPracticeProgress: PracticeProgress | undefined;

export function ProblemRail({
  locale,
  language,
  label,
  groups,
  currentId,
  solvedLabel,
}: {
  locale: Locale;
  language: Language;
  label: string;
  groups: readonly RailGroup[];
  currentId: string;
  solvedLabel: string;
}) {
  const [progress, setProgress] = useState<PracticeProgress>(() => cachedPracticeProgress ?? {});
  const railRef = useRef<HTMLElement>(null);
  const currentLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const sync = () => {
      const next = readPracticeProgress();
      cachedPracticeProgress = next;
      setProgress(next);
    };
    sync();
    window.addEventListener(PRACTICE_PROGRESS_EVENT, sync);
    return () => window.removeEventListener(PRACTICE_PROGRESS_EVENT, sync);
  }, []);

  useLayoutEffect(() => {
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    const rail = railRef.current;
    const current = currentLinkRef.current;
    if (!rail || !current) return;

    rail.scrollTop = readPracticeRailScrollTop();
    const railRect = rail.getBoundingClientRect();
    const currentRect = current.getBoundingClientRect();
    if (currentRect.top < railRect.top) {
      rail.scrollTop += currentRect.top - railRect.top;
    } else if (currentRect.bottom > railRect.bottom) {
      rail.scrollTop += currentRect.bottom - railRect.bottom;
    }
    savePracticeRailScrollTop(rail.scrollTop);
  }, [currentId]);

  return (
    <nav
      ref={railRef}
      aria-label={label}
      className={`no-scrollbar text-sm [overflow-anchor:none] min-[1440px]:max-h-[calc(100dvh-7.5rem)] min-[1440px]:overflow-y-auto min-[1440px]:overscroll-contain min-[1440px]:pr-2 ${locale === "ko" ? "text-pretty [word-break:keep-all]" : ""}`}
    >
      <h2 className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </h2>
      <div className="grid grid-cols-2 items-start gap-x-2 gap-y-3 sm:grid-cols-3 lg:block lg:space-y-3">
        {groups.filter((group) => group.problems.length > 0).map((group) => (
          <section key={group.id} aria-labelledby={`rail-${group.id}`}>
            <h3 id={`rail-${group.id}`} className="mb-1 px-2.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {group.label.split("·").map((part, index) => (
                <Fragment key={index}>{index > 0 && <>·<wbr /></>}{part}</Fragment>
              ))}
            </h3>
            <ul className="space-y-px">
              {group.problems.map((problem) => {
                const current = problem.id === currentId;
                return (
                  <li key={problem.id}>
                    <Link
                      ref={current ? currentLinkRef : undefined}
                      href={`/practice/${locale}/${language}/${problem.id}`}
                      data-curriculum-number={formatCurriculumNumber(problem.order)}
                      aria-current={current ? "page" : undefined}
                      onClick={() => {
                        const rail = railRef.current;
                        if (rail) savePracticeRailScrollTop(rail.scrollTop);
                      }}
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
                      <SolvedMarker solved={progress[problem.storageId]?.status === "solved"} label={solvedLabel} />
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
