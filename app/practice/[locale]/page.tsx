import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteFooter from "@/components/chrome/SiteFooter";
import CourseCards from "@/components/docs/CourseCards";
import { LOCALES, UI, asLocale } from "@/lib/i18n";
import { localeAlternates } from "@/lib/seo";

/**
 * The Practice entry when no HDL has been chosen yet. Only courses that ship
 * Practice problems appear; the others are not listed as disabled.
 */
type PracticeChooserProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: PracticeChooserProps): Promise<Metadata> {
  const known = asLocale((await params).locale);
  if (!known) return {};
  const t = UI[known];
  return {
    title: t.choosePracticeTitle,
    description: t.choosePracticeLead,
    alternates: localeAlternates((next) => `/practice/${next}`, known),
    openGraph: { title: t.choosePracticeTitle, description: t.choosePracticeLead, locale: known, type: "website" },
  };
}

export default async function PracticeChooserPage({ params }: PracticeChooserProps) {
  const known = asLocale((await params).locale);
  if (!known) notFound();
  const t = UI[known];
  const keepAll = known === "ko" ? "text-pretty [word-break:keep-all]" : "";

  return (
    <>
      <div className={`mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14 ${keepAll}`}>
        <header className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{t.choosePracticeTitle}</h1>
          <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{t.choosePracticeLead}</p>
        </header>
        <div className="mt-8">
          <CourseCards locale={known} mode="practice" />
        </div>
      </div>
      <SiteFooter locale={known} />
    </>
  );
}
