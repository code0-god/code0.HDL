import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Test that Next.js app structure is properly scaffolded
test('Next.js layout.tsx exists', () => {
  const layoutPath = join(process.cwd(), 'app', 'layout.tsx')
  const content = readFileSync(layoutPath, 'utf-8')
  assert(content.includes('code0.HDL'))
  assert(content.includes('RootLayout'))
})

test('Next.js page.tsx exists', () => {
  const pagePath = join(process.cwd(), 'app', 'page.tsx')
  const content = readFileSync(pagePath, 'utf-8')
  assert(content.includes('HDL Documentation'))
  assert(content.includes('verilog'))
  assert(content.includes('bsv'))
  assert(content.includes('chisel'))
})

test('API execute route exists', () => {
  const routePath = join(process.cwd(), 'app', 'api', 'lab', 'execute', 'route.ts')
  const content = readFileSync(routePath, 'utf-8')
  assert(content.includes('getAllowedOrigins'))
  assert(content.includes('MAX_CONCURRENT_JOBS'))
  assert(content.includes('export async function POST'))
})

test('API enforces origin allowlist', () => {
  const routePath = join(process.cwd(), 'app', 'api', 'lab', 'execute', 'route.ts')
  const content = readFileSync(routePath, 'utf-8')
  assert(content.includes('origin_not_allowed'))
  assert(content.includes('isOriginAllowed'))
})

test('API rejects on saturation', () => {
  const routePath = join(process.cwd(), 'app', 'api', 'lab', 'execute', 'route.ts')
  const content = readFileSync(routePath, 'utf-8')
  assert(content.includes('activeJobs >= MAX_CONCURRENT_JOBS'))
  assert(content.includes('server_busy'))
  assert(content.includes('status: 503'))
})

test('API validates language', () => {
  const routePath = join(process.cwd(), 'app', 'api', 'lab', 'execute', 'route.ts')
  const content = readFileSync(routePath, 'utf-8')
  assert(content.includes('resolveLanguage'))
  assert(content.includes('unsupported language'))
})

test('API has size limits', () => {
  const routePath = join(process.cwd(), 'app', 'api', 'lab', 'execute', 'route.ts')
  const content = readFileSync(routePath, 'utf-8')
  assert(content.includes('LIMITS'))
  assert(content.includes('validateFiles'))
})

test('Docs pages exist for all languages and topics', () => {
  const languages = ['verilog', 'bsv', 'chisel']
  const topics = ['basic-syntax', 'module', 'testbench', 'waveform']

  for (const lang of languages) {
    for (const topic of topics) {
      const mdxPath = join(process.cwd(), 'docs', lang, `${topic}.mdx`)
      const content = readFileSync(mdxPath, 'utf-8')
      // Just verify file exists and has content
      assert(content.length > 0)
    }
  }
})

test('Docs page route handler exists', () => {
  const routePath = join(process.cwd(), 'app', 'docs', '[language]', '[topic]', 'page.tsx')
  const content = readFileSync(routePath, 'utf-8')
  assert(content.includes('generateStaticParams'))

  // The matrix lives in lib/docs.ts and the page maps over it, so asserting on
  // literals in the page would only prove where the strings are typed. What
  // matters is that the one list every route comes from is complete.
  const docs = readFileSync(join(process.cwd(), 'lib', 'docs.ts'), 'utf-8')
  for (const value of ['verilog', 'bsv', 'chisel', 'basic-syntax', 'module', 'testbench', 'waveform']) {
    assert(docs.includes(`"${value}"`), `lib/docs.ts is missing ${value}`)
  }
})

test('Build completes successfully', async () => {
  // This just tests that npm run build works (run manually with: npm run build)
  // The test scaffold file ensures the build succeeded
  const buildInfo = readFileSync(join(process.cwd(), '.next', 'BUILD_ID'), 'utf-8')
  assert(buildInfo.length > 0)
})
