import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteFooter from "@/components/chrome/SiteFooter";
import CourseCards from "@/components/docs/CourseCards";
import { LEARN_COPY } from "@/components/learn/copy";
import { LOCALES, UI, asLocale } from "@/lib/i18n";
import { courseMeta } from "@/lib/learn";
import { localeAlternates } from "@/lib/seo";

/**
 * The Learn entry when no HDL has been chosen yet: the three courses, equal,
 * and nothing selected for the reader, plus the fundamentals every course
 * builds on. A course is one click away.
 */
interface LearnChooserProps {
  params: Promise<{ locale: string }>;
}

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LearnChooserProps): Promise<Metadata> {
  const known = asLocale((await params).locale);
  if (!known) return {};
  const t = UI[known];
  return {
    title: t.chooseLearnTitle,
    description: t.chooseLearnLead,
    alternates: localeAlternates((l) => `/learn/${l}`, known),
    openGraph: { title: t.chooseLearnTitle, description: t.chooseLearnLead, locale: known, type: "website" },
  };
}

export default async function LearnChooserPage({ params }: LearnChooserProps) {
  const known = asLocale((await params).locale);
  if (!known) notFound();
  const t = UI[known];
  const copy = LEARN_COPY[known];
  const fundamentals = courseMeta("fundamentals");
  const keepAll = known === "ko" ? "text-pretty [word-break:keep-all]" : "";

  return (
    <>
      <div className={`mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14 ${keepAll}`}>
        <header className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{t.chooseLearnTitle}</h1>
          <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{copy.learnLead}</p>
        </header>
        <div className="mt-8">
          <CourseCards locale={known} mode="learn" />
        </div>
        <section aria-labelledby="learn-fundamentals" className="mt-8 rounded-xl border border-slate-200 p-5 dark:border-slate-800">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">{copy.fundamentalsLabel}</p>
          <h2 id="learn-fundamentals" className="mt-2 text-lg font-semibold leading-snug text-slate-900 dark:text-slate-100">{fundamentals.title[known]}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">{fundamentals.summary[known]}</p>
          <Link
            href={`/learn/${known}/fundamentals`}
            data-learn-fundamentals
            className="mt-4 inline-flex items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100"
          >
            {t.homeChaptersLink}
          </Link>
        </section>
      </div>
      <SiteFooter locale={known} />
    </>
  );
}
