import Link from "next/link";
import type { ChapterNavigation, ChapterNavigationLink } from "@/lib/docs-navigation";
import { UI, topicLabel, type Locale } from "@/lib/i18n";

type SequenceLinkProps = Readonly<{
  link: ChapterNavigationLink;
  locale: Locale;
  label: string;
  direction: "previous" | "next";
}>;

function SequenceLink({ link, locale, label, direction }: SequenceLinkProps) {
  return (
    <Link
      href={link.href}
      className={`block min-w-0 rounded-md px-3 py-3 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-900/40 ${direction === "next" ? "text-right" : ""}`}
    >
      <span className={`flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-slate-400 ${direction === "next" ? "justify-end" : ""}`}>
        {direction === "previous" && (
          <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.5">
            <path d="m9.5 3.5-4.5 4.5 4.5 4.5M5 8h7" />
          </svg>
        )}
        {label}
        {direction === "next" && (
          <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.5">
            <path d="M6.5 3.5 11 8l-4.5 4.5M4 8h7" />
          </svg>
        )}
      </span>
      <span className="mt-1 block text-pretty font-semibold text-slate-900 [word-break:keep-all] dark:text-slate-100">
        {topicLabel(link.slug, locale)}
      </span>
    </Link>
  );
}

export function DocSequenceNav({
  locale,
  navigation,
}: Readonly<{
  locale: Locale;
  navigation: ChapterNavigation;
}>) {
  const t = UI[locale];

  return (
    <nav aria-label={t.chapterNavigation} className="not-prose mt-14 grid gap-4 border-t border-slate-200 pt-6 dark:border-slate-800 sm:grid-cols-2">
      {navigation.previous && (
        <SequenceLink link={navigation.previous} locale={locale} label={t.previousChapter} direction="previous" />
      )}
      {navigation.next && (
        <div className={navigation.previous ? "" : "sm:col-start-2"}>
          <SequenceLink link={navigation.next} locale={locale} label={t.nextChapter} direction="next" />
        </div>
      )}
    </nav>
  );
}
