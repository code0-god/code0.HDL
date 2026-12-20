import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'
import { LOCALES } from '@/lib/i18n'
import { SITE_PAGES } from '@/lib/i18n-pages'
import { chaptersFor, courses } from '@/lib/learn'
import { listPracticeProblems, practiceLanguages } from '@/lib/practice'

export const dynamic = 'force-static'

/**
 * Every chapter of every course in every locale, the Practice pages, every
 * operational page, and the home page. The textbook under /learn is the one
 * canonical body of text; the old /docs addresses only redirect into it and are
 * not listed.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const choosers = LOCALES.flatMap((locale) => [
    { url: `${SITE_URL}/learn/${locale}`, changeFrequency: 'monthly' as const, priority: 0.7 },
    { url: `${SITE_URL}/learn/${locale}/search`, changeFrequency: 'monthly' as const, priority: 0.4 },
    { url: `${SITE_URL}/practice/${locale}`, changeFrequency: 'monthly' as const, priority: 0.7 },
  ])

  const learn = LOCALES.flatMap((locale) => courses().flatMap((course) => [
    { url: `${SITE_URL}/learn/${locale}/${course}`, changeFrequency: 'monthly' as const, priority: 0.8 },
    ...chaptersFor(course).map((chapter) => ({
      url: `${SITE_URL}/learn/${locale}/${course}/${chapter.id}`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ]))

  const pages = LOCALES.flatMap((locale) =>
    SITE_PAGES.map((page) => ({
      url: `${SITE_URL}/${locale}/${page}`,
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    }))
  )

  const practice = LOCALES.flatMap((locale) => practiceLanguages().flatMap((language) => [
    {
      url: `${SITE_URL}/practice/${locale}/${language}`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    ...listPracticeProblems(locale, language).map((problem) => ({
      url: `${SITE_URL}/practice/${locale}/${language}/${problem.id}`,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ]))

  return [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1 },
    ...choosers,
    ...learn,
    ...practice,
    ...pages,
  ]
}
