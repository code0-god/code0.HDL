import { MDXRemote } from 'next-mdx-remote/rsc'
import remarkGfm from 'remark-gfm'
import { readDoc } from '@/lib/docs'
import RunInPanel from '@/components/lab/RunInPanel'

// Strips the YAML frontmatter block and enables GFM tables in the doc bodies.
const mdxOptions = {
  parseFrontmatter: true,
  mdxOptions: { remarkPlugins: [remarkGfm] },
}

const validLanguages = ['verilog', 'bsv', 'chisel']
const validTopics = ['basic-syntax', 'module', 'testbench', 'waveform']

interface DocsPageProps {
  params: Promise<{
    language: string
    topic: string
  }>
}

export async function generateStaticParams() {
  const params: Array<{ language: string; topic: string }> = []
  for (const language of validLanguages) {
    for (const topic of validTopics) {
      params.push({ language, topic })
    }
  }
  return params
}

export default async function DocsPage({ params }: DocsPageProps) {
  const { language, topic } = await params

  // Validate params
  if (!validLanguages.includes(language) || !validTopics.includes(topic)) {
    return <div className="p-4 text-red-600">Invalid language or topic</div>
  }

  try {
    const doc = readDoc(language, topic)

    return (
      <div className="space-y-6">
        {doc.example && (
          <RunInPanel
            load={{
              label: doc.title,
              runtime: doc.example.runtime,
              command: doc.example.command,
              files: doc.example.files,
            }}
          />
        )}
        <MDXRemote source={doc.source} options={mdxOptions} />
      </div>
    )
  } catch (err) {
    console.error(`Failed to load doc: ${language}/${topic}`, err)
    return <div className="p-4 text-red-600">Failed to load documentation</div>
  }
}
