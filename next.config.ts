import type { NextConfig } from 'next'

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
}

export default nextConfig
