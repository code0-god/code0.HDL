"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, Chevron, Globe, Moon, Sun } from "./HeaderIcons";
import {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_CHANGE_EVENT,
  LOCALE_COOKIE,
  LOCALE_LABEL,
  LANGUAGE_LABEL,
  UI,
  asLocale,
  topicLabel,
  type Language,
  type Locale,
  type LocaleChangeDetail,
} from "@/lib/i18n";
import { localeFromPath, replacePathLocale } from "@/lib/locale-path";

export interface NavTree {
  language: Language;
  topics: string[];
}

const THEME_KEY = "theme";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Which HDL and which locale the reader is currently inside, off the URL. */
const DOC_PATH = /^\/docs\/([^/]+)\/([^/]+)/;
const PRACTICE_DETAIL_PATH = /^\/practice\/[^/]+\/bsv\/[^/]+\/[^/]+\/?$/;

function readCookie(name: string): string | null {
  return (
    document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(`${name}=`))
      ?.slice(name.length + 1) ?? null
  );
}

/**
 * The bar every page wears: the site name, one menu holding all three HDLs and
 * their chapters, and the two global switches on the right.
 *
 * Both switches are client work by necessity — the theme lives on the html
 * element and the locale is a segment of the current path — which is why this
 * whole bar is a client component and takes the chapter tree as a prop rather
 * than reading it off disk itself.
 */
export default function SiteHeader({ tree }: { tree: NavTree[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState<"hdls" | "locale" | null>(null);
  const [dark, setDark] = useState<boolean | null>(null);
  const [stored, setStored] = useState<Locale | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const hdlsTriggerRef = useRef<HTMLButtonElement>(null);
  const localeTriggerRef = useRef<HTMLButtonElement>(null);

  const pathLocale = localeFromPath(pathname);
  // A doc says which language it is written in; everywhere else the stored
  // choice does. Read after mount, so nothing here disagrees with the markup
  // the server sent.
  const locale = pathLocale ?? stored ?? DEFAULT_LOCALE;
  const language = DOC_PATH.exec(pathname)?.[2] ?? null;
  const t = UI[locale];
  const firstBsvTopic = tree.find((branch) => branch.language === "bsv")?.topics[0] ?? "introduction";
  const learnHref = `/docs/${locale}/bsv/${firstBsvTopic}`;
  const learnCurrent = pathname.startsWith(`/docs/${locale}/bsv/`);
  const practiceCurrent = pathname.startsWith(`/practice/${locale}/`);
  const fullWidth = PRACTICE_DETAIL_PATH.test(pathname);

  // The icon swap is CSS, so it never disagrees with the class the head script
  // already set. This mirrors it only to report the state to a screen reader,
  // and stays null until then rather than guessing during hydration.
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    setStored(asLocale(readCookie(LOCALE_COOKIE)));
  }, []);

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
      const trigger = open === "hdls" ? hdlsTriggerRef : localeTriggerRef;
      setOpen(null);
      trigger.current?.focus();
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
    // with its edits. On a doc that moves to the same chapter in the other
    // language; elsewhere it re-renders the page the server now answers in the
    // chosen one — the home page reads the cookie above.
    if (pathLocale) router.push(replacePathLocale(pathname, code));
    else router.refresh();
  }

  return (
    <header className="shrink-0 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-accent focus:px-3 focus:py-1.5 focus:text-sm focus:font-medium focus:text-white"
      >
        {t.skipToContent}
      </a>
      <div
        ref={barRef}
        data-chrome-width={fullWidth ? "full" : "contained"}
        className={`mx-auto flex h-14 w-full items-center gap-0 px-4 sm:gap-1 sm:px-6 ${
          fullWidth ? "max-w-none" : "max-w-6xl"
        }`}
      >
        <Link
          href="/"
          className="rounded-md font-mono text-[15px] font-semibold tracking-tight text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent dark:text-slate-100"
        >
          code0<span className="text-accent">.HDL</span>
        </Link>

        <nav aria-label={t.siteNavigation} className="ml-1 flex items-center gap-0 sm:ml-3 sm:gap-0.5">
          <Link
            href={learnHref}
            aria-current={learnCurrent ? "location" : undefined}
            className={`rounded-md px-1.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-2.5 ${
              learnCurrent
                ? "text-accent"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
            }`}
          >
            {t.learn}
          </Link>
          <Link
            href={`/practice/${locale}/bsv`}
            aria-current={practiceCurrent ? "location" : undefined}
            className={`rounded-md px-1.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-2.5 ${
              practiceCurrent
                ? "text-accent"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
            }`}
          >
            {t.practice}
          </Link>
        </nav>

        <div className="relative">
          <button
            ref={hdlsTriggerRef}
            type="button"
            aria-expanded={open === "hdls"}
            aria-haspopup="true"
            onClick={() => setOpen(open === "hdls" ? null : "hdls")}
            className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:gap-1.5 sm:px-2.5 ${
              open === "hdls"
                ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
            }`}
          >
            {t.hdls}
            <Chevron open={open === "hdls"} />
          </button>

          {open === "hdls" && (
            <div className="chrome-menu fixed inset-x-4 top-16 z-50 max-h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-[0_18px_44px_-18px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-[0_18px_44px_-14px_rgba(0,0,0,0.7)] lg:absolute lg:inset-x-auto lg:left-0 lg:top-full lg:mt-2 lg:w-[min(42rem,calc(100vw-2rem))]">
              <div className="grid gap-x-6 gap-y-5 sm:grid-cols-3">
                {tree.map(({ language: lang, topics }) => (
                  <section key={lang}>
                    <h2 className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <Link
                        href={`/docs/${locale}/${lang}/${topics[0]}`}
                        className={`rounded-sm transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:text-slate-100 ${
                          lang === language ? "text-accent" : ""
                        }`}
                      >
                        {LANGUAGE_LABEL[lang]}
                      </Link>
                    </h2>
                    <ul className="space-y-px">
                      {topics.map((topic) => {
                        const href = `/docs/${locale}/${lang}/${topic}`;
                        return (
                          <li key={topic}>
                            <Link
                              href={href}
                              aria-current={pathname === href ? "page" : undefined}
                              className={`block rounded-md px-2 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                                pathname === href
                                  ? "bg-slate-100 font-medium text-accent dark:bg-slate-800/70"
                                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                              }`}
                            >
                              {topicLabel(topic, locale)}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-0.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={dark ?? undefined}
            aria-label={t.darkMode}
            title={t.darkMode}
            className="inline-flex items-center rounded-md px-1.5 py-1.5 text-xs text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100 sm:p-2"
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
              className={`inline-flex items-center rounded-md px-1.5 py-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:p-2 ${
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
