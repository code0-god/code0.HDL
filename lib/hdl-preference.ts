import { asLanguage, type Language } from "./i18n";

/**
 * The HDL the reader is currently working in. A Learn, legacy docs, or Practice
 * path names it; everywhere else the last choice does, kept in a cookie so the
 * home page can render the matching demo tab on the server instead of correcting
 * itself.
 */
export const HDL_COOKIE = "hdl";
export const HDL_CHANGE_EVENT = "code0hdl:hdl";
export type HdlChangeDetail = Readonly<{ language: Language }>;

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const HDL_PATH = /^\/(?:docs|practice|learn)\/[^/]+\/([^/]+)(?:\/|$)/;

export function hdlFromPath(pathname: string): Language | null {
  return asLanguage(HDL_PATH.exec(pathname)?.[1]);
}

export function isPracticePath(pathname: string): boolean {
  return pathname.startsWith("/practice/");
}

export function readHdlCookie(cookie: string): Language | null {
  const entry = cookie.split("; ").find((part) => part.startsWith(`${HDL_COOKIE}=`));
  return asLanguage(entry?.slice(HDL_COOKIE.length + 1));
}

export function rememberHdl(language: Language): void {
  document.cookie = `${HDL_COOKIE}=${language};path=/;max-age=${COOKIE_MAX_AGE};samesite=lax`;
  window.dispatchEvent(new CustomEvent<HdlChangeDetail>(HDL_CHANGE_EVENT, { detail: { language } }));
}
