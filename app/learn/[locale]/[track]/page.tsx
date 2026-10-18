import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteFooter from "@/components/chrome/SiteFooter";
import ContinueLink from "@/components/learn/ContinueLink";
import LessonProgress from "@/components/learn/LessonProgress";
import { LEARN_COPY } from "@/components/learn/copy";
import { formatCurriculumNumber } from "@/lib/curriculum";
import { LANGUAGE_LABEL, LOCALES, asLocale, type Locale } from "@/lib/i18n";
import { asTrack, conceptLabel, countChecks, learnTracks, lessonsFor, readLesson, trackLanguage, type Track } from "@/lib/learn";
import { practiceLanguages, practiceStorageId } from "@/lib/practice";
import { localeAlternates } from "@/lib/seo";

/**
 * One learning path, in order: the fundamentals, or one HDL from its first
 * module to a design written from a requirement. The chapters stay the full
 * reference and are linked as such; the path is the recommended way through
 * them, not a copy of them.
 */
interface PathPageProps {
  params: Promise<{ locale: string; track: string }>;
}

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => learnTracks().map((track) => ({ locale, track })));
}

function pathTitle(track: Track, locale: Locale): string {
  const copy = LEARN_COPY[locale];
  const language = trackLanguage(track);
  return language ? copy.pathTitle(LANGUAGE_LABEL[language]) : copy.fundamentalsTitle;
}

export async function generateMetadata({ params }: PathPageProps): Promise<Metadata> {
  const { locale, track } = await params;
  const known = asLocale(locale);
  const knownTrack = asTrack(track);
  if (!known || !knownTrack || lessonsFor(knownTrack).length === 0) return {};
  const copy = LEARN_COPY[known];
  const title = pathTitle(knownTrack, known);
  const description = trackLanguage(knownTrack) ? copy.pathLead : copy.fundamentalsLead;
  return {
    title,
    description,
    alternates: localeAlternates((l) => `/learn/${l}/${knownTrack}`, known),
    openGraph: { title, description, locale: known, type: "website" },
  };
}

const primaryLink =
  "inline-flex min-h-11 items-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-[#14181d]";
const secondaryLink =
  "inline-flex min-h-11 items-center rounded-md border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100";

export default async function LearnPathPage({ params }: PathPageProps) {
  const { locale, track } = await params;
  const known = asLocale(locale);
  const knownTrack = asTrack(track);
  if (!known || !knownTrack) notFound();
  const lessons = lessonsFor(knownTrack);
  if (lessons.length === 0) notFound();

  const copy = LEARN_COPY[known];
  const language = trackLanguage(knownTrack);
  const keepAll = known === "ko" ? "text-pretty [word-break:keep-all]" : "";
  const hasPractice = language !== null && practiceLanguages().includes(language);
  const rows = lessons.map((lesson) => {
    const full = readLesson(knownTrack, lesson.id, known);
    const gradeProblem = lesson.meta.checkpoint.kind === "grade" ? lesson.meta.checkpoint.problem : undefined;
    return {
      ...lesson,
      title: full.title,
      summary: full.summary,
      totalChecks: countChecks(full.source),
      gradeStorageId: language && gradeProblem ? practiceStorageId(language, gradeProblem) : undefined,
    };
  });
  const lessonHref = (id: string) => `/learn/${known}/${knownTrack}/${id}`;

  return (
    <>
      <div className={`mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14 ${keepAll}`}>
        <header className="max-w-3xl">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            {copy.pathLabel} · {language ? LANGUAGE_LABEL[language] : copy.fundamentalsLabel}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{pathTitle(knownTrack, known)}</h1>
          <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{language ? copy.pathLead : copy.fundamentalsLead}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={lessonHref(lessons[0].id)} data-learn-start className={primaryLink}>{copy.startPath}</Link>
            <ContinueLink track={knownTrack} lessons={rows.map(({ id, title }) => ({ id, title }))} hrefBase={`/learn/${known}/${knownTrack}`} label={copy.continuePath} className={secondaryLink} />
            {language && (
              <Link href={`/docs/${known}/${language}`} className={secondaryLink}>{copy.openReference}</Link>
            )}
            {hasPractice && language && (
              <Link href={`/practice/${known}/${language}`} className={secondaryLink}>{copy.openPractice}</Link>
            )}
          </div>
          {language && <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{copy.referenceLead}</p>}
        </header>

        <section aria-labelledby="learn-lessons" className="mt-12">
          <h2 id="learn-lessons" className="text-base font-semibold text-slate-900 dark:text-slate-100">{copy.lessons}</h2>
          <ol className="mt-4 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {rows.map((lesson, position) => (
              <li key={lesson.id} data-learn-lesson={lesson.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3 py-4 md:grid-cols-[2.5rem_minmax(0,1fr)_14rem]">
                <span aria-hidden="true" className="pt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">{formatCurriculumNumber(position + 1)}</span>
                <div className="min-w-0">
                  <Link href={lessonHref(lesson.id)} className="rounded-sm font-semibold text-slate-900 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-100 dark:hover:text-accent">
                    {lesson.title}
                  </Link>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{lesson.summary}</p>
                  <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={copy.teaches}>
                    {lesson.meta.provides.map((concept) => (
                      <li key={concept} className="rounded-md border border-slate-200 px-2 py-0.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">{conceptLabel(concept, known)}</li>
                    ))}
                  </ul>
                </div>
                <div className="col-start-2 min-w-0 text-xs text-slate-500 md:col-start-3 dark:text-slate-400">
                  <p>{copy.checkpoint}: {copy.checkpointKind[lesson.meta.checkpoint.kind]}</p>
                  <div className="mt-1">
                    <LessonProgress
                      lessonKey={`${knownTrack}/${lesson.id}`}
                      totalChecks={lesson.totalChecks}
                      gradeStorageId={lesson.gradeStorageId}
                      locale={known}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <SiteFooter locale={known} />
    </>
  );
}
