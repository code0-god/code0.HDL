import { MDXRemote } from 'next-mdx-remote/rsc'
import remarkGfm from 'remark-gfm'
import { readDoc, LANGUAGES, TOPICS } from '@/lib/docs'
import { rehypeFileMeta } from '@/lib/mdx/fileMeta'
import CodeBlock from '@/components/docs/CodeBlock'
import type { LabLoad } from '@/components/lab/LabPanel'

interface DocsPageProps {
  params: Promise<{
    language: string
    topic: string
  }>
}

export async function generateStaticParams() {
  return LANGUAGES.flatMap((language) => TOPICS.map((topic) => ({ language, topic })))
}

export default async function DocsPage({ params }: DocsPageProps) {
  const { language, topic } = await params

  if (!LANGUAGES.includes(language as never) || !TOPICS.includes(topic as never)) {
    return <div className="p-4 text-red-600">Invalid language or topic</div>
  }

  try {
    const doc = readDoc(language, topic)

    // Every named-file block runs the same thing: the example as a whole. The
    // reader should not have to find one blessed block to start from.
    const example: LabLoad | undefined = doc.example
      ? {
          id: `${language}/${topic}`,
          label: doc.title,
          runtime: doc.example.runtime,
          command: doc.example.command,
          files: doc.example.files,
        }
      : undefined

    return (
      <MDXRemote
        source={doc.source}
        options={{
          parseFrontmatter: true,
          mdxOptions: { remarkPlugins: [remarkGfm], rehypePlugins: [rehypeFileMeta] },
        }}
        components={{
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          pre: (props: any) => <CodeBlock {...props} example={example} />,
        }}
      />
    )
  } catch (err) {
    console.error(`Failed to load doc: ${language}/${topic}`, err)
    return <div className="p-4 text-red-600">Failed to load documentation</div>
  }
}
