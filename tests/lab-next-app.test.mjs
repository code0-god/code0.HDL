import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { allDocs, DEFAULT_LOCALE } from './lab-helpers.mjs'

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
  // The home page reads the tree off disk now, so the language names are not
  // typed into it; what it must still do is link into the docs.
  assert(content.includes('DEFAULT_LOCALE'))
  assert(content.includes('topicsFor'))

  // The languages live in lib/i18n.ts, which the nav, the home page and the
  // route all read. Asserting on literals in the page would only prove where
  // somebody last typed them.
  const i18n = readFileSync(join(process.cwd(), 'lib', 'i18n.ts'), 'utf-8')
  for (const language of ['verilog', 'bsv', 'chisel']) {
    assert(i18n.includes(`"${language}"`), `lib/i18n.ts is missing ${language}`)
  }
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

test('every doc has prose the router can serve', () => {
  for (const { language, topic } of allDocs()) {
    const path = join(process.cwd(), 'docs', language, topic, `${DEFAULT_LOCALE}.mdx`)
    assert(readFileSync(path, 'utf-8').length > 0, `empty or missing ${path}`)
  }
})

test('the locale route generates its own params', () => {
  const routePath = join(process.cwd(), 'app', 'docs', '[locale]', '[language]', '[topic]', 'page.tsx')
  const content = readFileSync(routePath, 'utf-8')
  assert(content.includes('generateStaticParams'))
  // Params come from the discovered tree rather than a list typed here, which
  // is what lets a BSV chapter appear without touching the route.
  assert(content.includes('allDocs'))
  assert(content.includes('LOCALES'))
})

test('Build completes successfully', async () => {
  // This just tests that npm run build works (run manually with: npm run build)
  // The test scaffold file ensures the build succeeded
  const buildInfo = readFileSync(join(process.cwd(), '.next', 'BUILD_ID'), 'utf-8')
  assert(buildInfo.length > 0)
})
