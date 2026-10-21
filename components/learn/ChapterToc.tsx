"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { formatCurriculumNumber } from "@/lib/curriculum";
import type { Locale } from "@/lib/i18n";
import { LEARN_COPY } from "./copy";

export type TocChapter = Readonly<{ id: string; title: string; number: number }>;
export type TocPart = Readonly<{ id: string; title: string; chapters: readonly TocChapter[] }>;
export type TocSection = Readonly<{ id: string; title: string; level: 2 | 3 }>;

const TOC_KEY = "code0hdl:learn-toc:v1";

/**
 * The one table of contents, beside the chapter: every part and chapter of the
 * course in official order, with the current chapter's sections nested under
 * it. On wide screens it is a sticky rail the reader can fold away to give the
 * code and waveforms the width; below that it is a closed disclosure above the
 * prose. Both are this component, so there is one list to keep right.
 */
export default function ChapterToc({
  variant,
  locale,
  course,
  courseTitle,
  parts,
  current,
  sections,
  previous,
  next,
}: {
  variant: "rail" | "compact";
  locale: Locale;
  course: string;
  courseTitle: string;
  parts: readonly TocPart[];
  current: TocChapter;
  sections: readonly TocSection[];
  previous: TocChapter | null;
  next: TocChapter | null;
}) {
  const copy = LEARN_COPY[locale];
  const keepAll = locale === "ko" ? "text-pretty [word-break:keep-all]" : "";
  const pathname = usePathname();
  const navId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(variant === "rail");
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const hrefFor = (id: string) => `/learn/${locale}/${course}/${id}`;

  // The rail remembers whether the reader folded it; the disclosure always starts closed.
  useEffect(() => {
    if (variant !== "rail") return;
    try {
      if (localStorage.getItem(TOC_KEY) === "closed") setOpen(false);
    } catch (error) {
      if (!(error instanceof DOMException || error instanceof Error)) throw error;
    }
  }, [variant]);

  useEffect(() => {
    if (variant === "compact") setOpen(false);
  }, [pathname, variant]);

  // The section whose heading was scrolled past most recently is the current one.
  useEffect(() => {
    if (sections.length === 0) return;
    const headings = sections.map((section) => document.getElementById(section.id)).filter((node): node is HTMLElement => node !== null);
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = 120;
      let found: string | null = null;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= line) found = heading.id;
        else break;
      }
      setActiveSection(found);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", read);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [sections]);

  const toggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (variant !== "rail") return;
    try {
      localStorage.setItem(TOC_KEY, nextOpen ? "open" : "closed");
    } catch (error) {
      if (!(error instanceof DOMException || error instanceof Error)) throw error;
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || !open || variant !== "compact") return;
    event.preventDefault();
    setOpen(false);
    triggerRef.current?.focus();
  };

  const list = (
    <nav id={navId} aria-label={copy.tableOfContents} hidden={!open} className="text-sm">
      {parts.map((part) => (
        <section key={part.id} aria-labelledby={`${navId}-${part.id}`} className="mt-4 first:mt-0">
          <h2 id={`${navId}-${part.id}`} className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {part.title}
          </h2>
          <ol className="space-y-px">
            {part.chapters.map((chapter) => {
              const isCurrent = chapter.id === current.id;
              return (
                <li key={chapter.id}>
                  <Link
                    href={hrefFor(chapter.id)}
                    aria-current={isCurrent ? "page" : undefined}
                    data-toc-chapter={chapter.id}
                    className={`grid grid-cols-[1.75rem_minmax(0,1fr)] gap-1 rounded-md px-2 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      isCurrent
                        ? "bg-slate-100 font-medium text-accent dark:bg-slate-800/70"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                    }`}
                  >
                    <span aria-hidden className="pt-px font-mono text-[11px] text-slate-500 dark:text-slate-400">{formatCurriculumNumber(chapter.number)}</span>
                    <span className="min-w-0 text-pretty [word-break:keep-all]">
                      {chapter.title.split("·").map((part, index) => (
                        <Fragment key={index}>{index > 0 && <>·<wbr /></>}{part}</Fragment>
                      ))}
                    </span>
                  </Link>
                  {isCurrent && sections.length > 0 && (
                    <ol data-toc-sections className="mb-1 ml-[2.25rem] mt-1 space-y-px border-l border-slate-200 pl-2 dark:border-slate-800">
                      {sections.map((section) => {
                        const active = section.id === activeSection;
                        return (
                          <li key={section.id} className={section.level === 3 ? "pl-3" : ""}>
                            <a
                              href={`#${section.id}`}
                              aria-current={active ? "location" : undefined}
                              className={`block rounded-sm px-1.5 py-1 text-[13px] leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                                active ? "font-medium text-accent" : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                              }`}
                            >
                              {section.title.split("·").map((part, index) => (
                                <Fragment key={index}>{index > 0 && <>·<wbr /></>}{part}</Fragment>
                              ))}
                            </a>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </nav>
  );

  if (variant === "rail") {
    return (
      <aside data-chapter-toc data-toc-state={open ? "open" : "closed"} className={`hidden lg:block ${open ? "w-56" : "w-10"} ${keepAll}`} onKeyDown={onKeyDown}>
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-1">
          <button
            ref={triggerRef}
            type="button"
            data-toc-toggle
            aria-expanded={open}
            aria-controls={navId}
            onClick={toggle}
            className="mb-3 flex min-h-11 w-full items-center gap-2 rounded-md px-2 text-left font-mono text-[11px] uppercase tracking-wider text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 shrink-0 fill-none stroke-current" strokeWidth="1.5">
              {open ? <path d="M10 3.5 5.5 8 10 12.5" /> : <path d="M6 3.5 10.5 8 6 12.5" />}
            </svg>
            <span className={open ? "" : "sr-only"}>{open ? copy.tocClose : copy.tocOpen}</span>
          </button>
          {open && <p className="mb-2 px-2 text-xs font-semibold text-slate-900 dark:text-slate-100">{courseTitle}</p>}
          {list}
        </div>
      </aside>
    );
  }

  return (
    <div data-chapter-disclosure className={`mb-10 border-b border-slate-200 pb-6 lg:hidden dark:border-slate-800 ${keepAll}`} onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={navId}
        onClick={toggle}
        className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-800/60"
      >
        <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">{copy.tableOfContents}</span>
        <span aria-hidden className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{formatCurriculumNumber(current.number)}</span>
        <span className="min-w-0 flex-1 text-pretty text-sm font-medium text-slate-900 [word-break:keep-all] dark:text-slate-100">{current.title}</span>
        <svg aria-hidden viewBox="0 0 16 16" className={`h-4 w-4 shrink-0 fill-none stroke-current transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} strokeWidth="1.5">
          <path d="m3.5 6 4.5 4.5L12.5 6" />
        </svg>
      </button>
      <div className={open ? "mt-3 border-t border-slate-200 pt-4 dark:border-slate-800" : ""}>{list}</div>
      <nav
        data-chapter-adjacent
        aria-label={copy.chapterNavigation}
        className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-200 pt-3 dark:border-slate-800 sm:grid-cols-2"
      >
        {previous && (
          <Link href={hrefFor(previous.id)} rel="prev" className="block min-w-0 rounded-md px-2.5 py-2 text-sm transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-800/60">
            <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400">← {copy.previousChapter}</span>
            <span className="mt-1 block min-w-0 text-pretty font-medium text-slate-700 [word-break:keep-all] dark:text-slate-300">{previous.title}</span>
          </Link>
        )}
        {next && (
          <Link href={hrefFor(next.id)} rel="next" className={`block min-w-0 rounded-md px-2.5 py-2 text-right text-sm transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-800/60 ${previous ? "" : "sm:col-start-2"}`}>
            <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400">{copy.nextChapter} →</span>
            <span className="mt-1 block min-w-0 text-pretty font-medium text-slate-700 [word-break:keep-all] dark:text-slate-300">{next.title}</span>
          </Link>
        )}
      </nav>
    </div>
  );
}
