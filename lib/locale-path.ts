import { asLocale } from "./i18n.ts";
import type { Locale } from "./i18n";

const LOCALIZED_PATH = /^\/(docs|practice|learn)\/([^/]+)(\/|$)/;
const LOCALIZED_PAGE_PATH = /^\/([^/]+)(\/|$)/;

export function localeFromPath(pathname: string): Locale | null {
  return asLocale(LOCALIZED_PATH.exec(pathname)?.[2] ?? LOCALIZED_PAGE_PATH.exec(pathname)?.[1]);
}

export function replacePathLocale(pathname: string, locale: Locale): string {
  if (pathname.startsWith("/docs/") || pathname.startsWith("/practice/") || pathname.startsWith("/learn/")) {
    return pathname.replace(LOCALIZED_PATH, `/$1/${locale}$3`);
  }
  if (asLocale(LOCALIZED_PAGE_PATH.exec(pathname)?.[1]) !== null) {
    return pathname.replace(LOCALIZED_PAGE_PATH, `/${locale}$2`);
  }
  return pathname;
}
