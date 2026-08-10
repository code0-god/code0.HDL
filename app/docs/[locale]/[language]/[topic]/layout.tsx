import DocNav from '@/components/docs/DocNav'
import SiteFooter from '@/components/chrome/SiteFooter'
import { notFound } from 'next/navigation'
import { topicsFor } from '@/lib/docs'
import { asLocale } from '@/lib/i18n'

export default async function DocsLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string; language: string }>
}) {
  const { locale, language } = await params
  const known = asLocale(locale)
  if (!known) notFound()

  // Read off disk so a new BSV chapter appears in the rail the moment its
  // directory exists, without a list to keep in step.
  const topics = topicsFor(language)

  return (
    <>
      <div className="mx-auto flex max-w-6xl gap-12 px-4 py-10 sm:px-6 lg:py-14">
        {/* Sticky on desktop so the chapters stay reachable however far the
            reader scrolls; above the article on narrow screens, where a rail
            would eat the measure. */}
        <aside className="hidden w-52 shrink-0 lg:block">
          <div className="sticky top-10">
            <DocNav locale={known} language={language} topics={topics} />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-10 border-b border-slate-200 pb-8 dark:border-slate-800/60 lg:hidden">
            <DocNav locale={known} language={language} topics={topics} />
          </div>
          <article
            className={`prose prose-slate max-w-none prose-h1:text-2xl dark:prose-invert ${
              known === 'ko' ? 'text-pretty [word-break:keep-all]' : ''
            }`}
          >
            {children}
          </article>
        </div>
      </div>

      <SiteFooter locale={known} />
    </>
  )
}
