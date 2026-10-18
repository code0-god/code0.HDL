import { MDXRemote } from 'next-mdx-remote/rsc'
import remarkGfm from 'remark-gfm'
import { notFound } from 'next/navigation'
import { LOCALES, LANGUAGES, allDocs, readDoc, pickExample, topicsFor, type DocExample, type Locale } from '@/lib/docs'
import Example from '@/components/docs/Example'
import CodeBlock from '@/components/docs/CodeBlock'
import SourceNote from '@/components/docs/SourceNote'
import { DocSequenceNav } from '@/components/docs/DocSequenceNav'
import { RelatedPracticeProblems } from '@/components/docs/RelatedPracticeProblems'
import AdSlot from '@/components/ads/AdSlot'
import { formatCurriculumNumber } from '@/lib/curriculum'
import { chapterNavigation } from '@/lib/docs-navigation'
import { localeAlternates } from '@/lib/seo'
import { LANGUAGE_LABEL, UI, asLocale, topicLabel } from '@/lib/i18n'
import type { Metadata } from 'next'
import type { LabLoad } from '@/components/lab/LabPanel'
import { practiceCopy } from '@/components/practice/copy'
import { listPracticeProblems } from '@/lib/practice'
import { asLanguage } from '@/lib/i18n'

interface DocsPageProps {
  params: Promise<{ locale: string; language: string; topic: string }>
}

export async function generateStaticParams() {
  return LOCALES.flatMap((locale) =>
    allDocs().map(({ language, topic }) => ({ locale, language, topic }))
  )
}

/**
 * The search-result line for a chapter that declared no description of its own.
 * Per locale, because a Korean page whose snippet ends in English reads as a
 * machine translation of an English site, which is the opposite of what these
 * pages are.
 */
function docDescription(locale: Locale, language: string, topic: string): string {
  const chapter = topicLabel(topic, locale)
  const knownLanguage = LANGUAGES.find((candidate) => candidate === language)
  const label = knownLanguage ? LANGUAGE_LABEL[knownLanguage] : language

  return locale === 'ko'
    ? `${chapter} — 실행 예제가 포함된 ${label} 문서.`
    : `${chapter} — ${label} documentation with runnable examples.`
}

export async function generateMetadata({ params }: DocsPageProps): Promise<Metadata> {
  const { locale, language, topic } = await params
  const known = asLocale(locale)
  if (!known || !LANGUAGES.some((candidate) => candidate === language)) {
    return {}
  }

  let doc
  try {
    doc = readDoc(known, language, topic)
  } catch (error) {
    if (!(error instanceof Error)) throw error
    return {}
  }

  return {
    title: doc.title,
    description: doc.meta.description ?? docDescription(known, language, topic),
    alternates: localeAlternates((l) => `/docs/${l}/${language}/${topic}`, known),
    openGraph: { title: doc.title, locale, type: 'article' },
  }
}

export default async function DocsPage({ params }: DocsPageProps) {
  const { locale, language, topic } = await params
  const known = asLocale(locale)

  if (!known || !LANGUAGES.some((candidate) => candidate === language)) {
    notFound()
  }

  const navigation = chapterNavigation({
    locale: known,
    language,
    currentTopic: topic,
    topics: topicsFor(language),
  })
  if (!navigation) notFound()

  let doc
  try {
    doc = readDoc(known, language, topic)
  } catch (error) {
    if (!(error instanceof Error)) throw error
    notFound()
  }

  // A chapter may carry several examples, each answering one question. The id
  // is what the panel compares to decide whether an arriving example is the one
  // already on screen, so it has to name the example, not just the chapter.
  const loadFor = (example: DocExample): LabLoad => ({
    id: `${language}/${topic}#${example.id}`,
    label: doc.title,
    runtime: language,
    command: example.command,
    files: example.files,
  })
  const hdl = asLanguage(language)
  if (!hdl) notFound()
  const relatedProblems = listPracticeProblems(known, hdl)
      .filter((problem) => problem.metadata.relatedDocsPath === `${language}/${topic}`)
      .map((problem) => ({
        id: problem.id,
        anchorId: `practice-${problem.id.replace("/", "-")}`,
        title: problem.metadata.title,
        description: problem.metadata.description,
        order: problem.metadata.order,
        relatedExampleId: problem.metadata.relatedExampleId,
      }))
  const docNumber = formatCurriculumNumber(navigation.position + 1)
  const relatedByExampleId = new Map<string, (typeof relatedProblems)[number][]>()
  for (const problem of relatedProblems) {
    const problems = relatedByExampleId.get(problem.relatedExampleId)
    if (problems) {
      problems.push(problem)
    } else {
      relatedByExampleId.set(problem.relatedExampleId, [problem])
    }
  }
  const relatedCopy = practiceCopy(known, hdl)
  // The first <Example> the prose places, so the jump lands where a reader
  // reading from the top would first meet a Run; a tag without an id names the
  // chapter's single example.
  const firstTag = /<Example\b([^>]*)>/.exec(doc.source)
  const firstExample = firstTag
    ? pickExample(doc.examples, /\bid="([^"]+)"/.exec(firstTag[1])?.[1]).id
    : undefined

  return (
    <>
      {doc.fellBack && (
        <p className="not-prose mb-8 rounded-lg border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200/90">
          이 문서는 아직 한국어판이 없어 영어 문서를 표시한다.
        </p>
      )}
      <MDXRemote
        source={doc.source}
        options={{
          parseFrontmatter: true,
          mdxOptions: { remarkPlugins: [remarkGfm] },
        }}
        components={{
          // A chapter can be long before its first Run. The jump under the
          // title lets a reader who wants to see the circuit work first do so,
          // then come back to the prose.
          h1: ({ children }: { children: React.ReactNode }) => (
            <>
              <h1 data-curriculum-number={docNumber} className="flex items-baseline gap-3">
                <span aria-hidden className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {docNumber}
                </span>
                <span>{children}</span>
              </h1>
              {firstExample && (
                <p className="not-prose -mt-4 mb-6 text-sm">
                  <a
                    href={`#example-${firstExample}`}
                    data-docs-first-example
                    className="rounded-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {UI[known].docsFirstExample} ↓
                  </a>
                </p>
              )}
            </>
          ),
          // The example files are shared across locales, so the prose only
          // names one and the component pulls it from the single copy on disk.
          // `id` picks which of the chapter's examples; a chapter with one may
          // leave it off.
          Example: ({ id, file }: { id?: string; file: string }) => {
            const example = pickExample(doc.examples, id)
            const problems = relatedByExampleId.get(example.id)
            return (
              <>
                <Example file={file} example={example} load={loadFor(example)} label={UI[known].demoRun} />
                {problems && file === example.files.at(-1)?.name && (
                  <RelatedPracticeProblems
                    locale={known}
                    language={hdl}
                    heading={relatedCopy.relatedHeading}
                    intro={relatedCopy.relatedIntro}
                    actionLabel={relatedCopy.openProblem}
                    problems={problems}
                  />
                )}
              </>
            )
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
      <DocSequenceNav locale={known} navigation={navigation} />
    </>
  )
}
