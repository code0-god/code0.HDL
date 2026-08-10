import type { Metadata } from "next";
import SiteFooter from "@/components/chrome/SiteFooter";
import { PRACTICE_COPY } from "@/components/practice/copy";
import { PracticeProblemList } from "@/components/practice/PracticeProblemList";
import { asLocale, LOCALES, topicLabel } from "@/lib/i18n";
import { groupPracticeProblems } from "@/lib/practice";
import { localeAlternates } from "@/lib/seo";
import { notFound } from "next/navigation";

type PracticeIndexProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: PracticeIndexProps): Promise<Metadata> {
  const { locale } = await params;
  const known = asLocale(locale);
  if (!known) return {};
  const copy = PRACTICE_COPY[known];
  return {
    title: copy.indexTitle,
    description: copy.indexLead,
    alternates: localeAlternates((next) => `/practice/${next}/bsv`, known),
    openGraph: { title: copy.indexTitle, description: copy.indexLead, locale: known, type: "website" },
  };
}

export default async function PracticeIndexPage({ params }: PracticeIndexProps) {
  const { locale } = await params;
  const known = asLocale(locale);
  if (!known) notFound();
  const copy = PRACTICE_COPY[known];
  // Grouped by chapter, so the index divides the curriculum exactly where Learn
  // divides it and both surfaces use the same chapter names.
  const groups = groupPracticeProblems(known).map((group) => ({
    id: group.topic,
    label: topicLabel(group.topic, known),
    description: copy.groupDescriptions[group.topic],
    countLabel: copy.problemCount(group.problems.length),
    problems: group.problems.map((problem) => ({
      id: problem.id,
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{copy.indexTitle}</h1>
          <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{copy.indexLead}</p>
          <p className="mt-4 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{copy.storageNote}</p>
        </header>
        <PracticeProblemList
          locale={known}
          groups={groups}
          openLabel={copy.openProblem}
          solvedLabel={copy.solved}
          kindLabels={{ implementation: copy.implementation, verification: copy.verification }}
        />
      </div>
      <SiteFooter locale={known} />
    </>
  );
}
