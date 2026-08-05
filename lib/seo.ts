/**
 * Where this site answers from, for the absolute URLs metadata needs. Set
 * NEXT_PUBLIC_SITE_URL in the deployment; the fallback keeps a local build
 * working and is wrong everywhere else, which is the intended failure mode —
 * a canonical pointing at localhost is visible, one pointing at someone else's
 * domain is not.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
).replace(/\/$/, "");

import { LOCALES, type Locale } from "@/lib/i18n";

/**
 * Canonical plus one alternate per locale, so `/en/...` and `/ko/...` are read
 * as translations of one page rather than as duplicates of each other.
 */
export function localeAlternates(path: (locale: Locale) => string, current: Locale) {
  return {
    canonical: `${SITE_URL}${path(current)}`,
    languages: Object.fromEntries(
      LOCALES.map((locale) => [locale, `${SITE_URL}${path(locale)}`])
    ),
  };
}
