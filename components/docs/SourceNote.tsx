import Link from "next/link";
import { UI, type Locale } from "@/lib/i18n";
import type { PageReference } from "@/lib/content";

/**
 * What a chapter took from where, at the end of the chapter.
 *
 * The distinction it carries is the one the licences page turns on: following a
 * specification's subject order is not reproducing its sentences. `reference`
 * says the order came from there and the prose did not; `adapted` and `quoted`
 * say some of the source's own material is on the page, and point at the
 * licences page for whose terms it arrived under.
 *
 * Set outside the prose — a lighter surface, smaller type — so it reads as a
 * note about the page rather than as its last paragraph.
 */
export default function SourceNote({
  locale,
  reference,
}: {
  locale: Locale;
  reference: PageReference;
}) {
  const t = UI[locale];

  // Reworking a source and quoting it are different claims about the same page,
  // and a page that quotes must not say it reformatted. Both still point at the
  // licences page, which is what having reproduced anything at all obliges.
  const quoted = reference.mode === "quoted";
  const adapted = reference.mode === "adapted";
  const reproduces = quoted || adapted;

  const title = reference.url ? (
    <a
      href={reference.url}
      rel="noreferrer"
      className="text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {reference.title}
    </a>
  ) : (
    <em className="not-italic text-slate-800 dark:text-slate-200">{reference.title}</em>
  );

  const section = reference.section
    ? locale === "ko"
      ? ` ${t.sourceNoteSection}${reference.section}절`
      : ` ${t.sourceNoteSection}${reference.section}`
    : "";

  return (
    <aside
      aria-label={t.sourceNoteHeading}
      className="not-prose mt-14 rounded-lg border border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-900/40"
    >
      <h2 className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {t.sourceNoteHeading}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {reproduces ? (
          <>
            {quoted ? t.sourceNoteQuotedBefore : t.sourceNoteAdaptedBefore}
            {title}
            {section}
            {quoted ? t.sourceNoteQuotedAfter : t.sourceNoteAdaptedAfter}{" "}
            {t.sourceNoteLicenceBefore}
            <Link
              href={`/${locale}/licenses`}
              className="text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {t.footerLicenses}
            </Link>
            {t.sourceNoteLicenceAfter}
          </>
        ) : (
          <>
            {t.sourceNoteFollowsBefore}
            {title}
            {section}
            {t.sourceNoteFollowsAfter}
          </>
        )}
        {reference.note ? ` ${reference.note}` : null}
      </p>
    </aside>
  );
}
