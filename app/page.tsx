import Link from 'next/link'
import { cookies } from 'next/headers'
import type { Metadata } from 'next'
import SiteFooter from '@/components/chrome/SiteFooter'
import HomeDemo from '@/components/home/HomeDemo'
import HomeStage from '@/components/home/HomeStage'
import { topicsFor } from '@/lib/docs'
import { SITE_URL } from '@/lib/seo'
import {
  DEFAULT_LOCALE,
  HOME_PATH,
  LANGUAGE_LABEL,
  LOCALE_COOKIE,
  UI,
  asLocale,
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

  const firstBsvChapter = topicsFor('bsv')[0] ?? 'introduction'
  const firstVerilogChapter = topicsFor('verilog')[0]
  const firstChiselChapter = topicsFor('chisel')[0]

  return (
    <>
      <HomeStage
        copy={
          <>
            <h1
              className={`text-4xl font-bold leading-[1.08] tracking-[-0.035em] sm:text-5xl lg:text-[3.5rem] ${
                locale === 'ko' ? 'text-pretty [word-break:keep-all]' : 'text-balance'
              }`}
            >
              {t.homeTitle}
            </h1>
            <p
              className={`mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-300 lg:text-xl ${
                locale === 'ko' ? 'text-pretty [word-break:keep-all]' : ''
              }`}
            >
              {t.homeLead}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={`/docs/${locale}/bsv/${firstBsvChapter}`}
                className="rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(10,123,130,0.75)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-[#14181d] dark:shadow-[0_10px_24px_-12px_rgba(0,173,181,0.75)]"
              >
                {t.homeStart}
              </Link>
              <Link
                href={`/practice/${locale}/bsv`}
                className="rounded-md border border-slate-300 bg-white/60 px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-slate-700 dark:bg-slate-950/30 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100"
              >
                {t.practice}
              </Link>
            </div>
          </>
        }
        demo={<HomeDemo locale={locale} />}
      />

      <div className={`mx-auto max-w-6xl px-4 pb-4 pt-20 sm:px-6 ${locale === 'ko' ? 'text-pretty [word-break:keep-all]' : ''}`}>
        <section aria-labelledby="bsv-path-heading">
          <div className="max-w-2xl">
            <h2
              id="bsv-path-heading"
              className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
            >
              {t.homePathHeading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t.homePathLead}
            </p>
          </div>

          <ol className="relative mt-8 max-w-3xl list-none before:absolute before:bottom-6 before:left-3 before:top-6 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
            {HOME_PATH[locale].map((step, index) => (
              <li
                key={step.title}
                className="relative grid grid-cols-[1.5rem_minmax(0,1fr)] gap-4 py-4"
              >
                <span
                  aria-hidden="true"
                  className="relative z-10 bg-white py-1 text-center font-mono text-[11px] text-slate-500 dark:bg-slate-950 dark:text-slate-400"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">{step.title}</h3>
                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {step.description}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                    <Link
                      href={`/docs/${locale}/bsv/${step.learnTopic}`}
                      className="rounded-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {t.homeLearnLink}
                    </Link>
                    {step.practiceId && (
                      <Link
                        href={`/practice/${locale}/bsv/${step.practiceId}`}
                        className="rounded-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        {t.homePracticeLink}
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 border-t border-slate-200 pt-6 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.homeReferencesHeading}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {t.homeReferencesLead}
          </p>
          <nav aria-label={t.homeReferencesHeading} className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {firstVerilogChapter && (
              <Link
                href={`/docs/${locale}/verilog/${firstVerilogChapter}`}
                className="rounded-sm text-slate-600 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-400 dark:hover:text-accent"
              >
                {LANGUAGE_LABEL.verilog} {t.homeReferenceSuffix}
              </Link>
            )}
            {firstChiselChapter && (
              <Link
                href={`/docs/${locale}/chisel/${firstChiselChapter}`}
                className="rounded-sm text-slate-600 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-400 dark:hover:text-accent"
              >
                {LANGUAGE_LABEL.chisel} {t.homeReferenceSuffix}
              </Link>
            )}
          </nav>
        </section>
      </div>

      <SiteFooter locale={locale} />
    </>
  )
}
