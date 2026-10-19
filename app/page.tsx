import Link from 'next/link'
import { cookies } from 'next/headers'
import type { Metadata } from 'next'
import SiteFooter from '@/components/chrome/SiteFooter'
import CourseCards from '@/components/docs/CourseCards'
import HomeDemo from '@/components/home/HomeDemo'
import { HDL_COOKIE } from '@/lib/hdl-preference'
import { SITE_URL } from '@/lib/seo'
import { DEFAULT_LOCALE, LOCALE_COOKIE, UI, asLanguage, asLocale } from '@/lib/i18n'

/** The one page without a locale in its path answers in the cookie's language. */
async function homeLocale() {
  const jar = await cookies()
  return asLocale(jar.get(LOCALE_COOKIE)?.value) ?? DEFAULT_LOCALE
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await homeLocale()
  const t = UI[locale]
  const title =
    locale === 'ko'
      ? 'code0.HDL — 코드로 회로를 만들고 파형으로 이해하는 BSV·Verilog·Chisel 학습'
      : 'code0.HDL — Build circuits in code, understand them through waveforms'
  return {
    title: { absolute: title },
    description: t.homeLead,
    alternates: { canonical: SITE_URL },
    openGraph: { title, description: t.homeLead, locale, type: 'website' },
  }
}

export default async function Home() {
  // Reading the reader's choices here rather than after hydration costs this
  // route its static render and buys the Korean home page arriving in Korean.
  // The HDL cookie is read only to honour a choice the reader already made;
  // with no choice the demo opens on none of the three.
  const jar = await cookies()
  const locale = asLocale(jar.get(LOCALE_COOKIE)?.value) ?? DEFAULT_LOCALE
  const hdl = asLanguage(jar.get(HDL_COOKIE)?.value)
  const t = UI[locale]
  const keepAll = locale === 'ko' ? 'text-pretty [word-break:keep-all]' : ''

  return (
    <>
      {/* The first viewport: a short full-width title block, then one execution
          panel that gets the whole content width. Emphasising the title at the
          panel's expense would shrink the code and the waveform, which are the
          point of the page. */}
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:pt-12">
        <header data-home-hero className={keepAll}>
          <h1
            className={`whitespace-pre-line text-3xl font-bold sm:text-4xl lg:text-5xl ${
              // Tight tracking suits Latin display type; Hangul set that tight
              // runs syllables into each other, so Korean keeps normal spacing.
              locale === 'ko'
                ? 'leading-[1.18] tracking-normal [word-break:keep-all]'
                : 'leading-[1.08] tracking-[-0.035em]'
            }`}
          >
            {t.homeTitle}
          </h1>
          <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">{t.homeLead}</p>
            <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
              <a
                href="#home-tracks"
                data-home-start
                className="rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(10,123,130,0.75)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-[#14181d] dark:shadow-[0_10px_24px_-12px_rgba(0,173,181,0.75)]"
              >
                {t.homeStart}
              </a>
              <Link
                href={`/learn/${locale}/fundamentals`}
                data-home-fundamentals
                className="rounded-md border border-slate-300 bg-white/60 px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-slate-700 dark:bg-slate-950/30 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100"
              >
                {t.homeFundamentals}
              </Link>
            </div>
          </div>
        </header>
        <div className="mt-8">
          <HomeDemo locale={locale} initial={hdl} />
        </div>
      </div>

      <div className={`mx-auto max-w-6xl px-4 pb-4 pt-16 sm:px-6 ${keepAll}`}>
        <section id="home-tracks" aria-labelledby="home-tracks-heading" className="scroll-mt-20">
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
          <div className="mt-8">
            <CourseCards locale={locale} mode="learn" />
          </div>
        </section>
      </div>

      <SiteFooter locale={locale} />
    </>
  )
}
