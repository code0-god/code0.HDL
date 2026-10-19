"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Says where the reader came from when a problem was opened from its chapter
 * (`?from=chapter`), with the way back. The query string is read after mount
 * so the page itself stays static; without the marker nothing renders and the
 * standard concept-return link beside it is the way to the chapter.
 */
export default function PracticeChapterContext({ href, chapterTitle, openedFrom, back }: { href: string; chapterTitle: string; openedFrom: string; back: string }) {
  const [fromChapter, setFromChapter] = useState(false);
  useEffect(() => {
    setFromChapter(new URLSearchParams(window.location.search).get("from") === "chapter");
  }, []);
  if (!fromChapter) return null;
  return (
    <p data-practice-chapter-context className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
      <span>{openedFrom}</span>
      <Link href={href} className="rounded-sm font-medium text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
        {back}: {chapterTitle}
      </Link>
    </p>
  );
}
