import { existsSync, readFileSync } from 'fs'
import { join } from 'path'
import type { NextConfig } from 'next'
import { parse } from 'yaml'

const LOCALE = ':locale(en|ko)'

/**
 * Old addresses that lead to one place, answered before any page renders. A
 * redirect thrown from a page whose parameter was not prerendered (an old
 * lesson id under the chapter route, the old primer under the site-page route)
 * came back with its Location header doubled, which a client cannot follow;
 * a config redirect is one clean 308. The pages keep their own fallbacks.
 * Old docs topics stay in their route: a split topic needs its page.
 */
function legacyRedirects() {
  const redirects = [
    { source: `/${LOCALE}/fundamentals`, destination: '/learn/:locale/fundamentals', permanent: true },
  ]
  for (const course of ['fundamentals', 'bsv', 'verilog', 'chisel']) {
    const path = join(process.cwd(), 'learn', course, 'legacy.yaml')
    if (!existsSync(path)) continue
    const lessons = (parse(readFileSync(path, 'utf-8')) as { lessons?: Record<string, string> } | null)?.lessons ?? {}
    for (const [lesson, chapter] of Object.entries(lessons)) {
      redirects.push({ source: `/learn/${LOCALE}/${course}/${lesson}`, destination: `/learn/:locale/${course}/${chapter}`, permanent: true })
    }
  }
  return redirects
}

const nextConfig: NextConfig = {
  pageExtensions: ['ts', 'tsx', 'mdx'],
  experimental: {
    mdxRs: true,
  },
  /**
   * Where the build lands. Overridable so a deploy can build beside the running
   * version rather than on top of it.
   *
   * `next start` reads chunks off disk as requests arrive, so overwriting .next
   * under a live server is not a replacement — the pages it has already sent
   * name chunk hashes that no longer exist, and every one of them 404s. Building
   * into a staging directory and moving it into place while the process is down
   * is what separates a deploy that fails safely from one that leaves a
   * half-broken site up.
   */
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  async headers() {
    return [
      '/wasm/iverilog/11.0-84b4ebe-1/:path*',
      '/wasm/bsc/2026.07.1-stp-1/:path*',
    ].map(source => ({
      source,
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    }))
  },
  async redirects() {
    return legacyRedirects()
  },
}

export default nextConfig
