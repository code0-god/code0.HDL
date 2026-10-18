import Link from "next/link";
import { formatCurriculumNumber } from "@/lib/curriculum";
import { topicsFor } from "@/lib/docs";
import { practiceLanguages } from "@/lib/practice";
import { COURSE, LANGUAGES, LANGUAGE_LABEL, UI, topicLabel, type Locale } from "@/lib/i18n";

/** How many opening chapters a card names before it hands over to the course page. */
const PREVIEW = 4;

const primaryLink =
  "inline-flex items-center rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-[#14181d]";
const secondaryLink =
  "inline-flex items-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100";

/**
 * The three courses, one card each, in one format.
 *
 * Every card carries the same fields in the same order, with the same action
 * treatment, because the site has no default or central HDL: the reader chooses.
 * The order BSV, Verilog, Chisel is only a stable sequence. `learn` leads to a
 * course overview and `practice` to a Practice index; a course without Practice
 * problems is simply absent from the practice chooser rather than disabled.
 */
export default function CourseCards({ locale, mode }: { locale: Locale; mode: "learn" | "practice" }) {
  const t = UI[locale];
  const practice = practiceLanguages();
  const courses = LANGUAGES.map((language) => ({ language, topics: topicsFor(language) })).filter(
    ({ language, topics }) => topics.length > 0 && (mode === "learn" || practice.includes(language))
  );
  const keepAll = locale === "ko" ? "text-pretty [word-break:keep-all]" : "";

  return (
    <div className={`grid gap-6 md:grid-cols-3 ${keepAll}`}>
      {courses.map(({ language, topics }) => {
        const course = COURSE[locale][language];
        const overview = `/docs/${locale}/${language}`;
        const index = `/practice/${locale}/${language}`;
        return (
          <section
            key={language}
            data-course-card={language}
            aria-labelledby={`course-${mode}-${language}`}
            className="flex min-w-0 flex-col rounded-xl border border-slate-200 p-5 dark:border-slate-800"
          >
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              {LANGUAGE_LABEL[language]}
            </p>
            <h3 id={`course-${mode}-${language}`} className="mt-2 text-lg font-semibold leading-snug text-slate-900 dark:text-slate-100">
              {course.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{course.summary}</p>

            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="font-medium text-slate-900 dark:text-slate-100">{t.courseOutcomes}</dt>
                <dd>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-600 dark:text-slate-400">
                    {course.outcomes.map((outcome) => (
                      <li key={outcome}>{outcome}</li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-900 dark:text-slate-100">{t.coursePrerequisites}</dt>
                <dd className="mt-1 text-slate-600 dark:text-slate-400">{course.prerequisites}</dd>
              </div>
            </dl>

            {mode === "learn" && (
              <ol className="mt-4 space-y-1 border-t border-slate-200 pt-4 text-sm dark:border-slate-800">
                {topics.slice(0, PREVIEW).map((topic, position) => (
                  <li key={topic} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-1">
                    <span aria-hidden="true" className="font-mono text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                      {formatCurriculumNumber(position + 1)}
                    </span>
                    <Link
                      href={`/docs/${locale}/${language}/${topic}`}
                      className="min-w-0 rounded-sm text-slate-700 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-slate-300 dark:hover:text-accent"
                    >
                      {topicLabel(topic, locale)}
                    </Link>
                  </li>
                ))}
              </ol>
            )}

            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              <Link href={mode === "learn" ? overview : index} data-course-action={language} className={primaryLink}>
                {mode === "learn" ? t.homeChaptersLink : t.homePracticeLink}
              </Link>
              {mode === "learn" && practice.includes(language) && (
                <Link href={index} className={secondaryLink}>
                  {t.homePracticeLink}
                </Link>
              )}
              {mode === "practice" && (
                <Link href={overview} className={secondaryLink}>
                  {t.homeChaptersLink}
                </Link>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
