import './globals.css'
import type { Metadata } from 'next'
import LabPanel from '@/components/lab/LabPanel'
import SiteHeader from '@/components/chrome/SiteHeader'
import { SITE_URL } from '@/lib/seo'
import { LANGUAGES, topicsFor } from '@/lib/docs'

export const metadata: Metadata = {
  // Absolute URLs for canonical, alternate and Open Graph tags are resolved
  // against this; without it Next emits relative ones and a crawler is free to
  // read /en/about and /ko/about as two copies of the same page.
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'code0.HDL — Learn and Run BSV',
    template: '%s | code0.HDL',
  },
  description: 'Learn Bluespec SystemVerilog through connected documentation, runnable examples, and focused practice.',
  openGraph: {
    siteName: 'code0.HDL',
    type: 'website',
  },
}

/**
 * Applies the stored theme before the first paint. A React effect runs after
 * it, which is one frame of the wrong colour on every load.
 */
const THEME_INIT = `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme:dark)").matches)){document.documentElement.classList.add("dark")}}catch(e){}`

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Read off disk, like every other list of topics here, so a new chapter is in
  // the header menu the moment its directory exists.
  const tree = LANGUAGES.map((language) => ({
    language,
    topics: topicsFor(language),
  })).filter((entry) => entry.topics.length > 0)

  return (
    // The header sets `lang` to match the locale in the path; this is the value
    // before that runs, and the one non-doc pages keep.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7485527798234170"
          crossOrigin="anonymous"
        />
      </head>
      <body className="bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <div className="flex h-screen flex-col">
          <SiteHeader tree={tree} />
          {/* The footer scrolls with the page; only the header is pinned. Each
              route renders its own, because the locale it has to be written in
              is either a segment of that route's path or a cookie, and reading
              a cookie here would make every doc page dynamic to answer it. */}
          <main id="content" className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
        {/* Rendered by the root layout so it survives navigation between docs. */}
        <LabPanel />
      </body>
    </html>
  )
}
