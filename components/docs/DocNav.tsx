"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatCurriculumNumber } from "@/lib/curriculum";
import { LANGUAGE_LABEL, UI, topicLabel, type Locale } from "@/lib/i18n";

/**
 * The chapters of the HDL currently open. Which HDL, and which locale, are the
 * header's job — the rail listed all three and the locale pair as well, which
 * made every entry in the header menu a second copy of something already on
 * screen. One question per surface: the header asks which language, this asks
 * which chapter.
 *
 * Every entry is a next/link, which matters more than it looks: a client
 * navigation re-renders the page under the terminal while leaving it mounted,
 * so an example edited on one doc is still there on the next. A plain anchor
 * would reload the document and throw that away.
 */
export default function DocNav({
  locale,
  language,
  topics,
}: {
  locale: Locale;
  language: string;
  topics: readonly string[];
}) {
  const pathname = usePathname();
  const t = UI[locale];

  return (
    <nav aria-label={t.chapters} className="text-sm">
      <h2 className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {LANGUAGE_LABEL[language as keyof typeof LANGUAGE_LABEL] ?? language}
      </h2>
      <ul className="space-y-px">
        {topics.map((topic, index) => {
          const href = `/docs/${locale}/${language}/${topic}`;
          const current = pathname === href;
          const number = formatCurriculumNumber(index + 1);
          return (
            <li key={topic}>
              <Link
                href={href}
                data-curriculum-number={number}
                aria-current={current ? "page" : undefined}
                className={`grid grid-cols-[2rem_minmax(0,1fr)] gap-1 rounded-md px-2.5 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  current
                    ? "bg-slate-100 font-medium text-accent dark:bg-slate-800/70"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                }`}
              >
                <span aria-hidden className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {number}
                </span>
                <span className="min-w-0">{topicLabel(topic, locale)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
