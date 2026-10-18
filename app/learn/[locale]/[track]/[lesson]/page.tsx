import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import SiteFooter from "@/components/chrome/SiteFooter";
import { RelatedPracticeProblems } from "@/components/docs/RelatedPracticeProblems";
import LessonProgress from "@/components/learn/LessonProgress";
import { LessonMdx, type LoadedExample } from "@/components/learn/LessonMdx";
import { LEARN_COPY } from "@/components/learn/copy";
import { practiceCopy } from "@/components/practice/copy";
import { formatCurriculumNumber } from "@/lib/curriculum";
import { readExamples } from "@/lib/docs";
import { LANGUAGE_LABEL, LOCALES, asLocale, topicLabel } from "@/lib/i18n";
import { asTrack, conceptLabel, countChecks, learnTracks, lessonTeaching, lessonsFor, readLesson, trackLanguage } from "@/lib/learn";
import { listPracticeProblems, practiceStorageId } from "@/lib/practice";
import { localeAlternates } from "@/lib/seo";

/**
 * One lesson: what it teaches and assumes, the prose with its runnable
 * examples and browser experiments, then the checkpoint, the Practice problems
 * it leads to, the chapters that hold the full rules, and the way on.
 */
interface LessonPageProps {
  params: Promise<{ locale: string; track: string; lesson: string }>;
}

export function generateStaticParams() {
  return LOCALES.flatMap((locale) =>
    learnTracks().flatMap((track) => lessonsFor(track).map((lesson) => ({ locale, track, lesson: lesson.id })))
  );
}

export async function generateMetadata({ params }: LessonPageProps): Promise<Metadata> {
  const { locale, track, lesson } = await params;
  const known = asLocale(locale);
  const knownTrack = asTrack(track);
  if (!known || !knownTrack || !lessonsFor(knownTrack).some((candidate) => candidate.id === lesson)) return {};
  const full = readLesson(knownTrack, lesson, known);
  return {
    title: full.title,
    description: full.summary,
    alternates: localeAlternates((l) => `/learn/${l}/${knownTrack}/${lesson}`, known),
    openGraph: { title: full.title, description: full.summary, locale: known, type: "article" },
  };
}

const quietLink =
  "rounded-sm text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default async function LessonPage({ params }: LessonPageProps) {
  const { locale, track, lesson: lessonId } = await params;
  const known = asLocale(locale);
  const knownTrack = asTrack(track);
  if (!known || !knownTrack || !lessonsFor(knownTrack).some((candidate) => candidate.id === lessonId)) notFound();

  const lesson = readLesson(knownTrack, lessonId, known);
  const copy = LEARN_COPY[known];
  const language = trackLanguage(knownTrack);
  const keepAll = known === "ko" ? "text-pretty [word-break:keep-all]" : "";
  const lessonKey = `${knownTrack}/${lesson.id}`;
  const hrefFor = (id: string) => `/learn/${known}/${knownTrack}/${id}`;
  const number = formatCurriculumNumber(lesson.position + 1);
  const gradeProblem = lesson.meta.checkpoint.kind === "grade" ? lesson.meta.checkpoint.problem : undefined;
  const problems = language
    ? listPracticeProblems(known, language)
        .filter((problem) => lesson.meta.problems.includes(problem.id))
        .map((problem) => ({
          id: problem.id,
          anchorId: `lesson-practice-${problem.id.replace("/", "-")}`,
          title: problem.metadata.title,
          description: problem.metadata.description,
          order: problem.metadata.order,
        }))
    : [];
  const fundamentals = lessonsFor("fundamentals");
  // The chapter's one copy of each example, with comments in this locale.
  const loaded: LoadedExample[] = lesson.examples.map((ref) => {
    const example = readExamples(ref.language, ref.topic, lesson.locale).find((candidate) => candidate.id === ref.id);
    if (!example) throw new Error(`${lessonKey}: example ${ref.docs}#${ref.id} disappeared`);
    return { ref, example };
  });
  const requirements = lesson.meta.requires.map((concept) => ({ concept, taughtBy: lessonTeaching(concept, knownTrack) }));

  return (
    <>
      <div className={`mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14 ${keepAll}`}>
        <nav aria-label={copy.pathLabel} className="mb-6 flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href={`/learn/${known}/${knownTrack}`} className={quietLink}>
            {copy.pathLabel} · {language ? LANGUAGE_LABEL[language] : copy.fundamentalsLabel}
          </Link>
          <span aria-hidden="true">/</span>
          <span>{copy.lessonLabel} {number}</span>
        </nav>

        <header data-lesson-header>
          <h1 className="flex items-baseline gap-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            <span aria-hidden className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">{number}</span>
            <span className="min-w-0 [overflow-wrap:anywhere]">{lesson.title}</span>
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{lesson.summary}</p>
          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-slate-900 dark:text-slate-100">{copy.teaches}</dt>
              <dd>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {lesson.meta.provides.map((concept) => (
                    <li key={concept} className="rounded-md border border-slate-200 px-2 py-0.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">{conceptLabel(concept, known)}</li>
                  ))}
                </ul>
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900 dark:text-slate-100">{copy.needsFirst}</dt>
              <dd className="mt-1.5 text-slate-600 dark:text-slate-400">
                {requirements.length === 0 ? (
                  copy.needsNothing
                ) : (
                  <ul className="space-y-1">
                    {requirements.map(({ concept, taughtBy }) => (
                      <li key={concept}>
                        {conceptLabel(concept, known)}
                        {taughtBy && (
                          <>
                            {" "}
                            <span className="text-slate-400 dark:text-slate-500">·</span>{" "}
                            <Link href={`/learn/${known}/${taughtBy.track}/${taughtBy.id}`} className={quietLink}>
                              {copy.taughtIn} {taughtBy.meta.title[known]}
                            </Link>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </dd>
            </div>
          </dl>
        </header>

        {lesson.fellBack && (
          <p className="mt-8 rounded-lg border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200/90">
            {copy.fellBack}
          </p>
        )}

        <article className="prose prose-slate mt-10 max-w-none dark:prose-invert">
          {/* Lessons are repository files, not reader input, so expression
              attributes such as options={["A", "B"]} stay: the default blockJS
              strips every JSX expression and would silently turn a choice into
              a typed answer. Dangerous calls stay blocked. */}
          <MDXRemote
            source={lesson.source}
            options={{ parseFrontmatter: true, blockJS: false, blockDangerousJS: true, mdxOptions: { remarkPlugins: [remarkGfm] } }}
            components={LessonMdx(lesson, known, loaded)}
          />
        </article>

        <section data-lesson-checkpoint aria-labelledby="lesson-checkpoint" className="mt-12 rounded-lg border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/40">
          <h2 id="lesson-checkpoint" className="text-sm font-semibold text-slate-900 dark:text-slate-100">{copy.checkpoint}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{copy.checkpointKind[lesson.meta.checkpoint.kind]}</p>
          {gradeProblem && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{copy.checkpointGradeHint}</p>}
          <div className="mt-3">
            <LessonProgress
              lessonKey={lessonKey}
              totalChecks={countChecks(lesson.source)}
              gradeStorageId={language && gradeProblem ? practiceStorageId(language, gradeProblem) : undefined}
              locale={known}
              recordVisit={{ track: knownTrack, lessonId: lesson.id }}
            />
          </div>
        </section>

        {language && problems.length > 0 && (
          <RelatedPracticeProblems
            locale={known}
            language={language}
            heading={copy.problemsHeading}
            intro={practiceCopy(known, language).relatedIntro}
            actionLabel={copy.openProblem}
            problems={problems}
          />
        )}

        {(lesson.meta.reference.length > 0 || lesson.meta.remediation.length > 0) && (
          <div className="mt-12 grid gap-8 text-sm sm:grid-cols-2">
            {lesson.meta.reference.length > 0 && (
              <section aria-labelledby="lesson-reference">
                <h2 id="lesson-reference" className="font-semibold text-slate-900 dark:text-slate-100">{copy.readMore}</h2>
                <ul className="mt-2 space-y-1">
                  {lesson.meta.reference.map(({ docs, example }) => {
                    const [hdl, topic] = docs.split("/");
                    return (
                      <li key={`${docs}#${example ?? ""}`}>
                        <Link href={`/docs/${known}/${docs}${example ? `#example-${example}` : ""}`} className={quietLink}>
                          {LANGUAGE_LABEL[hdl as keyof typeof LANGUAGE_LABEL] ?? hdl} — {topicLabel(topic, known)}{example ? ` · ${example}` : ""}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            {lesson.meta.remediation.length > 0 && (
              <section aria-labelledby="lesson-remediation">
                <h2 id="lesson-remediation" className="font-semibold text-slate-900 dark:text-slate-100">{copy.remediation}</h2>
                <ul className="mt-2 space-y-1">
                  {lesson.meta.remediation.map((id) => {
                    const target = fundamentals.find((candidate) => candidate.id === id);
                    return target ? (
                      <li key={id}>
                        <Link href={`/learn/${known}/fundamentals/${id}`} className={quietLink}>{copy.fundamentalsLabel} · {target.meta.title[known]}</Link>
                      </li>
                    ) : null;
                  })}
                </ul>
              </section>
            )}
          </div>
        )}

        {lesson.meta.provenance.length > 0 && (
          <section aria-labelledby="lesson-provenance" className="mt-10 text-sm text-slate-500 dark:text-slate-400">
            <h2 id="lesson-provenance" className="font-semibold text-slate-900 dark:text-slate-100">{copy.provenanceHeading}</h2>
            <ul className="mt-2 space-y-1">
              {lesson.meta.provenance.map((source) => (
                <li key={`${source.title}${source.section ?? ""}`}>
                  {source.url ? <a href={source.url} rel="noreferrer" className={quietLink}>{source.title}</a> : source.title}
                  {source.section ? ` §${source.section}` : ""}{source.license ? ` · ${source.license}` : ""}{source.note ? ` — ${source.note}` : ""}
                </li>
              ))}
            </ul>
          </section>
        )}

        <nav aria-label={copy.lessonNavigation} className="mt-12 grid gap-2 border-t border-slate-200 pt-6 sm:grid-cols-2 dark:border-slate-800">
          {lesson.previous ? (
            <Link href={hrefFor(lesson.previous.id)} rel="prev" className="block min-w-0 rounded-md px-3 py-3 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-900/40">
              <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400">← {copy.previousLesson}</span>
              <span className="mt-1 block font-semibold text-slate-900 dark:text-slate-100">{lesson.previous.meta.title[known]}</span>
            </Link>
          ) : <span />}
          {lesson.next && (
            <Link href={hrefFor(lesson.next.id)} rel="next" data-lesson-next className="block min-w-0 rounded-md px-3 py-3 text-right transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-900/40">
              <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400">{copy.nextLesson} →</span>
              <span className="mt-1 block font-semibold text-slate-900 dark:text-slate-100">{lesson.next.meta.title[known]}</span>
            </Link>
          )}
        </nav>
      </div>
      <SiteFooter locale={known} />
    </>
  );
}
