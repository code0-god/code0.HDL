import Link from "next/link";
import { topicsFor } from "@/lib/docs";
import {
  LANGUAGES,
  LANGUAGE_BLURB,
  LANGUAGE_LABEL,
  UI,
  topicLabel,
  type Locale,
} from "@/lib/i18n";

/** How many chapters a card names before it stops and links to the rest. */
const SHOWN = 3;

/**
 * Three ways in, one per language.
 *
 * The flat list this replaced was a good index and a poor first screen: thirty
 * links of equal weight, with no way to tell what a language is for before
 * clicking one. A card names the language, says what its chapters are about,
 * and shows the first few by name — enough to choose with, and every chapter is
 * still one click from the rail once inside.
 */
export default function HomeLanguageCards({ locale }: { locale: Locale }) {
  const t = UI[locale];

  const shelves = LANGUAGES.map((language) => ({
    language,
    topics: topicsFor(language),
  })).filter((shelf) => shelf.topics.length > 0);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {shelves.map(({ language, topics }) => (
        <section
          key={language}
          className="flex flex-col rounded-xl border border-slate-200 p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
        >
          <h3 className="font-mono text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {LANGUAGE_LABEL[language]}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {LANGUAGE_BLURB[locale][language]}
          </p>

          <ul className="-mx-2 mt-4 space-y-px">
            {topics.slice(0, SHOWN).map((topic) => (
              <li key={topic}>
                <Link
                  href={`/docs/${locale}/${language}/${topic}`}
                  className="block rounded-md px-2 py-1 text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                >
                  {topicLabel(topic, locale)}
                </Link>
              </li>
            ))}
          </ul>

          <Link
            href={`/docs/${locale}/${language}/${topics[0]}`}
            className="mt-4 inline-flex items-center gap-1 self-start rounded-sm text-sm text-accent transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {t.homeChaptersLink}
            {topics.length > SHOWN && (
              <span className="text-slate-500 dark:text-slate-400"> ({topics.length})</span>
            )}
            <svg
              viewBox="0 0 12 12"
              aria-hidden="true"
              className="h-3 w-3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6h6M6.5 3.5 9 6l-2.5 2.5" />
            </svg>
          </Link>
        </section>
      ))}
    </div>
  );
}
