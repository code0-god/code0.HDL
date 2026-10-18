import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import SiteFooter from '@/components/chrome/SiteFooter'
import CourseCards from '@/components/docs/CourseCards'
import { LOCALES, UI, asLocale } from '@/lib/i18n'
import { localeAlternates } from '@/lib/seo'

/**
 * The Learn entry when no HDL has been chosen yet: the three courses, equal, and
 * nothing selected for the reader. A course is one click away; so is the
 * fundamentals primer for anyone who wants the shared vocabulary first.
 */
interface LearnChooserProps {
  params: Promise<{ locale: string }>
}

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LearnChooserProps): Promise<Metadata> {
  const known = asLocale((await params).locale)
  if (!known) return {}
  const t = UI[known]
  return {
    title: t.chooseLearnTitle,
    description: t.chooseLearnLead,
    alternates: localeAlternates((l) => `/docs/${l}`, known),
    openGraph: { title: t.chooseLearnTitle, description: t.chooseLearnLead, locale: known, type: 'website' },
  }
}

export default async function LearnChooserPage({ params }: LearnChooserProps) {
  const known = asLocale((await params).locale)
  if (!known) notFound()
  const t = UI[known]
  const keepAll = known === 'ko' ? 'text-pretty [word-break:keep-all]' : ''

  return (
    <>
      <div className={`mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14 ${keepAll}`}>
        <header className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{t.chooseLearnTitle}</h1>
          <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{t.chooseLearnLead}</p>
          <p className="mt-4 text-sm">
            <Link
              href={`/learn/${known}/fundamentals`}
              className="rounded-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {t.homeFundamentals}
            </Link>
          </p>
        </header>
        <div className="mt-8">
          <CourseCards locale={known} mode="learn" />
        </div>
      </div>
      <SiteFooter locale={known} />
    </>
  )
}
