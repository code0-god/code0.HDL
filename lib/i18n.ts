/**
 * Locale and language names, with no filesystem behind them. Kept apart from
 * lib/docs.ts because the nav is a client component: importing the loader there
 * drags `fs` into the browser bundle.
 */

export const LOCALES = ["en", "ko"] as const;
export type Locale = (typeof LOCALES)[number];

/** Prose falls back to this one; an example never needs a fallback. */
export const DEFAULT_LOCALE: Locale = "en";

/**
 * The reader's choice, for the pages that have no locale in their path — the
 * home page. A cookie rather than localStorage so the server renders that page
 * in the right language on the first paint instead of correcting it after.
 */
export const LOCALE_COOKIE = "locale";
export const LOCALE_CHANGE_EVENT = "code0hdl:locale";
export type LocaleChangeDetail = Readonly<{
  locale: Locale;
}>;

declare global {
  interface WindowEventMap {
    "code0hdl:locale": CustomEvent<LocaleChangeDetail>;
  }
}

/** Narrows anything — a cookie value, a route segment — to a known locale. */
export function asLocale(value: string | undefined | null): Locale | null {
  return (LOCALES as readonly string[]).includes(value ?? "") ? (value as Locale) : null;
}

export const LOCALE_LABEL: Record<Locale, string> = {
  en: "English",
  ko: "한국어",
};

export const LANGUAGES = ["bsv", "verilog", "chisel"] as const;
export type Language = (typeof LANGUAGES)[number];

export function asLanguage(value: string | undefined | null): Language | null {
  return LANGUAGES.find((language) => language === value) ?? null;
}

export const LANGUAGE_LABEL: Record<Language, string> = {
  verilog: "Verilog",
  bsv: "BSV",
  chisel: "Chisel",
};

/**
 * Falls back through English to the slug, so a BSV chapter following the
 * reference guide shows a readable name the moment its directory exists rather
 * than waiting on an entry in this table — half-translated and readable rather
 * than blank, the same rule the prose fallback follows.
 */
export { topicLabel } from "./topic-labels.mjs";
export { UI } from "./i18n-ui.ts";
export type { UiStrings } from "./i18n-ui.ts";
export { COURSE, LANGUAGE_BLURB } from "./i18n-pages.ts";
export type { CourseCopy } from "./i18n-pages.ts";
