import type { MetadataRoute } from 'next'
import { LANGUAGES, allDocs, topicsFor } from '@/lib/docs'
import { SITE_URL } from '@/lib/seo'
import { LOCALES } from '@/lib/i18n'
import { SITE_PAGES } from '@/lib/i18n-pages'
import { listPracticeProblems, practiceLanguages } from '@/lib/practice'
import { learnTracks, lessonsFor } from '@/lib/learn'

/**
 * Every chapter and lesson in every locale, every operational page, and the home page.
 * Built from the same disk read the nav uses, so a new chapter is listed here
 * the moment its directory exists.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const choosers = LOCALES.flatMap((locale) => [
    { url: `${SITE_URL}/docs/${locale}`, changeFrequency: 'monthly' as const, priority: 0.7 },
    { url: `${SITE_URL}/practice/${locale}`, changeFrequency: 'monthly' as const, priority: 0.7 },
    ...LANGUAGES.filter((language) => topicsFor(language).length > 0).map((language) => ({
      url: `${SITE_URL}/docs/${locale}/${language}`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ])

  const docs = LOCALES.flatMap((locale) =>
    allDocs().map(({ language, topic }) => ({
      url: `${SITE_URL}/docs/${locale}/${language}/${topic}`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    }))
  )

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

  const learn = LOCALES.flatMap((locale) => learnTracks().flatMap((track) => [
    { url: `${SITE_URL}/learn/${locale}/${track}`, changeFrequency: 'monthly' as const, priority: 0.8 },
    ...lessonsFor(track).map((lesson) => ({
      url: `${SITE_URL}/learn/${locale}/${track}/${lesson.id}`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ]))

  return [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1 },
    ...choosers,
    ...learn,
    ...docs,
    ...practice,
    ...pages,
  ]
}
