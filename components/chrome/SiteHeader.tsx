"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, Globe, Moon, Sun } from "./HeaderIcons";
import {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_CHANGE_EVENT,
  LOCALE_COOKIE,
  LANGUAGES,
  LANGUAGE_LABEL,
  LOCALE_LABEL,
  UI,
  asLocale,
  type Language,
  type Locale,
  type LocaleChangeDetail,
} from "@/lib/i18n";
import { localeFromPath, replacePathLocale } from "@/lib/locale-path";
import {
  HDL_CHANGE_EVENT,
  hdlFromPath,
  isPracticePath,
  readHdlCookie,
  rememberHdl,
  type HdlChangeDetail,
} from "@/lib/hdl-preference";

const THEME_KEY = "theme";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const PRACTICE_DETAIL_PATH = /^\/practice\/[^/]+\/[^/]+\/[^/]+\/[^/]+\/?$/;

function readCookie(name: string): string | null {
  return (
    document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(`${name}=`))
      ?.slice(name.length + 1) ?? null
  );
}

/**
 * The bar every page wears: the site name, the three HDLs as equal tabs, Learn,
 * Practice and Search for the current HDL, and the two global switches on the
 * right.
 *
 * Both switches are client work by necessity — the theme lives on the html
 * element and the locale is a segment of the current path — which is why this
 * whole bar is a client component and takes the shipped courses as a prop
 * rather than reading them off disk itself.
 */
export default function SiteHeader({
  courses,
  practiceLanguages,
}: {
  /** The HDLs that ship a textbook. */
  courses: readonly Language[];
  practiceLanguages: readonly Language[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState<"locale" | null>(null);
  const [dark, setDark] = useState<boolean | null>(null);
  const [stored, setStored] = useState<Locale | null>(null);
  const [storedHdl, setStoredHdl] = useState<Language | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const localeTriggerRef = useRef<HTMLButtonElement>(null);

  const pathLocale = localeFromPath(pathname);
  // A chapter says which language it is written in; everywhere else the stored
  // choice does. Read after mount, so nothing here disagrees with the markup
  // the server sent.
  const locale = pathLocale ?? stored ?? DEFAULT_LOCALE;
  const t = UI[locale];
  const pathHdl = hdlFromPath(pathname);
  // A textbook or Practice path names the HDL; elsewhere the reader's remembered
  // choice does. With neither there is no current HDL: no tab is marked, and
  // Learn and Practice lead to the pages where the reader chooses one.
  const hdl = pathHdl ?? storedHdl;
  const learnHrefFor = (language: Language) =>
    courses.includes(language) ? `/learn/${locale}/${language}` : `/learn/${locale}`;
  const practiceHrefFor = (language: Language) =>
    practiceLanguages.includes(language) ? `/practice/${locale}/${language}` : learnHrefFor(language);
  // A tab keeps the reader in the section they are in: Practice stays Practice.
  const tabHrefFor = (language: Language) =>
    isPracticePath(pathname) ? practiceHrefFor(language) : learnHrefFor(language);
  const learnHref = hdl ? learnHrefFor(hdl) : `/learn/${locale}`;
  const practiceHref = hdl ? practiceHrefFor(hdl) : `/practice/${locale}`;
  const searchHref = `/learn/${locale}/search`;
  const searchCurrent = pathname === searchHref;
  const learnCurrent =
    !searchCurrent &&
    (pathname === `/learn/${locale}` || pathname.startsWith(`/learn/${locale}/`) || pathname === `/docs/${locale}` || pathname.startsWith(`/docs/${locale}/`));
  const practiceCurrent = pathname === `/practice/${locale}` || pathname.startsWith(`/practice/${locale}/`);
  const fullWidth = PRACTICE_DETAIL_PATH.test(pathname);

  // The icon swap is CSS, so it never disagrees with the class the head script
  // already set. This mirrors it only to report the state to a screen reader,
  // and stays null until then rather than guessing during hydration.
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    setStored(asLocale(readCookie(LOCALE_COOKIE)));
    setStoredHdl(readHdlCookie(document.cookie));
    const onHdl = (event: Event) => setStoredHdl((event as CustomEvent<HdlChangeDetail>).detail.language);
    window.addEventListener(HDL_CHANGE_EVENT, onHdl);
    return () => window.removeEventListener(HDL_CHANGE_EVENT, onHdl);
  }, []);

  useEffect(() => {
    if (pathHdl) setStoredHdl(pathHdl);
  }, [pathHdl]);

  /** Screen readers announce the page in the language it is actually written in. */
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => setOpen(null), [pathname]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !barRef.current?.contains(e.target)) setOpen(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(null);
      localeTriggerRef.current?.focus();
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function toggleTheme() {
    const next = document.documentElement.classList.toggle("dark");
    setDark(next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch (error) {
      if (!(error instanceof DOMException || error instanceof Error)) throw error;
    }
  }

  function chooseLocale(code: Locale) {
    setOpen(null);
    setStored(code);
    document.cookie = `${LOCALE_COOKIE}=${code};path=/;max-age=${COOKIE_MAX_AGE};samesite=lax`;
    window.dispatchEvent(
      new CustomEvent<LocaleChangeDetail>(LOCALE_CHANGE_EVENT, { detail: { locale: code } })
    );

    // A push rather than a link so the terminal in the root layout stays mounted
    // with its edits. On a chapter that moves to the same chapter in the other
    // language; elsewhere it re-renders the page the server now answers in the
    // chosen one — the home page reads the cookie above.
    if (pathLocale) router.push(replacePathLocale(pathname, code));
    else router.refresh();
  }

  return (
    <header className="z-40 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 sm:sticky sm:top-0">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-accent focus:px-3 focus:py-1.5 focus:text-sm focus:font-medium focus:text-white"
      >
        {t.skipToContent}
      </a>
      <div
        ref={barRef}
        data-chrome-width={fullWidth ? "full" : "contained"}
        className={`mx-auto flex w-full flex-wrap items-center gap-0 px-4 sm:h-14 sm:flex-nowrap sm:gap-1 sm:px-6 ${
          fullWidth ? "max-w-none" : "max-w-6xl"
        }`}
      >
        <Link
          href="/"
          className="flex h-14 items-center rounded-md font-mono text-[15px] font-semibold tracking-tight text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent dark:text-slate-100 sm:h-auto"
        >
          code0<span className="text-accent">.HDL</span>
        </Link>

        <nav
          aria-label={t.hdlSelector}
          data-hdl-tabs
          className="order-last -mx-1 mb-2 grid w-[calc(100%+0.5rem)] grid-cols-3 gap-0.5 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-800 dark:bg-slate-900/40 sm:order-none sm:mx-0 sm:mb-0 sm:ml-4 sm:inline-grid sm:w-auto"
        >
          {LANGUAGES.map((language) => {
            const current = language === hdl;
            return (
              <Link
                key={language}
                href={tabHrefFor(language)}
                data-hdl-tab={language}
                aria-current={current ? "true" : undefined}
                onClick={() => rememberHdl(language)}
                className={`flex min-h-11 items-center justify-center rounded-md px-3 py-1 text-center text-sm transition-colors sm:min-h-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  current
                    ? "bg-white font-medium text-accent shadow-[0_1px_2px_rgba(15,23,42,0.08)] dark:bg-slate-800 dark:shadow-none"
                    : "text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                }`}
              >
                {LANGUAGE_LABEL[language]}
              </Link>
            );
          })}
        </nav>

        <nav aria-label={t.siteNavigation} className="ml-1 flex items-center gap-0 sm:ml-2 sm:gap-0.5">
          <Link
            href={learnHref}
            aria-current={learnCurrent ? "location" : undefined}
            className={`inline-flex min-h-11 items-center rounded-md px-2 py-1.5 sm:min-h-0 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-2.5 ${
              learnCurrent
                ? "text-accent"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
            }`}
          >
            {t.learn}
          </Link>
          <Link
            href={practiceHref}
            aria-current={practiceCurrent ? "location" : undefined}
            className={`inline-flex min-h-11 items-center rounded-md px-2 py-1.5 sm:min-h-0 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-2.5 ${
              practiceCurrent
                ? "text-accent"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
            }`}
          >
            {t.practice}
          </Link>
          <Link
            href={searchHref}
            aria-current={searchCurrent ? "location" : undefined}
            className={`inline-flex min-h-11 items-center rounded-md px-2 py-1.5 sm:min-h-0 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-2.5 ${
              searchCurrent
                ? "text-accent"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
            }`}
          >
            {t.search}
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-0.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={dark ?? undefined}
            aria-label={t.darkMode}
            title={t.darkMode}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-1.5 py-1.5 text-xs text-slate-600 sm:min-h-0 sm:min-w-0 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100 sm:p-2"
          >
            <span className="sm:hidden">{t.theme}</span>
            <span className="hidden sm:block">
              <Sun className="dark:hidden" />
              <Moon className="hidden dark:block" />
            </span>
          </button>

          <div className="relative">
            <button
              ref={localeTriggerRef}
              type="button"
              aria-expanded={open === "locale"}
              aria-haspopup="true"
              aria-label={`${t.language} — ${LOCALE_LABEL[locale]}`}
              title={`${t.language} — ${LOCALE_LABEL[locale]}`}
              onClick={() => setOpen(open === "locale" ? null : "locale")}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-1.5 py-1.5 text-xs transition-colors sm:min-h-0 sm:min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:p-2 ${
                open === "locale"
                  ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
              }`}
            >
              <span className="sm:hidden">{locale.toUpperCase()}</span>
              <span className="hidden sm:block"><Globe /></span>
            </button>

            {open === "locale" && (
              <div className="chrome-menu absolute right-0 top-full z-50 mt-2 w-40 rounded-xl border border-slate-200 bg-white p-1 shadow-[0_18px_44px_-18px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-[0_18px_44px_-14px_rgba(0,0,0,0.7)]">
                {LOCALES.map((code) => {
                  const current = code === locale;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => chooseLocale(code)}
                      aria-current={current ? "true" : undefined}
                      className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        current
                          ? "bg-slate-100 font-medium text-accent dark:bg-slate-800/70"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                      }`}
                    >
                      {LOCALE_LABEL[code]}
                      {current && <Check />}
                    </button>
                  );
                })}
                {!pathLocale && (
                  <p className="px-2.5 py-1.5 text-xs leading-snug text-slate-500 dark:text-slate-400">
                    {t.localeScope}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
