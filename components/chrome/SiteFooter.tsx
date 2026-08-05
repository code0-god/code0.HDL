import Link from "next/link";
import { UI, type Locale } from "@/lib/i18n";

export const REPO = "https://github.com/code0-god/code0.HDL";

/** The year in the LICENSE file. The range below runs from it to the build. */
const FIRST_YEAR = 2025;

/**
 * What the reader is looking at, stated once at the end of the page: what runs
 * the examples, what is translated and what is not, where the source is, and
 * where the operational pages are.
 *
 * Rendered by each route rather than by the root layout, which cannot know the
 * locale without making every page dynamic.
 */
export default function SiteFooter({ locale }: { locale: Locale }) {
  const t = UI[locale];

  // A server component, so this is evaluated once per render on the server and
  // never again in the browser — no hydration mismatch. On the statically
  // generated doc pages that render is the build, so the range ends at the year
  // the site was last built rather than the year it is being read.
  const year = new Date().getFullYear();
  const years = year > FIRST_YEAR ? `${FIRST_YEAR}–${year}` : `${FIRST_YEAR}`;

  const links = [
    { href: `/${locale}/about`, label: t.footerAbout, external: false },
    { href: REPO, label: t.footerSource, external: true },
    { href: `/${locale}/licenses`, label: t.footerLicenses, external: false },
    { href: `/${locale}/privacy`, label: t.footerPrivacy, external: false },
    { href: `/${locale}/terms`, label: t.footerTerms, external: false },
  ];

  const linkClass =
    "rounded-sm transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:text-slate-100";

  return (
    <footer className="mt-20 border-t border-slate-200 dark:border-slate-800">
      {/* The parked terminal sits fixed in the bottom-right corner; the extra
          room below keeps it off the last line of this. */}
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6">
        <div className="flex flex-col gap-8 sm:flex-row sm:justify-between">
          <div className="max-w-sm">
            <p className="font-mono text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              code0<span className="text-accent">.HDL</span>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t.footerTagline}
            </p>
          </div>

          <dl className="grid gap-3 text-sm sm:max-w-sm">
            <div className="flex gap-3">
              <dt className="w-24 shrink-0 text-slate-500 dark:text-slate-400">
                {t.footerExecutionTerm}
              </dt>
              <dd className="text-slate-700 dark:text-slate-300">
                {t.footerExecutionBefore}
                <code className="text-[13px]">/api/lab/execute</code>
                {t.footerExecutionAfter}
              </dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-24 shrink-0 text-slate-500 dark:text-slate-400">
                {t.footerExamplesTerm}
              </dt>
              <dd className="text-slate-700 dark:text-slate-300">{t.footerExamples}</dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-24 shrink-0 text-slate-500 dark:text-slate-400">
                {t.footerLanguagesTerm}
              </dt>
              <dd className="text-slate-700 dark:text-slate-300">{t.footerLanguages}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-5 dark:border-slate-800/70">
          <nav aria-label={t.footerLinksLabel}>
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500 dark:text-slate-400">
              {links.map(({ href, label, external }) => (
                <li key={href} className="flex items-center gap-4">
                  {external ? (
                    <a href={href} rel="noreferrer" className={linkClass}>
                      {label}
                    </a>
                  ) : (
                    <Link href={href} className={linkClass}>
                      {label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          {/* Said on every page rather than only on the licences page: the
              claim it disclaims is one a reader can form anywhere on the site. */}
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {t.footerUnofficial}
          </p>

          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            © {years} {t.footerCopyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
