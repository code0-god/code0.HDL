import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import SiteFooter from '@/components/chrome/SiteFooter'
import { formatCurriculumNumber } from '@/lib/curriculum'
import { LANGUAGES, topicsFor } from '@/lib/docs'
import { COURSE, LANGUAGE_LABEL, LOCALES, UI, asLanguage, asLocale, topicLabel } from '@/lib/i18n'
import { groupPracticeProblems, practiceLanguages } from '@/lib/practice'
import { localeAlternates } from '@/lib/seo'
import { LEARN_COPY } from '@/components/learn/copy'
import { lessonsFor } from '@/lib/learn'

/**
 * One course, mapped: what it builds, what it assumes, every chapter in reading
 * order with the Practice problems that follow it, and the two ways in. This is
 * where "view the course" and the header's Learn tab land, so a reader sees the
 * whole path before the first chapter rather than being dropped into it.
 */
interface CoursePageProps {
  params: Promise<{ locale: string; language: string }>
}

export function generateStaticParams() {
  return LOCALES.flatMap((locale) =>
    LANGUAGES.filter((language) => topicsFor(language).length > 0).map((language) => ({ locale, language }))
  )
}

export async function generateMetadata({ params }: CoursePageProps): Promise<Metadata> {
  const { locale, language } = await params
  const known = asLocale(locale)
  const hdl = asLanguage(language)
  if (!known || !hdl || topicsFor(hdl).length === 0) return {}
  const course = COURSE[known][hdl]
  const title = `${LANGUAGE_LABEL[hdl]} — ${course.title}`
  return {
    title,
    description: course.summary,
    alternates: localeAlternates((l) => `/docs/${l}/${hdl}`, known),
    openGraph: { title, description: course.summary, locale: known, type: 'website' },
  }
}

const primaryLink =
  'inline-flex items-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-[#14181d]'
const secondaryLink =
  'inline-flex items-center rounded-md border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100'

export default async function CoursePage({ params }: CoursePageProps) {
  const { locale, language } = await params
  const known = asLocale(locale)
  const hdl = asLanguage(language)
  if (!known || !hdl) notFound()
  const topics = topicsFor(hdl)
  if (topics.length === 0) notFound()

  const t = UI[known]
  const course = COURSE[known][hdl]
  const hasPractice = practiceLanguages().includes(hdl)
  const problemsByTopic = new Map(
    hasPractice ? groupPracticeProblems(known, hdl).map((group) => [group.topic, group.problems.length]) : []
  )
  const keepAll = known === 'ko' ? 'text-pretty [word-break:keep-all]' : ''
  const learn = LEARN_COPY[known]
  const lessons = lessonsFor(hdl)

  return (
    <>
      <div className={`mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14 ${keepAll}`}>
        <header className="max-w-3xl">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            {t.courseLabel} · {LANGUAGE_LABEL[hdl]}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{course.title}</h1>
          <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{course.summary}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {lessons.length > 0 && (
              <Link href={`/learn/${known}/${hdl}/${lessons[0].id}`} data-course-path={hdl} className={primaryLink}>
                {learn.startPath}
              </Link>
            )}
            <Link href={`/docs/${known}/${hdl}/${topics[0]}`} data-course-start={hdl} className={lessons.length > 0 ? secondaryLink : primaryLink}>
              {t.courseStart}
            </Link>
            {hasPractice && (
              <Link href={`/practice/${known}/${hdl}`} className={secondaryLink}>
                {t.coursePractice}
              </Link>
            )}
          </div>
        </header>

        <div className="mt-10 grid gap-8 md:grid-cols-2">
          <section aria-labelledby="course-outcomes">
            <h2 id="course-outcomes" className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.courseOutcomes}
            </h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {course.outcomes.map((outcome) => (
                <li key={outcome}>{outcome}</li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="course-prerequisites">
            <h2 id="course-prerequisites" className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.coursePrerequisites}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{course.prerequisites}</p>
            <p className="mt-2 text-sm">
              <Link
                href={`/${known}/fundamentals`}
                className="rounded-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {t.courseFundamentals}
              </Link>
            </p>
          </section>
        </div>

        {lessons.length > 0 && (
          <section aria-labelledby="course-path" className="mt-12">
            <h2 id="course-path" className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {learn.pathLabel}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">{learn.pathLead}</p>
            <ol className="mt-4 grid gap-2 sm:grid-cols-2">
              {lessons.map((lesson, position) => (
                <li key={lesson.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-3 rounded-md border border-slate-200 px-3 py-2 dark:border-slate-800">
                  <span aria-hidden="true" className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {formatCurriculumNumber(position + 1)}
                  </span>
                  <Link
                    href={`/learn/${known}/${hdl}/${lesson.id}`}
                    className="min-w-0 rounded-sm text-sm text-slate-900 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-100 dark:hover:text-accent"
                  >
                    {lesson.meta.title[known]}
                  </Link>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-sm">
              <Link href={`/learn/${known}/${hdl}`} className="rounded-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                {learn.pathTitle(LANGUAGE_LABEL[hdl])} →
              </Link>
            </p>
          </section>
        )}

        <section aria-labelledby="course-chapters" className="mt-12">
          <h2 id="course-chapters" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.courseChapters}
          </h2>
          {lessons.length > 0 && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">{learn.referenceLead}</p>}
          <ol className="mt-4 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {topics.map((topic, position) => {
              const problems = problemsByTopic.get(topic) ?? 0
              return (
                <li key={topic} className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-3 py-3">
                  <span aria-hidden="true" className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {formatCurriculumNumber(position + 1)}
                  </span>
                  <Link
                    href={`/docs/${known}/${hdl}/${topic}`}
                    className="min-w-0 rounded-sm text-slate-900 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-100 dark:hover:text-accent"
                  >
                    {topicLabel(topic, known)}
                  </Link>
                  {problems > 0 ? (
                    <Link
                      href={`/practice/${known}/${hdl}#${topic}`}
                      className="rounded-sm font-mono text-[11px] text-slate-500 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-400 dark:hover:text-accent"
                    >
                      {t.courseChapterProblems(problems)}
                    </Link>
                  ) : (
                    <span aria-hidden="true" />
                  )}
                </li>
              )
            })}
          </ol>
        </section>
      </div>
      <SiteFooter locale={known} />
    </>
  )
}
