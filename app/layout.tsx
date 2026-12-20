import './globals.css'
import type { Metadata } from 'next'
import LabPanel from '@/components/lab/LabPanel'
import SiteHeader from '@/components/chrome/SiteHeader'
import { SITE_URL } from '@/lib/seo'
import { LANGUAGES } from '@/lib/i18n'
import { courses } from '@/lib/learn'
import { practiceLanguages } from '@/lib/practice'

export const metadata: Metadata = {
  // Absolute URLs for canonical, alternate and Open Graph tags are resolved
  // against this; without it Next emits relative ones and a crawler is free to
  // read /en/about and /ko/about as two copies of the same page.
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'code0.HDL — Learn and Run BSV, Verilog, and Chisel',
    template: '%s | code0.HDL',
  },
  description: 'Learn BSV, Verilog, and Chisel from one textbook per language, with runnable examples and graded practice.',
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

/**
 * Sets the document language before the first paint. The markup is prerendered
 * once for both locales, so the server cannot know which one a request wants
 * without giving up static rendering; the path names it on every localized
 * route and the cookie names it on the home page.
 */
const LANG_INIT = `try{var m=location.pathname.match(/^\\/(?:docs\\/|practice\\/|learn\\/)?(en|ko)(?:\\/|$)/),c=document.cookie.match(/(?:^|; )locale=(en|ko)/);document.documentElement.lang=(m&&m[1])||(c&&c[1])||"en"}catch(e){}`

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Read off disk, like every other inventory here, so a course or Practice
  // set is reachable from the header the moment its directory exists.
  const shipped = courses()
  const hdlCourses = LANGUAGES.filter((language) => shipped.includes(language))

  return (
    // The header sets `lang` to match the locale in the path; this is the value
    // before that runs, and the one non-doc pages keep.
    // data-scroll-behavior lets the router switch the global smooth scrolling
    // off during route changes. Without it, Next 16 animates its own reset to
    // the new segment, and the page lands part-way down (often at the footer).
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        <script dangerouslySetInnerHTML={{ __html: LANG_INIT }} />
        {/* LANG_INIT precedes paint; hide only the English fallback while Korean hydrates. */}
        <style>{'html[lang="ko"] [data-home-locale="en"]{visibility:hidden}'}</style>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8215121812485565"
          crossOrigin="anonymous"
        />
      </head>
      <body className="bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <SiteHeader courses={hdlCourses} practiceLanguages={practiceLanguages()} />
        {/* The page itself scrolls, so the browser keeps its own behavior:
            mobile toolbars collapse, find-in-page and anchors land, and the
            back button restores position. The header pins itself from 640px.
            Each route renders its own footer, because the locale it has to be
            written in is either a segment of that route's path or a cookie, and
            reading a cookie here would make every doc page dynamic to answer it. */}
        <main id="content">{children}</main>
        {/* Rendered by the root layout so it survives navigation between chapters. */}
        <LabPanel />
      </body>
    </html>
  )
}
