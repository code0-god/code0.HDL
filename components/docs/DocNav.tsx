"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALES, LOCALE_LABEL, LANGUAGE_LABEL, topicLabel, type Locale } from "@/lib/i18n";

export interface NavTree {
  language: string;
  topics: string[];
}

/**
 * Every entry is a next/link, which matters more than it looks: a client
 * navigation re-renders the page under the terminal while leaving it mounted,
 * so an example edited on one doc is still there on the next. A plain anchor
 * would reload the document and throw that away — including the locale switch,
 * which is why that is a Link too.
 */
export default function DocNav({ locale, tree }: { locale: Locale; tree: NavTree[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Documentation" className="text-sm">
      <div className="mb-6 flex gap-1" role="group" aria-label="Language">
        {LOCALES.map((code) => {
          const current = code === locale;
          const href = pathname.replace(`/docs/${locale}/`, `/docs/${code}/`);
          return (
            <Link
              key={code}
              href={href}
              aria-current={current ? "true" : undefined}
              className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                current
                  ? "bg-slate-800/70 font-medium text-[#00ADB5]"
                  : "text-slate-500 hover:bg-slate-800/40 hover:text-slate-200"
              }`}
            >
              {LOCALE_LABEL[code]}
            </Link>
          );
        })}
      </div>

      <ul className="space-y-6">
        {tree.map(({ language, topics }) => (
          <li key={language}>
            <h2 className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate-500">
              {LANGUAGE_LABEL[language as keyof typeof LANGUAGE_LABEL] ?? language}
            </h2>
            <ul className="space-y-px">
              {topics.map((topic) => {
                const href = `/docs/${locale}/${language}/${topic}`;
                const current = pathname === href;
                return (
                  <li key={topic}>
                    <Link
                      href={href}
                      aria-current={current ? "page" : undefined}
                      className={`block rounded-md px-2.5 py-1.5 transition-colors ${
                        current
                          ? "bg-slate-800/70 font-medium text-[#00ADB5]"
                          : "text-slate-400 hover:bg-slate-800/40 hover:text-slate-100"
                      }`}
                    >
                      {topicLabel(topic)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </nav>
  );
}
