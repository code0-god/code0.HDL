import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'

/**
 * Everything readable is crawlable. The execution API is not a page and has
 * nothing to index, and a crawler that follows it would spend the shared
 * sandbox slots on nothing.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: '/api/' }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
