import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import StaticRedirect from '@/components/StaticRedirect'
import SiteFooter from '@/components/chrome/SiteFooter'
import { LEARN_COPY } from '@/components/learn/copy'
import { formatCurriculumNumber } from '@/lib/curriculum'
import { exampleSetsFor } from '@/lib/docs'
import { LANGUAGE_LABEL, LOCALES, asLanguage, asLocale } from '@/lib/i18n'
import { courses, legacyDocsAnchors, legacyDocsTargets } from '@/lib/learn'
import { SITE_URL } from '@/lib/seo'

/**
 * Where an old reference chapter went. A topic that became one textbook
 * chapter redirects there; the browser keeps the fragment, and the example and
 * Practice anchors kept their ids, so `#example-x` still lands. A topic whose
 * sections were spread over several chapters cannot be redirected by the
 * server, which never sees the fragment: this page lists the chapters, and a
 * small script sends a known anchor to the chapter that now carries it. The
 * map holds site paths only, so nothing here can lead off the site. Not
 * indexed; the canonical address is the primary chapter.
 */
interface DocsTopicProps {
  params: Promise<{ locale: string; language: string; topic: string }>
}

export function generateStaticParams() {
  return LOCALES.flatMap((locale) =>
    LANGUAGES_WITH_SETS().flatMap(({ language, sets }) => sets.map((topic) => ({ locale, language, topic })))
  )
}

function LANGUAGES_WITH_SETS() {
  return courses()
    .flatMap((course) => (asLanguage(course) ? [asLanguage(course)!] : []))
    .map((language) => ({ language, sets: exampleSetsFor(language) }))
}

export async function generateMetadata({ params }: DocsTopicProps): Promise<Metadata> {
  const { locale, language, topic } = await params
  const known = asLocale(locale)
  const hdl = asLanguage(language)
  if (!known || !hdl) return {}
  const targets = legacyDocsTargets(hdl, topic)
  if (targets.length === 0) return {}
  const copy = LEARN_COPY[known]
  return {
    title: `${copy.movedTitle} — ${targets[0].meta.title[known]}`,
    robots: { index: false, follow: true },
    alternates: targets.length > 1 ? { canonical: `${SITE_URL}/learn/${known}/${hdl}/${targets[0].id}` } : undefined,
  }
}

export default async function DocsTopicPage({ params }: DocsTopicProps) {
  const { locale, language, topic } = await params
  const known = asLocale(locale)
  const hdl = asLanguage(language)
  if (!known || !hdl) notFound()
  const targets = legacyDocsTargets(hdl, topic)
  if (targets.length === 0) notFound()
  if (targets.length === 1) return <StaticRedirect to={`/learn/${known}/${hdl}/${targets[0].id}`} />

  const copy = LEARN_COPY[known]
  const anchors = legacyDocsAnchors(hdl, topic, known)
  const keepAll = known === 'ko' ? 'text-pretty [word-break:keep-all]' : ''
  // Runs before paint: a fragment this page knows goes straight to its chapter.
  const jump = `(function(){try{var m=${JSON.stringify(anchors)};var h=location.hash.slice(1);if(h&&Object.prototype.hasOwnProperty.call(m,h)){location.replace(m[h])}}catch(e){}})()`

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: jump }} />
      <div className={`mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14 ${keepAll}`}>
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
          {LANGUAGE_LABEL[hdl]} · {topic}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{copy.movedTitle}</h1>
        <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{copy.movedLead}</p>
        <h2 className="mt-8 text-sm font-semibold text-slate-900 dark:text-slate-100">{copy.movedChoose}</h2>
        <ol data-moved-chapters className="mt-3 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {targets.map((chapter, index) => (
            <li key={chapter.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3 py-4">
              <span aria-hidden="true" className="pt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">{formatCurriculumNumber(chapter.position + 1)}</span>
              <div className="min-w-0">
                <Link href={`/learn/${known}/${hdl}/${chapter.id}`} className="rounded-sm font-semibold text-slate-900 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-100 dark:hover:text-accent">
                  {chapter.meta.title[known]}
                </Link>
                {index === 0 && <span className="ml-2 font-mono text-[11px] text-accent">{copy.movedPrimary}</span>}
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{chapter.meta.summary[known]}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <SiteFooter locale={known} />
    </>
  )
}
