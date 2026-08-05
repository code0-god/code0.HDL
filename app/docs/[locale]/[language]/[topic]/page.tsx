import { MDXRemote } from 'next-mdx-remote/rsc'
import remarkGfm from 'remark-gfm'
import { notFound } from 'next/navigation'
import { LOCALES, LANGUAGES, allDocs, readDoc, pickExample, type DocExample, type Locale } from '@/lib/docs'
import Example from '@/components/docs/Example'
import CodeBlock from '@/components/docs/CodeBlock'
import SourceNote from '@/components/docs/SourceNote'
import AdSlot from '@/components/ads/AdSlot'
import { localeAlternates } from '@/lib/seo'
import { LANGUAGE_LABEL, topicLabel } from '@/lib/i18n'
import type { Metadata } from 'next'
import type { LabLoad } from '@/components/lab/LabPanel'

interface DocsPageProps {
  params: Promise<{ locale: string; language: string; topic: string }>
}

export async function generateStaticParams() {
  return LOCALES.flatMap((locale) =>
    allDocs().map(({ language, topic }) => ({ locale, language, topic }))
  )
}

export async function generateMetadata({ params }: DocsPageProps): Promise<Metadata> {
  const { locale, language, topic } = await params
  if (!LOCALES.includes(locale as Locale) || !LANGUAGES.includes(language as never)) {
    return {}
  }

  let doc
  try {
    doc = readDoc(locale as Locale, language, topic)
  } catch {
    return {}
  }

  return {
    title: doc.title,
    description:
      doc.meta.description ??
      `${topicLabel(topic, locale as Locale)} — ${LANGUAGE_LABEL[language as keyof typeof LANGUAGE_LABEL] ?? language}, with a runnable example.`,
    alternates: localeAlternates((l) => `/docs/${l}/${language}/${topic}`, locale as Locale),
    openGraph: { title: doc.title, locale, type: 'article' },
  }
}

export default async function DocsPage({ params }: DocsPageProps) {
  const { locale, language, topic } = await params

  if (!LOCALES.includes(locale as Locale) || !LANGUAGES.includes(language as never)) {
    notFound()
  }

  let doc
  try {
    doc = readDoc(locale as Locale, language, topic)
  } catch {
    notFound()
  }

  // A chapter may carry several examples, each answering one question. The id
  // is what the panel compares to decide whether an arriving example is the one
  // already on screen, so it has to name the example, not just the chapter.
  const loadFor = (example: DocExample): LabLoad => ({
    id: `${language}/${topic}#${example.id}`,
    label: doc.title,
    runtime: example.runtime,
    command: example.command,
    files: example.files,
  })

  return (
    <>
      {doc.fellBack && (
        <p className="not-prose mb-8 rounded-lg border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200/90">
          이 문서는 아직 한국어로 번역되지 않아 영어 원문을 보여줍니다.
        </p>
      )}
      <MDXRemote
        source={doc.source}
        options={{
          parseFrontmatter: true,
          mdxOptions: { remarkPlugins: [remarkGfm] },
        }}
        components={{
          // The example files are shared across locales, so the prose only
          // names one and the component pulls it from the single copy on disk.
          // `id` picks which of the chapter's examples; a chapter with one may
          // leave it off.
          Example: ({ id, file }: { id?: string; file: string }) => {
            const example = pickExample(doc.examples, id)
            return <Example file={file} example={example} load={loadFor(example)} />
          },
          // Fenced blocks in the prose: same surface as the runnable ones,
          // without the filename or the Run they would imply.
          pre: CodeBlock,
          // Available to a chapter that wants a slot mid-prose. Renders nothing
          // today; suppressed outright while the page is falling back.
          AdSlot: (props: { placement: 'after-explanation' | 'after-example' }) => (
            <AdSlot {...props} suppressed={doc.fellBack || doc.meta.noAds === true} />
          ),
        }}
      />
      {doc.reference && <SourceNote locale={doc.locale} reference={doc.reference} />}
    </>
  )
}
