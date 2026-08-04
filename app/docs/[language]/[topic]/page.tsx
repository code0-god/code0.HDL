import { readFileSync } from 'fs'
import { join } from 'path'
import { MDXRemote } from 'next-mdx-remote/rsc'
import remarkGfm from 'remark-gfm'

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

  const mdxPath = join(process.cwd(), 'docs', language, `${topic}.mdx`)

  try {
    const mdxContent = readFileSync(mdxPath, 'utf-8')

    return (
      <div className="space-y-6">
        <MDXRemote source={mdxContent} options={mdxOptions} />
      </div>
    )
  } catch (err) {
    console.error(`Failed to load MDX: ${mdxPath}`, err)
    return <div className="p-4 text-red-600">Failed to load documentation</div>
  }
}
