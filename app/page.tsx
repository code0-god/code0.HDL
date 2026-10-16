import Link from 'next/link'
import { cookies } from 'next/headers'
import type { Metadata } from 'next'
import SiteFooter from '@/components/chrome/SiteFooter'
import HomeDemo from '@/components/home/HomeDemo'
import HomeHdlActions from '@/components/home/HomeHdlActions'
import HomeStage from '@/components/home/HomeStage'
import { formatCurriculumNumber } from '@/lib/curriculum'
import { topicsFor } from '@/lib/docs'
import { HDL_COOKIE } from '@/lib/hdl-preference'
import { LANGUAGE_BLURB } from '@/lib/i18n-pages'
import { practiceLanguages } from '@/lib/practice'
import { SITE_URL } from '@/lib/seo'
import {
  DEFAULT_LOCALE,
  LANGUAGES,
  LANGUAGE_LABEL,
  LOCALE_COOKIE,
  UI,
  asLanguage,
  asLocale,
  topicLabel,
  type Language,
} from '@/lib/i18n'

export const metadata: Metadata = {
  alternates: { canonical: SITE_URL },
}

/** How many opening chapters each track lists before linking to the full rail. */
const TRACK_PREVIEW = 4

export default async function Home() {
  // The one page with no locale in its path. Reading the reader's choices here
  // rather than after hydration costs this route its static render and buys the
  // Korean home page arriving in Korean, on the HDL tab the reader last used.
  const jar = await cookies()
  const locale = asLocale(jar.get(LOCALE_COOKIE)?.value) ?? DEFAULT_LOCALE
  const hdl = asLanguage(jar.get(HDL_COOKIE)?.value) ?? LANGUAGES[0]
  const t = UI[locale]
  const practice = practiceLanguages()
  const tracks = LANGUAGES.map((language) => ({ language, topics: topicsFor(language) }))
  const firstTopics = Object.fromEntries(
    tracks.map(({ language, topics }) => [language, topics[0] ?? ''])
  ) as Record<Language, string>
  const keepAll = locale === 'ko' ? 'text-pretty [word-break:keep-all]' : ''

  return (
    <>
      <HomeStage
        copy={
          <>
            <h1
              className={`text-4xl font-bold sm:text-5xl lg:text-[3.5rem] ${
                // Tight tracking suits Latin display type; Hangul set that tight
                // runs syllables into each other, so Korean keeps normal spacing.
                locale === 'ko'
                  ? 'leading-[1.18] tracking-normal text-pretty [word-break:keep-all]'
                  : 'leading-[1.08] tracking-[-0.035em] text-balance'
              }`}
            >
              {t.homeTitle}
            </h1>
            <p className={`mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-300 lg:text-xl ${keepAll}`}>
              {t.homeLead}
            </p>

            <HomeHdlActions
              locale={locale}
              initial={hdl}
              firstTopics={firstTopics}
              practiceLanguages={practice}
              startLabel={t.homeStart}
              practiceLabel={t.practice}
            />
          </>
        }
        demo={<HomeDemo locale={locale} initial={hdl} />}
      />

      <div className={`mx-auto max-w-6xl px-4 pb-4 pt-20 sm:px-6 ${keepAll}`}>
        <section aria-labelledby="home-tracks-heading">
          <div className="max-w-2xl">
            <h2
              id="home-tracks-heading"
              className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
            >
              {t.homePathHeading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t.homePathLead}
            </p>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-6">
            {tracks.map(({ language, topics }) => (
              <section
                key={language}
                data-home-track={language}
                aria-labelledby={`home-track-${language}`}
                className="min-w-0 border-t border-slate-200 pt-4 dark:border-slate-800"
              >
                <h3 id={`home-track-${language}`} className="font-semibold text-slate-900 dark:text-slate-100">
                  {LANGUAGE_LABEL[language]}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {LANGUAGE_BLURB[locale][language]}
                </p>
                <ol className="mt-4 space-y-1 text-sm">
                  {topics.slice(0, TRACK_PREVIEW).map((topic, index) => (
                    <li key={topic} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-1">
                      <span aria-hidden="true" className="font-mono text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                        {formatCurriculumNumber(index + 1)}
                      </span>
                      <Link
                        href={`/docs/${locale}/${language}/${topic}`}
                        className="min-w-0 rounded-sm text-slate-700 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-300 dark:hover:text-accent"
                      >
                        {topicLabel(topic, locale)}
                      </Link>
                    </li>
                  ))}
                </ol>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                  {topics[0] && (
                    <Link
                      href={`/docs/${locale}/${language}/${topics[0]}`}
                      className="rounded-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {t.homeChaptersLink}
                    </Link>
                  )}
                  {practice.includes(language) && (
                    <Link
                      href={`/practice/${locale}/${language}`}
                      className="rounded-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {t.homePracticeLink}
                    </Link>
                  )}
                </div>
              </section>
            ))}
          </div>
        </section>
      </div>

      <SiteFooter locale={locale} />
    </>
  )
}
