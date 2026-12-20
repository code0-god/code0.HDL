import { SITE_URL } from '@/lib/seo'

/** Destinations are inventory paths, never request input. Keep old example fragments. */
export default function StaticRedirect({ to }: { to: string }) {
  const replace = `location.replace(${JSON.stringify(to)} + location.search + location.hash)`
  return (
    <>
      <link rel="canonical" href={`${SITE_URL}${to}`} />
      <script dangerouslySetInnerHTML={{ __html: replace }} />
      <meta httpEquiv="refresh" content={`0;url=${to}`} />
      <a href={to}>{to}</a>
    </>
  )
}
