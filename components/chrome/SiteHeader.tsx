"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_COOKIE,
  LOCALE_LABEL,
  LANGUAGE_LABEL,
  UI,
  asLocale,
  topicLabel,
  type Locale,
} from "@/lib/i18n";

export interface NavTree {
  language: string;
  topics: string[];
}

const THEME_KEY = "theme";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Which HDL and which locale the reader is currently inside, off the URL. */
const DOC_PATH = /^\/docs\/([^/]+)\/([^/]+)/;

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

  const match = DOC_PATH.exec(pathname);
  const inDocs = match !== null;
  // A doc says which language it is written in; everywhere else the stored
  // choice does. Read after mount, so nothing here disagrees with the markup
  // the server sent.
  const locale = asLocale(match?.[1]) ?? stored ?? DEFAULT_LOCALE;
  const language = match?.[2] ?? null;
  const t = UI[locale];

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
      if (!barRef.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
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
    } catch {
      /* the toggle still works for this visit */
    }
  }

  function chooseLocale(code: Locale) {
    setOpen(null);
    setStored(code);
    document.cookie = `${LOCALE_COOKIE}=${code};path=/;max-age=${COOKIE_MAX_AGE};samesite=lax`;

    // A push rather than a link so the terminal in the root layout stays mounted
    // with its edits. On a doc that moves to the same chapter in the other
    // language; elsewhere it re-renders the page the server now answers in the
    // chosen one — the home page reads the cookie above.
    if (inDocs) router.push(pathname.replace(`/docs/${locale}/`, `/docs/${code}/`));
    else router.refresh();
  }

  return (
    <header className="shrink-0 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      {/* First focusable thing on the page, and it lives here because this is
          the first component that knows which language to write it in. */}
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-accent focus:px-3 focus:py-1.5 focus:text-sm focus:font-medium focus:text-white"
      >
        {t.skipToContent}
      </a>
      <div
        ref={barRef}
        className="mx-auto flex h-14 max-w-6xl items-center gap-1 px-4 sm:px-6"
      >
        <Link
          href="/"
          className="rounded-md font-mono text-[15px] font-semibold tracking-tight text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent dark:text-slate-100"
        >
          code0<span className="text-accent">.HDL</span>
        </Link>

        <div className="relative ml-3">
          <button
            type="button"
            aria-expanded={open === "hdls"}
            aria-haspopup="true"
            onClick={() => setOpen(open === "hdls" ? null : "hdls")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              open === "hdls"
                ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
            }`}
          >
            {t.hdls}
            <Chevron open={open === "hdls"} />
          </button>

          {open === "hdls" && (
            <div className="chrome-menu absolute left-0 top-full z-50 mt-2 max-h-[70vh] w-[min(42rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-[0_18px_44px_-18px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-[0_18px_44px_-14px_rgba(0,0,0,0.7)]">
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
                        {LANGUAGE_LABEL[lang as keyof typeof LANGUAGE_LABEL] ?? lang}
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
            className="rounded-md p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
          >
            <Sun className="dark:hidden" />
            <Moon className="hidden dark:block" />
          </button>

          <div className="relative">
            <button
              type="button"
              aria-expanded={open === "locale"}
              aria-haspopup="true"
              aria-label={`${t.language} — ${LOCALE_LABEL[locale]}`}
              title={`${t.language} — ${LOCALE_LABEL[locale]}`}
              onClick={() => setOpen(open === "locale" ? null : "locale")}
              className={`rounded-md p-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                open === "locale"
                  ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
              }`}
            >
              <Globe />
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
                {!inDocs && (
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

/* One stroke weight and one box across the set, so they read as a family
   rather than as four borrowed glyphs. */

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

function Sun({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={`h-[18px] w-[18px] ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="10" cy="10" r="3.4" />
      <path d="M10 2.2v1.6M10 16.2v1.6M2.2 10h1.6M16.2 10h1.6M4.5 4.5l1.1 1.1M14.4 14.4l1.1 1.1M15.5 4.5l-1.1 1.1M5.6 14.4l-1.1 1.1" />
    </svg>
  );
}

function Moon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={`h-[18px] w-[18px] ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16.5 12.4A7 7 0 0 1 7.6 3.5a7 7 0 1 0 8.9 8.9z" />
    </svg>
  );
}

function Globe() {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="h-[18px] w-[18px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="10" cy="10" r="7.2" />
      <path d="M2.8 10h14.4" />
      <path d="M10 2.8c1.9 2 3 4.5 3 7.2s-1.1 5.2-3 7.2c-1.9-2-3-4.5-3-7.2s1.1-5.2 3-7.2z" />
    </svg>
  );
}

function Check() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="h-3.5 w-3.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}
