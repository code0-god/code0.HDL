import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
}

/**
 * Rendered outside any locale segment, so it stays in the default language
 * rather than guessing. No footer and no ad slot: an error page is not a place
 * to sell anything.
 */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 sm:px-6">
      <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
        404
      </p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight">This page does not exist</h1>
      <p className="mt-3 text-slate-600 dark:text-slate-400">
        The chapter may have been renamed, or the address may be mistyped. The HDLs menu in
        the header lists every chapter that exists.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Back to the home page
      </Link>
    </div>
  )
}
