"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { formatCurriculumNumber } from "@/lib/curriculum";
import type { ChapterNavigation, ChapterNavigationLink } from "@/lib/docs-navigation";
import { UI, topicLabel, type Locale } from "@/lib/i18n";
import DocNav from "./DocNav";

type CompactDocNavigationProps = Readonly<{
  locale: Locale;
  language: string;
  languageLabel: string;
  currentTopic: string;
  topics: readonly string[];
  navigation: ChapterNavigation;
}>;

function DirectionIcon({ direction }: Readonly<{ direction: "previous" | "next" }>) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 shrink-0 fill-none stroke-current" strokeWidth="1.5">
      <path d={direction === "previous" ? "m9.5 3.5-4.5 4.5 4.5 4.5M5 8h7" : "M6.5 3.5 11 8l-4.5 4.5M4 8h7"} />
    </svg>
  );
}

function AdjacentLink({
  link,
  locale,
  label,
  direction,
}: Readonly<{
  link: ChapterNavigationLink;
  locale: Locale;
  label: string;
  direction: "previous" | "next";
}>) {
  return (
    <Link
      href={link.href}
      className={`block min-w-0 rounded-md px-2.5 py-2 text-sm transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-800/60 ${direction === "next" ? "text-right" : ""}`}
    >
      <span className={`flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-slate-400 ${direction === "next" ? "justify-end" : ""}`}>
        {direction === "previous" && <DirectionIcon direction="previous" />}
        {label}
        {direction === "next" && <DirectionIcon direction="next" />}
      </span>
      <span className="mt-1 block min-w-0 text-pretty font-medium text-slate-700 [word-break:keep-all] dark:text-slate-300">
        {topicLabel(link.slug, locale)}
      </span>
    </Link>
  );
}

export function CompactDocNavigation({
  locale,
  language,
  languageLabel,
  currentTopic,
  topics,
  navigation,
}: CompactDocNavigationProps) {
  const pathname = usePathname();
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const t = UI[locale];
  const chapterNumber = formatCurriculumNumber(navigation.position + 1);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case "Escape":
        if (!open) return;
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      default:
        return;
    }
  };

  return (
    <div onKeyDown={handleKeyDown}>
      <div data-doc-disclosure>
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((current) => !current)}
          className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-left transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-800/60"
        >
          <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {languageLabel}
          </span>
          <span aria-hidden className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {chapterNumber}
          </span>
          <span className="min-w-0 flex-1 text-pretty text-sm font-medium text-slate-900 [word-break:keep-all] dark:text-slate-100">
            {topicLabel(currentTopic, locale)}
          </span>
          <svg aria-hidden viewBox="0 0 16 16" className={`h-4 w-4 shrink-0 fill-none stroke-current transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} strokeWidth="1.5">
            <path d="m3.5 6 4.5 4.5L12.5 6" />
          </svg>
        </button>
        <div id={panelId} hidden={!open} className="mt-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <DocNav locale={locale} language={language} topics={topics} />
        </div>
      </div>

      <nav
        data-doc-adjacent-navigation
        aria-label={`${t.chapterNavigation}: ${t.previousChapter}, ${t.nextChapter}`}
        className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-200 pt-3 dark:border-slate-800 sm:grid-cols-2"
      >
        {navigation.previous && (
          <AdjacentLink link={navigation.previous} locale={locale} label={t.previousChapter} direction="previous" />
        )}
        {navigation.next && (
          <div className={navigation.previous ? "" : "sm:col-start-2"}>
            <AdjacentLink link={navigation.next} locale={locale} label={t.nextChapter} direction="next" />
          </div>
        )}
      </nav>
    </div>
  );
}
