import Link from "next/link";
import { LANGUAGE_LABEL, topicLabel, type Locale } from "@/lib/i18n";
import type { NavTree } from "./SiteHeader";

type LanguageSectionProps = Readonly<{
  branch: NavTree;
  locale: Locale;
  pathname: string;
  primary: boolean;
}>;

function LanguageSection({ branch, locale, pathname, primary }: LanguageSectionProps) {
  const languageHref = `/docs/${locale}/${branch.language}/${branch.topics[0]}`;
  const languageCurrent = pathname.startsWith(`/docs/${locale}/${branch.language}/`);

  return (
    <section data-hdl-language={branch.language} className="min-w-0">
      <h2 className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
        <Link
          href={languageHref}
          className={`rounded-sm transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:text-slate-100 ${
            languageCurrent ? "text-accent" : ""
          }`}
        >
          {LANGUAGE_LABEL[branch.language]}
        </Link>
      </h2>
      <ul className={`space-y-px ${primary ? "sm:grid sm:grid-cols-2 sm:gap-x-3 sm:space-y-0" : ""}`}>
        {branch.topics.map((topic) => {
          const href = `/docs/${locale}/${branch.language}/${topic}`;
          return (
            <li key={topic} className="min-w-0">
              <Link
                data-hdl-topic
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
  );
}

type HdlMenuProps = Readonly<{
  tree: readonly NavTree[];
  locale: Locale;
  pathname: string;
}>;

export function HdlMenu({ tree, locale, pathname }: HdlMenuProps) {
  const primary = tree.find((branch) => branch.language === "bsv");
  const references = tree.filter((branch) => branch.language !== "bsv");

  return (
    <div
      data-hdl-menu
      className="chrome-menu fixed inset-x-4 top-16 z-50 max-h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-[0_18px_44px_-18px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-[0_18px_44px_-14px_rgba(0,0,0,0.7)] lg:absolute lg:inset-x-auto lg:left-0 lg:top-full lg:mt-2 lg:w-[min(48rem,calc(100vw-2rem))]"
    >
      <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(12rem,1fr)] sm:items-start">
        <div data-hdl-pane="primary" className="min-w-0">
          {primary && (
            <LanguageSection branch={primary} locale={locale} pathname={pathname} primary />
          )}
        </div>
        <div
          data-hdl-pane="references"
          className="grid min-w-0 gap-5 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/40"
        >
          {references.map((branch) => (
            <LanguageSection
              key={branch.language}
              branch={branch}
              locale={locale}
              pathname={pathname}
              primary={false}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
