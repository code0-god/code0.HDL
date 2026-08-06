import Link from 'next/link'
import { cookies } from 'next/headers'
import type { Metadata } from 'next'
import SiteFooter from '@/components/chrome/SiteFooter'
import HomeDemo from '@/components/home/HomeDemo'
import HomeLanguageCards from '@/components/home/HomeLanguageCards'
import { topicsFor } from '@/lib/docs'
import { SITE_URL } from '@/lib/seo'
import { DEFAULT_LOCALE, LOCALE_COOKIE, UI, asLocale } from '@/lib/i18n'

export const metadata: Metadata = {
  alternates: { canonical: SITE_URL },
}

export default async function Home() {
  // The one page with no locale in its path. Reading the reader's choice here
  // rather than after hydration costs this route its static render and buys the
  // Korean home page arriving in Korean instead of correcting itself.
  const locale = asLocale((await cookies()).get(LOCALE_COOKIE)?.value) ?? DEFAULT_LOCALE
  const t = UI[locale]

  const firstBsvChapter = topicsFor('bsv')[0]

  return (
    <>
      {/* The hero is wider than the rest of the page: the copy and a working
          window have to sit side by side, and the measure below stays where a
          list of links reads best. */}
      <div className="mx-auto max-w-[86rem] px-4 pt-16 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-10">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
              {t.homeTitle}
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-400">
              {t.homeLead}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {firstBsvChapter && (
                <Link
                  href={`/docs/${locale}/bsv/${firstBsvChapter}`}
                  className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {t.homeStart}
                </Link>
              )}
              <a
                href="#languages"
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100"
              >
                {t.homeBrowse}
              </a>
            </div>
          </div>

          <HomeDemo locale={locale} />
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 pb-4 pt-20 sm:px-6">
        <section id="languages" className="scroll-mt-20">
          <h2 className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.homeLanguagesHeading}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            {t.homeLanguagesLead}
          </p>
          <div className="mt-6">
            <HomeLanguageCards locale={locale} />
          </div>
        </section>

        {/* What the project is, once. The disclaimer that used to sit here as
            well is in the footer, a few centimetres below it on this very
            screen, which is where saying it twice became visible. */}
        <p className="mt-16 text-sm text-slate-600 dark:text-slate-400">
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
