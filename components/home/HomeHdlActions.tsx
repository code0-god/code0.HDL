"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Language, Locale } from "@/lib/i18n";
import { HDL_CHANGE_EVENT, type HdlChangeDetail } from "@/lib/hdl-preference";

export default function HomeHdlActions({
  locale,
  initial,
  firstTopics,
  practiceLanguages,
  startLabel,
  practiceLabel,
}: Readonly<{
  locale: Locale;
  initial: Language;
  firstTopics: Readonly<Record<Language, string>>;
  practiceLanguages: readonly Language[];
  startLabel: string;
  practiceLabel: string;
}>) {
  const [hdl, setHdl] = useState<Language>(initial);

  useEffect(() => {
    const onHdl = (event: Event) => setHdl((event as CustomEvent<HdlChangeDetail>).detail.language);
    window.addEventListener(HDL_CHANGE_EVENT, onHdl);
    return () => window.removeEventListener(HDL_CHANGE_EVENT, onHdl);
  }, []);

  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <Link
        href={`/docs/${locale}/${hdl}/${firstTopics[hdl]}`}
        data-home-start={hdl}
        className="rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(10,123,130,0.75)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-[#14181d] dark:shadow-[0_10px_24px_-12px_rgba(0,173,181,0.75)]"
      >
        {startLabel}
      </Link>
      {practiceLanguages.includes(hdl) && (
        <Link
          href={`/practice/${locale}/${hdl}`}
          className="rounded-md border border-slate-300 bg-white/60 px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-slate-700 dark:bg-slate-950/30 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100"
        >
          {practiceLabel}
        </Link>
      )}
    </div>
  );
}
