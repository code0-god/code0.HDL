import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { allChapters, DEFAULT_LOCALE } from './lab-helpers.mjs'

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
  // typed into it; what it must still do is link into the textbook, through the
  // course cards that read the chapter inventory.
  assert(content.includes('DEFAULT_LOCALE'))
  assert(content.includes('CourseCards'))
  const cards = readFileSync(join(process.cwd(), 'components', 'docs', 'CourseCards.tsx'), 'utf-8')
  assert(cards.includes('chaptersFor'))

  // The languages live in lib/i18n.ts, which the nav, the home page and the
  // route all read. Asserting on literals in the page would only prove where
  // somebody last typed them.
  const i18n = readFileSync(join(process.cwd(), 'lib', 'i18n.ts'), 'utf-8')
  for (const language of ['verilog', 'bsv', 'chisel']) {
    assert(i18n.includes(`"${language}"`), `lib/i18n.ts is missing ${language}`)
  }
})

test('every chapter has prose the router can serve', () => {
  for (const { course, id } of allChapters()) {
    const path = join(process.cwd(), 'learn', course, id, `${DEFAULT_LOCALE}.mdx`)
    assert(readFileSync(path, 'utf-8').length > 0, `empty or missing ${path}`)
  }
})

test('the chapter route generates its own params', () => {
  const routePath = join(process.cwd(), 'app', 'learn', '[locale]', '[course]', '[chapter]', 'page.tsx')
  const content = readFileSync(routePath, 'utf-8')
  assert(content.includes('generateStaticParams'))
  // Params come from the discovered tree rather than a list typed here, which
  // is what lets a BSV chapter appear without touching the route.
  assert(content.includes('chaptersFor'))
  assert(content.includes('courses()'))
  assert(content.includes('LOCALES'))
})

test('Build completes successfully', async () => {
  // This just tests that npm run build works (run manually with: npm run build)
  // The test scaffold file ensures the build succeeded
  const distDir = process.env.NEXT_DIST_DIR ?? '.next'
  const buildInfo = readFileSync(join(process.cwd(), distDir, 'BUILD_ID'), 'utf-8')
  assert(buildInfo.length > 0)
})

test('package metadata prevents accidental source publication', () => {
  const manifest = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf-8'))
  const notices = readFileSync(join(process.cwd(), 'THIRD_PARTY_NOTICES.md'), 'utf-8')

  assert.equal(manifest.private, true)
  assert.deepEqual(manifest.files, ['LICENSE', 'README.md', 'THIRD_PARTY_NOTICES.md'])
  assert.doesNotMatch(notices, /<https:\/\/github\.com\/[^>]+\/issues>/)
})
