import DocNav from '@/components/docs/DocNav'
import { LANGUAGES, topicsFor, type Locale } from '@/lib/docs'

export default async function DocsLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params

  // Read off disk so a new BSV chapter appears in the rail the moment its
  // directory exists, without a list to keep in step.
  const tree = LANGUAGES.map((language) => ({
    language,
    topics: topicsFor(language),
  })).filter((entry) => entry.topics.length > 0)

  return (
    <div className="mx-auto flex max-w-6xl gap-12 px-6 py-10 lg:py-14">
      {/* Sticky on desktop so the matrix stays reachable however far the reader
          scrolls; above the article on narrow screens, where a rail would eat
          the measure. */}
      <aside className="hidden w-52 shrink-0 lg:block">
        <div className="sticky top-10">
          <DocNav locale={locale as Locale} tree={tree} />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="mb-10 border-b border-slate-800/60 pb-8 lg:hidden">
          <DocNav locale={locale as Locale} tree={tree} />
        </div>
        {/* The parked terminal sits in the bottom-right corner; this keeps the
            last line of a doc from ending up underneath it. */}
        <article className="prose prose-slate max-w-none pb-24 dark:prose-invert">
          {children}
        </article>
      </div>
    </div>
  )
}
