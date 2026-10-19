import Link from "next/link";
import { formatCurriculumNumber } from "@/lib/curriculum";
import type { Language, Locale } from "@/lib/i18n";

type RelatedProblem = Readonly<{
  id: string;
  anchorId: string;
  title: string;
  description: string;
  order: number;
}>;

/**
 * The Practice callout under the example that teaches a concept: the problems
 * that apply it, each a link carrying `?from=chapter` so the problem page can
 * offer the way back. The list item ids are the `#practice-<id>` anchors the
 * old reference chapters carried, so those links still land.
 */
export function RelatedPracticeProblems({
  locale,
  language,
  heading,
  intro,
  actionLabel,
  problems,
}: {
  locale: Locale;
  language: Language;
  heading: string;
  intro: string;
  actionLabel: string;
  problems: readonly RelatedProblem[];
}) {
  if (problems.length === 0) return null;

  return (
    <section className={`not-prose mt-14 ${locale === "ko" ? "text-pretty [word-break:keep-all]" : ""}`}>
      <div className="mb-4 flex items-center gap-3">
        <span aria-hidden className="h-px w-6 bg-accent/70" />
        <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">{heading}</h2>
        <span aria-hidden className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
      </div>
      <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">{intro}</p>
      <ul className="mt-4 grid gap-3">
        {problems.map((problem) => (
          <li key={problem.id} id={problem.anchorId} className="scroll-mt-24">
            <Link
              href={`/practice/${locale}/${language}/${problem.id}?from=chapter`}
              data-curriculum-number={formatCurriculumNumber(problem.order)}
              className="group relative block overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 px-5 py-4 transition-[background-color,border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:bg-accent/[0.04] hover:shadow-[0_10px_28px_-18px_rgba(15,23,42,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-slate-800 dark:bg-slate-900/40 dark:hover:border-accent/50 dark:hover:bg-accent/[0.08] dark:hover:shadow-[0_10px_28px_-18px_rgba(0,0,0,0.9)]"
            >
              <span aria-hidden className="absolute inset-y-0 left-0 w-1 origin-bottom scale-y-0 bg-accent transition-transform duration-300 ease-out group-hover:scale-y-100 group-focus-visible:scale-y-100" />
              <div className="min-w-0 transition-transform duration-200 group-hover:translate-x-0.5">
                <h3 className="flex items-baseline gap-3 font-semibold text-slate-900 dark:text-slate-100">
                  <span aria-hidden className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {formatCurriculumNumber(problem.order)}
                  </span>
                  <span>{problem.title}</span>
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{problem.description}</p>
                <span className="mt-3 block font-mono text-[11px] text-accent">{actionLabel}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
