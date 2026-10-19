import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteFooter from "@/components/chrome/SiteFooter";
import ChapterProgress from "@/components/learn/ChapterProgress";
import ContinueLink from "@/components/learn/ContinueLink";
import { LEARN_COPY } from "@/components/learn/copy";
import { formatCurriculumNumber } from "@/lib/curriculum";
import { LANGUAGE_LABEL, LOCALES, UI, asLocale } from "@/lib/i18n";
import { asCourse, chapterIdsByCourse, chaptersFor, courseLanguage, courseMeta, courses, countChecks, legacyLessonsByCourse, readChapter } from "@/lib/learn";
import { practiceLanguages, practiceStorageId } from "@/lib/practice";
import { localeAlternates } from "@/lib/seo";

/**
 * One course on one screen: what it builds and assumes, the way in (start, or
 * continue where this browser left off), and the one table of contents, every
 * chapter in official order under its part heading, with the chapter's goal
 * and this browser's progress. There is no second list.
 */
interface CoursePageProps {
  params: Promise<{ locale: string; course: string }>;
}

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => courses().map((course) => ({ locale, course })));
}

export async function generateMetadata({ params }: CoursePageProps): Promise<Metadata> {
  const { locale, course } = await params;
  const known = asLocale(locale);
  const knownCourse = asCourse(course);
  if (!known || !knownCourse || !courses().includes(knownCourse)) return {};
  const meta = courseMeta(knownCourse);
  const language = courseLanguage(knownCourse);
  const title = language ? `${LANGUAGE_LABEL[language]} — ${meta.title[known]}` : meta.title[known];
  return {
    title,
    description: meta.summary[known],
    alternates: localeAlternates((l) => `/learn/${l}/${knownCourse}`, known),
    openGraph: { title, description: meta.summary[known], locale: known, type: "website" },
  };
}

const primaryLink =
  "inline-flex min-h-11 items-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-[#14181d]";
const secondaryLink =
  "inline-flex min-h-11 items-center rounded-md border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100";
const quietLink =
  "rounded-sm text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default async function CoursePage({ params }: CoursePageProps) {
  const { locale, course } = await params;
  const known = asLocale(locale);
  const knownCourse = asCourse(course);
  if (!known || !knownCourse || !courses().includes(knownCourse)) notFound();

  const t = UI[known];
  const copy = LEARN_COPY[known];
  const meta = courseMeta(knownCourse);
  const language = courseLanguage(knownCourse);
  const chapters = chaptersFor(knownCourse);
  const hasPractice = language !== null && practiceLanguages().includes(language);
  const keepAll = known === "ko" ? "text-pretty [word-break:keep-all]" : "";
  const hrefFor = (id: string) => `/learn/${known}/${knownCourse}/${id}`;
  const migration = { legacy: legacyLessonsByCourse(), chapters: chapterIdsByCourse() };
  const rows = chapters.map((chapter) => {
    const full = readChapter(knownCourse, chapter.id, known);
    const gradeProblem = chapter.meta.checkpoint.kind === "grade" ? chapter.meta.checkpoint.problem : undefined;
    return {
      ...chapter,
      title: full.title,
      summary: full.summary,
      totalChecks: countChecks(full.source),
      gradeStorageId: language && gradeProblem ? practiceStorageId(language, gradeProblem) : undefined,
    };
  });

  return (
    <>
      <div className={`mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14 ${keepAll}`}>
        <header className="max-w-3xl">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            {copy.courseLabel} · {language ? LANGUAGE_LABEL[language] : copy.fundamentalsLabel}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{meta.title[known]}</h1>
          <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{meta.summary[known]}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={hrefFor(chapters[0].id)} data-learn-start className={primaryLink}>{copy.startCourse}</Link>
            <ContinueLink
              track={knownCourse}
              lessons={rows.map(({ id, title }) => ({ id, title }))}
              hrefBase={`/learn/${known}/${knownCourse}`}
              label={copy.continueCourse}
              className={secondaryLink}
              migration={migration}
            />
            {hasPractice && language && (
              <Link href={`/practice/${known}/${language}`} data-course-practice className={secondaryLink}>{t.coursePractice}</Link>
            )}
          </div>
        </header>

        <div className="mt-10 grid gap-8 md:grid-cols-2">
          <section aria-labelledby="course-outcomes">
            <h2 id="course-outcomes" className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.courseOutcomes}</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {meta.outcomes[known].map((outcome) => (
                <li key={outcome}>{outcome}</li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="course-prerequisites">
            <h2 id="course-prerequisites" className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.coursePrerequisites}</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{meta.prerequisites[known]}</p>
            {knownCourse !== "fundamentals" && (
              <p className="mt-2 text-sm">
                <Link href={`/learn/${known}/fundamentals`} className={quietLink}>{t.courseFundamentals}</Link>
              </p>
            )}
          </section>
        </div>

        <section aria-labelledby="course-toc" className="mt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="course-toc" className="text-base font-semibold text-slate-900 dark:text-slate-100">{copy.tableOfContents}</h2>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{copy.chaptersCount(chapters.length)}</span>
          </div>
          {meta.parts.map((part) => (
            <section key={part.id} aria-labelledby={`part-${part.id}`} className="mt-6">
              <h3 id={`part-${part.id}`} data-learn-part={part.id} className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                {part.title[known]}
              </h3>
              <ol className="mt-2 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {rows.filter((row) => row.part.id === part.id).map((row) => (
                  <li key={row.id} data-learn-chapter={row.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3 py-4 md:grid-cols-[2.5rem_minmax(0,1fr)_12rem]">
                    <span aria-hidden="true" className="pt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">{formatCurriculumNumber(row.position + 1)}</span>
                    <div className="min-w-0">
                      <Link href={hrefFor(row.id)} className="rounded-sm font-semibold text-slate-900 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-100 dark:hover:text-accent">
                        {row.title}
                      </Link>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{row.summary}</p>
                    </div>
                    <div className="col-start-2 min-w-0 text-xs text-slate-500 md:col-start-3 dark:text-slate-400">
                      <p>{copy.checkpoint}: {copy.checkpointKind[row.meta.checkpoint.kind]}</p>
                      <div className="mt-1">
                        <ChapterProgress chapterKey={`${knownCourse}/${row.id}`} totalChecks={row.totalChecks} gradeStorageId={row.gradeStorageId} locale={known} compact />
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </section>
      </div>
      <SiteFooter locale={known} />
    </>
  );
}
