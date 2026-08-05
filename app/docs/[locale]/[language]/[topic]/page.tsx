import { MDXRemote } from 'next-mdx-remote/rsc'
import remarkGfm from 'remark-gfm'
import { notFound } from 'next/navigation'
import { LOCALES, LANGUAGES, allDocs, readDoc, type Locale } from '@/lib/docs'
import Example from '@/components/docs/Example'
import CodeBlock from '@/components/docs/CodeBlock'
import type { LabLoad } from '@/components/lab/LabPanel'

interface DocsPageProps {
  params: Promise<{ locale: string; language: string; topic: string }>
}

export async function generateStaticParams() {
  return LOCALES.flatMap((locale) =>
    allDocs().map(({ language, topic }) => ({ locale, language, topic }))
  )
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

  // Every block of this example runs the same thing, so the reader does not
  // have to find one blessed block to start from.
  const load: LabLoad = {
    id: `${language}/${topic}`,
    label: doc.title,
    runtime: doc.example.runtime,
    command: doc.example.command,
    files: doc.example.files,
  }

  return (
    <>
      {doc.fellBack && (
        <p className="not-prose mb-8 rounded-lg border border-amber-900/40 bg-amber-950/20 px-4 py-3 text-sm text-amber-200/90">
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
          Example: ({ file }: { file: string }) => (
            <Example file={file} example={doc.example} load={load} />
          ),
          // Fenced blocks in the prose: same surface as the runnable ones,
          // without the filename or the Run they would imply.
          pre: CodeBlock,
        }}
      />
    </>
  )
}
