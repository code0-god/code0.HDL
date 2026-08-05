import Link from 'next/link'
import { cookies } from 'next/headers'
import type { Metadata } from 'next'
import { topicsFor } from '@/lib/docs'
import SiteFooter from '@/components/chrome/SiteFooter'
import { SITE_URL } from '@/lib/seo'
import {
  DEFAULT_LOCALE,
  HOME_FEATURES,
  LANGUAGES,
  LANGUAGE_LABEL,
  LOCALE_COOKIE,
  UI,
  asLocale,
  topicLabel,
} from '@/lib/i18n'

export const metadata: Metadata = {
  alternates: { canonical: SITE_URL },
}

export default async function Home() {
  // The one page with no locale in its path. Reading the reader's choice here
  // rather than after hydration costs this route its static render and buys the
  // Korean home page arriving in Korean instead of correcting itself.
  const locale = asLocale((await cookies()).get(LOCALE_COOKIE)?.value) ?? DEFAULT_LOCALE
  const t = UI[locale]

  // Read off disk, so a BSV chapter shows up here the moment it exists.
  const shelves = LANGUAGES.map((language) => ({
    language,
    topics: topicsFor(language),
  })).filter((shelf) => shelf.topics.length > 0)

  return (
    <>
      <div className="mx-auto max-w-5xl px-4 pb-4 pt-16 sm:px-6">
        <div className="max-w-2xl">
          <h1 className="mb-4 text-3xl font-bold tracking-tight text-balance">{t.homeTitle}</h1>
          <p className="text-lg text-slate-600 dark:text-slate-400">{t.homeLead}</p>
        </div>

        {/* What the reader gets before they pick a language, so the shelves
            below are a choice rather than the whole page. */}
        <section className="mt-16">
          <h2 className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.homeFeaturesHeading}
          </h2>
          <dl className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {HOME_FEATURES[locale].map(({ term, body }) => (
              <div key={term} className="max-w-md">
                <dt className="font-medium text-slate-900 dark:text-slate-100">{term}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {body}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-16">
          <h2 className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.homeLanguagesHeading}
          </h2>
          <div className="mt-5 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {shelves.map(({ language, topics }) => (
              <div key={language}>
                <h3 className="mb-2 font-medium text-slate-900 dark:text-slate-100">
                  {LANGUAGE_LABEL[language]}
                </h3>
                <ul className="space-y-px">
                  {topics.map((topic) => (
                    <li key={topic}>
                      <Link
                        href={`/docs/${locale}/${language}/${topic}`}
                        className="block rounded-md px-2.5 py-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                      >
                        {topicLabel(topic, locale)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* What the project is, once. The disclaimer that used to sit here as
            well is in the footer, a few centimetres below it on this very
            screen, which is where saying it twice became visible. */}
        <p className="mt-14 text-sm text-slate-600 dark:text-slate-400">
          {t.homeNature}{' '}
          <Link
            href={`/${locale}/about`}
            className="text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {t.homeAboutLink}
          </Link>
        </p>
      </div>

      <SiteFooter locale={locale} />
    </>
  )
}
