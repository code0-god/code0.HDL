"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LEARN_COPY } from "@/components/learn/copy";
import { LANGUAGE_LABEL, asLanguage, type Locale } from "@/lib/i18n";
import type { SearchAliases, SearchEntry } from "@/lib/search";
import { searchTextbook } from "@/lib/search-model";

export default function Search({ locale: known, index, aliases }: {
  locale: Locale; index: SearchEntry[]; aliases: SearchAliases;
}) {
  const query = (useSearchParams().get("q") ?? "").trim().slice(0, 100);
  const copy = LEARN_COPY[known];
  const keepAll = known === "ko" ? "text-pretty [word-break:keep-all]" : "";
  const hits = searchTextbook(index, query, 40, aliases);

  return (
    <>
      <div className={`mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14 ${keepAll}`}>
        <header>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{copy.searchTitle}</h1>
          <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{copy.searchLead}</p>
        </header>
        <form method="get" role="search" className="mt-6 flex flex-wrap gap-2">
          <label htmlFor="learn-search" className="sr-only">{copy.search}</label>
          <input
            id="learn-search"
            name="q"
            type="search"
            defaultValue={query}
            placeholder={copy.searchPlaceholder}
            autoComplete="off"
            autoFocus
            className="min-h-11 min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 text-base text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <button type="submit" className="inline-flex min-h-11 items-center rounded-md bg-accent px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-[#14181d]">
            {copy.search}
          </button>
        </form>

        <section aria-live="polite" aria-labelledby="search-results" className="mt-8">
          <h2 id="search-results" className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {query.length === 0 ? copy.searchNoQuery : query.length < 2 ? copy.searchNoQuery : hits.length === 0 ? copy.searchNoResults(query) : copy.searchResults(hits.length)}
          </h2>
          {hits.length > 0 && (
            <ol data-search-results className="mt-3 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {hits.map(({ entry }) => {
                const language = asLanguage(entry.course);
                return (
                  <li key={entry.href}>
                    <Link href={entry.href} data-search-result className="group block min-w-0 py-3 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-900/40 sm:px-3">
                      <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {language ? LANGUAGE_LABEL[language] : copy.fundamentalsLabel} · {copy.chapterNumber(entry.number)}
                      </span>
                      <span className="mt-0.5 block font-semibold text-slate-900 group-hover:text-accent dark:text-slate-100">{entry.chapterTitle}</span>
                      {entry.sectionTitle && (
                        <span className="mt-0.5 block text-sm text-slate-600 dark:text-slate-400">
                          <span className="text-slate-400 dark:text-slate-500">{copy.searchInSection} · </span>{entry.sectionTitle}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
        <p className="mt-10 text-sm text-slate-500 dark:text-slate-400">
          <Link href={`/learn/${known}`} className="rounded-sm text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">{copy.learnTitle}</Link>
        </p>
      </div>
    </>
  );
}
