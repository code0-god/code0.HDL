/** Canonical origin baked into the static export. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://hdl.code0.ai.kr"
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
