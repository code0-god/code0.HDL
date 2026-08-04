import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  pageExtensions: ['ts', 'tsx', 'mdx'],
  experimental: {
    mdxRs: true,
  },
  async redirects() {
    return [
      // The docs used to live at /docs/<language>/<topic>. Handled here rather
      // than as a route, because a [language] segment beside [locale] is the
      // same position under two names and Next refuses to route it.
      {
        source: '/docs/:language(verilog|bsv|chisel)/:topic',
        destination: '/docs/en/:language/:topic',
        permanent: true,
      },
    ]
  },
}

export default nextConfig
