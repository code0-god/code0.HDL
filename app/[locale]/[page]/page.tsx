import { MDXRemote } from 'next-mdx-remote/rsc'
import remarkGfm from 'remark-gfm'
import { notFound } from 'next/navigation'
import StaticRedirect from '@/components/StaticRedirect'
import type { Metadata } from 'next'
import CodeBlock from '@/components/docs/CodeBlock'
import SiteFooter from '@/components/chrome/SiteFooter'
import ChiselNotices from '@/components/lab/ChiselNotices'
import { readSitePage } from '@/lib/site'
import { localeAlternates } from '@/lib/seo'
import { LOCALES, UI, asLocale } from '@/lib/i18n'
import { SITE_PAGES, asSitePage } from '@/lib/i18n-pages'

/**
 * The operational pages: about, licences, privacy. They live beside the
 * chapters rather than inside them — same MDX loader, same prose surface, but
 * outside the chapter navigation, because they are not part of any HDL's
 * reading order.
 *
 * `/[locale]/[page]` sits under the static `/docs`, `/learn` and `/practice`
 * routes, which win the match, so the two never collide. The former primer at
 * `/{locale}/fundamentals` is now the fundamentals course of the textbook.
 */
interface SitePageProps {
  params: Promise<{ locale: string; page: string }>
}

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => [...SITE_PAGES, 'fundamentals'].map((page) => ({ locale, page })))
}

export async function generateMetadata({ params }: SitePageProps): Promise<Metadata> {
  const { locale, page } = await params
  const known = asLocale(locale)
  const slug = asSitePage(page)
  if (!known || !slug) return {}

  const doc = readSitePage(slug, known)
  return {
    title: doc.meta.title,
    description: doc.meta.description,
    alternates: localeAlternates((l) => `/${l}/${slug}`, known),
    openGraph: {
      title: doc.meta.title,
      description: doc.meta.description,
      locale: known,
      type: 'article',
    },
    robots: doc.meta.noIndex ? { index: false, follow: true } : undefined,
  }
}

export default async function SiteContentPage({ params }: SitePageProps) {
  const { locale, page } = await params
  const known = asLocale(locale)
  if (known && page === 'fundamentals') return <StaticRedirect to={`/learn/${known}/fundamentals`} />
  const slug = asSitePage(page)
  if (!known || !slug) notFound()

  const doc = readSitePage(slug, known)
  const t = UI[known]

  const dates = [
    doc.meta.effective && `${t.siteEffective} ${doc.meta.effective}`,
    doc.meta.updated && `${t.siteUpdated} ${doc.meta.updated}`,
  ].filter(Boolean)

  return (
    <>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
        <article className={`prose prose-slate dark:prose-invert ${known === 'ko' ? 'text-pretty [word-break:keep-all]' : ''}`}>
          <MDXRemote
            source={doc.source}
            options={{
              parseFrontmatter: true,
              mdxOptions: { remarkPlugins: [remarkGfm] },
            }}
            components={{ pre: CodeBlock }}
          />
          {slug === 'licenses' && <ChiselNotices locale={known} />}
        </article>

        {dates.length > 0 && (
          <p className="mt-10 border-t border-slate-200 pt-5 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {dates.join(' · ')}
          </p>
        )}
      </div>

      <SiteFooter locale={known} />
    </>
  )
}
