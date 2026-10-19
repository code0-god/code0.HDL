import type { Metadata } from "next";
import SiteFooter from "@/components/chrome/SiteFooter";
import { practiceCopy } from "@/components/practice/copy";
import { PracticeProblemList } from "@/components/practice/PracticeProblemList";
import { asLanguage, asLocale, LOCALES } from "@/lib/i18n";
import { practiceLanguages } from "@/lib/practice";
import { groupPracticeProblemsByChapter } from "@/lib/practice-textbook";
import { localeAlternates } from "@/lib/seo";
import { notFound } from "next/navigation";

type PracticeIndexProps = Readonly<{
  params: Promise<{ locale: string; language: string }>;
}>;

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => practiceLanguages().map((language) => ({ locale, language })));
}

export async function generateMetadata({ params }: PracticeIndexProps): Promise<Metadata> {
  const { locale, language } = await params;
  const known = asLocale(locale);
  const hdl = asLanguage(language);
  if (!known || !hdl || !practiceLanguages().includes(hdl)) return {};
  const copy = practiceCopy(known, hdl);
  return {
    title: copy.indexTitle,
    description: copy.indexLead,
    alternates: localeAlternates((next) => `/practice/${next}/${hdl}`, known),
    openGraph: { title: copy.indexTitle, description: copy.indexLead, locale: known, type: "website" },
  };
}

export default async function PracticeIndexPage({ params }: PracticeIndexProps) {
  const { locale, language } = await params;
  const known = asLocale(locale);
  const hdl = asLanguage(language);
  if (!known || !hdl || !practiceLanguages().includes(hdl)) notFound();
  const copy = practiceCopy(known, hdl);
  // Grouped by textbook chapter, so the index divides the curriculum exactly
  // where the textbook divides it and both surfaces use the same chapter names.
  const groups = groupPracticeProblemsByChapter(known, hdl).map((group) => ({
    id: group.chapter.id,
    label: group.chapter.meta.title[known],
    description: group.chapter.meta.summary[known],
    countLabel: copy.problemCount(group.problems.length),
    problems: group.problems.map((problem) => ({
      id: problem.id,
      storageId: problem.storageId,
      order: problem.metadata.order,
      title: problem.metadata.title,
      description: problem.metadata.description,
      kind: problem.metadata.kind,
    })),
  }));

  return (
    <>
      <div className="mx-auto max-w-6xl overflow-x-clip px-4 py-10 sm:px-6 lg:py-14">
        <header className={`max-w-2xl ${known === "ko" ? "text-pretty [word-break:keep-all]" : ""}`}>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{copy.indexTitle}</h1>
          <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{copy.indexLead}</p>
          <p className="mt-4 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{copy.storageNote}</p>
        </header>
        <PracticeProblemList
          locale={known}
          language={hdl}
          groups={groups}
          solvedLabel={copy.solved}
          kindLabels={{ implementation: copy.implementation, verification: copy.verification }}
        />
      </div>
      <SiteFooter locale={known} />
    </>
  );
}
