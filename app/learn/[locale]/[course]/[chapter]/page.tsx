import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StaticRedirect from "@/components/StaticRedirect";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import SiteFooter from "@/components/chrome/SiteFooter";
import { RelatedPracticeProblems } from "@/components/docs/RelatedPracticeProblems";
import ChapterProgress from "@/components/learn/ChapterProgress";
import { ChapterMdx, calloutPlacement, type ChapterProblem, type LoadedExample } from "@/components/learn/ChapterMdx";
import ChapterToc from "@/components/learn/ChapterToc";
import { LEARN_COPY } from "@/components/learn/copy";
import { practiceCopy } from "@/components/practice/copy";
import { formatCurriculumNumber } from "@/lib/curriculum";
import { readExamples } from "@/lib/docs";
import { LANGUAGE_LABEL, LOCALES, asLocale } from "@/lib/i18n";
import {
  asCourse,
  chapterIdsByCourse,
  chapterTeaching,
  chaptersFor,
  conceptLabel,
  checkIds,
  courseLanguage,
  courseMeta,
  courses,
  legacyLessonTarget,
  legacyLessonsByCourse,
  readChapter,
  sectionsOf,
} from "@/lib/learn";
import remarkSectionIds from "@/lib/learn/remark-section-ids";
import { escapeSectionIds } from "@/lib/learn/section-ids";
import { listPracticeProblems, practiceStorageId } from "@/lib/practice";
import { localeAlternates } from "@/lib/seo";

/**
 * One chapter of the textbook, with the course's table of contents beside it:
 * what the chapter teaches and assumes, the prose with its runnable examples,
 * browser experiments and checks, the Practice problems it leads to, the
 * sections to read next to it, where the material came from, and the way on.
 * Every `##` heading carries a stable id, so a section can be linked, found by
 * search, and listed in the table of contents.
 */
interface ChapterPageProps {
  params: Promise<{ locale: string; course: string; chapter: string }>;
}

export function generateStaticParams() {
  const legacy = legacyLessonsByCourse();
  return LOCALES.flatMap((locale) =>
    courses().flatMap((course) => [
      ...chaptersFor(course).map(({ id }) => id),
      ...Object.keys(legacy[course]),
    ].map((chapter) => ({ locale, course, chapter })))
  );
}

export async function generateMetadata({ params }: ChapterPageProps): Promise<Metadata> {
  const { locale, course, chapter } = await params;
  const known = asLocale(locale);
  const knownCourse = asCourse(course);
  if (!known || !knownCourse || !chaptersFor(knownCourse).some((candidate) => candidate.id === chapter)) return {};
  const full = readChapter(knownCourse, chapter, known);
  return {
    title: full.title,
    description: full.summary,
    alternates: localeAlternates((l) => `/learn/${l}/${knownCourse}/${chapter}`, known),
    openGraph: { title: full.title, description: full.summary, locale: known, type: "article" },
  };
}

/**
 * The fixed headings an old lesson page carried, by the id this page gives the
 * same block. The redirect from a lesson address keeps the fragment, and the
 * server never sees it, so the browser maps it once the targets exist.
 */
const LEGACY_LESSON_HASHES: Record<string, string> = {
  "lesson-checkpoint": "chapter-checkpoint",
  "lesson-reference": "chapter-related",
  "lesson-remediation": "chapter-remediation",
  "lesson-provenance": "chapter-provenance",
};
const legacyHashScript = `(function(){try{var m=${JSON.stringify(LEGACY_LESSON_HASHES)};var h=location.hash.slice(1);if(h&&Object.prototype.hasOwnProperty.call(m,h)&&!document.getElementById(h)){location.replace("#"+m[h])}}catch(e){}})()`;

const quietLink =
  "rounded-sm text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default async function ChapterPage({ params }: ChapterPageProps) {
  const { locale, course, chapter: chapterId } = await params;
  const known = asLocale(locale);
  const knownCourse = asCourse(course);
  if (!known || !knownCourse || !courses().includes(knownCourse)) notFound();
  const chapters = chaptersFor(knownCourse);
  if (!chapters.some((candidate) => candidate.id === chapterId)) {
    // An old lesson address: the chapter that absorbed the lesson.
    const target = legacyLessonTarget(knownCourse, chapterId);
    if (target) return <StaticRedirect to={`/learn/${known}/${knownCourse}/${target}`} />;
    notFound();
  }

  const chapter = readChapter(knownCourse, chapterId, known);
  const copy = LEARN_COPY[known];
  const meta = courseMeta(knownCourse);
  const language = courseLanguage(knownCourse);
  const keepAll = known === "ko" ? "text-pretty [word-break:keep-all]" : "";
  const chapterKey = `${knownCourse}/${chapter.id}`;
  const hrefFor = (id: string) => `/learn/${known}/${knownCourse}/${id}`;
  const number = formatCurriculumNumber(chapter.position + 1);
  const gradeProblem = chapter.meta.checkpoint.kind === "grade" ? chapter.meta.checkpoint.problem : undefined;
  const problems: ChapterProblem[] = language
    ? listPracticeProblems(known, language)
        .filter((problem) => chapter.meta.problems.includes(problem.id))
        .map((problem) => ({
          id: problem.id,
          anchorId: `practice-${problem.id.replace("/", "-")}`,
          title: problem.metadata.title,
          description: problem.metadata.description,
          order: problem.metadata.order,
          relatedExample: problem.metadata.relatedExample,
        }))
    : [];
  const fundamentals = chaptersFor("fundamentals");
  // The chapter's one copy of each example, with comments in this locale.
  const loaded: LoadedExample[] = chapter.examples.map((ref) => {
    const example = readExamples(ref.language, ref.set, chapter.locale).find((candidate) => candidate.id === ref.id);
    if (!example) throw new Error(`${chapterKey}: example ${ref.key} disappeared`);
    return { ref, example };
  });
  // Problems whose example this chapter shows get their callout under that example; the rest close the chapter.
  const shownExamples = new Set(calloutPlacement(chapter.source, chapter.examples).keys());
  const trailing = problems.filter((problem) => !shownExamples.has(problem.relatedExample));
  const practice = language ? practiceCopy(known, language) : null;
  const requirements = chapter.meta.requires.map((concept) => ({ concept, taughtBy: chapterTeaching(concept, knownCourse) }));
  const related = chapter.meta.related.flatMap((link) => {
    const [target, section] = link.split("#");
    const [targetCourse, targetChapter] = target.split("/");
    const knownTarget = asCourse(targetCourse);
    const summary = knownTarget ? chaptersFor(knownTarget).find((candidate) => candidate.id === targetChapter) : undefined;
    if (!knownTarget || !summary) return [];
    const title = section ? sectionsOf(readChapter(knownTarget, targetChapter, known).source).find((candidate) => candidate.id === section)?.title : undefined;
    return [{ link, href: `/learn/${known}/${target}${section ? `#${section}` : ""}`, chapterTitle: summary.meta.title[known], sectionTitle: title ?? null, course: knownTarget }];
  });
  const toc = {
    parts: meta.parts.map((part) => ({
      id: part.id,
      title: part.title[known],
      chapters: part.chapters.map((id) => {
        const summary = chapters.find((candidate) => candidate.id === id)!;
        return { id, title: summary.meta.title[known], number: summary.position + 1 };
      }),
    })),
    current: { id: chapter.id, title: chapter.title, number: chapter.position + 1 },
    previous: chapter.previous ? { id: chapter.previous.id, title: chapter.previous.meta.title[known], number: chapter.previous.position + 1 } : null,
    next: chapter.next ? { id: chapter.next.id, title: chapter.next.meta.title[known], number: chapter.next.position + 1 } : null,
  };
  const courseLabel = language ? LANGUAGE_LABEL[language] : copy.fundamentalsLabel;

  return (
    <>
      <div className={`mx-auto flex max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:py-14 ${keepAll}`}>
        <ChapterToc variant="rail" locale={known} course={knownCourse} courseTitle={`${courseLabel} · ${meta.title[known]}`} sections={chapter.sections} {...toc} />

        <div className="min-w-0 flex-1">
          <ChapterToc variant="compact" locale={known} course={knownCourse} courseTitle={meta.title[known]} sections={chapter.sections} {...toc} />

          <nav aria-label={copy.courseLabel} className="mb-6 flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Link href={`/learn/${known}`} className={quietLink}>{copy.learnTitle}</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/learn/${known}/${knownCourse}`} className={quietLink}>{courseLabel} · {meta.title[known]}</Link>
            <span aria-hidden="true">/</span>
            <span>{copy.chapterNumber(chapter.position + 1)}</span>
          </nav>

          <header data-chapter-header className="max-w-3xl">
            <h1 className="flex items-baseline gap-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              <span aria-hidden className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">{number}</span>
              {/* A long identifier may break; Korean words may not, so the title inherits keep-all from the page. */}
              <span className="min-w-0 break-words text-pretty">{chapter.title}</span>
            </h1>
            <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{chapter.summary}</p>
            {chapter.objectives.length > 0 && (
              <section aria-labelledby="chapter-objectives" className="mt-6">
                <h2 id="chapter-objectives" className="text-sm font-semibold text-slate-900 dark:text-slate-100">{copy.objectives}</h2>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {chapter.objectives.map((objective) => (
                    <li key={objective}>{objective}</li>
                  ))}
                </ul>
              </section>
            )}
            <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-semibold text-slate-900 dark:text-slate-100">{copy.teaches}</dt>
                <dd>
                  <ul className="mt-1.5 flex flex-wrap gap-1.5">
                    {chapter.meta.provides.map((concept) => (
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
                              <Link href={`/learn/${known}/${taughtBy.course}/${taughtBy.id}`} className={quietLink}>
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

          {chapter.fellBack && (
            <p className="mt-8 max-w-3xl rounded-lg border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200/90">
              {copy.fellBack}
            </p>
          )}

          {/* The prose keeps a reading measure; code, tables and waveforms take the whole column. See .chapter-prose in globals.css. */}
          <article className="chapter-prose prose prose-slate mt-10 max-w-none dark:prose-invert">
            {/* Chapters are repository files, not reader input, so expression
                attributes such as options={["A", "B"]} stay: the default blockJS
                strips every JSX expression and would silently turn a choice into
                a typed answer. Dangerous calls stay blocked. */}
            <MDXRemote
              source={escapeSectionIds(chapter.source)}
              options={{ parseFrontmatter: true, blockJS: false, blockDangerousJS: true, mdxOptions: { remarkPlugins: [remarkGfm, remarkSectionIds] } }}
              components={ChapterMdx({ chapter, locale: known, loaded, problems, practice })}
            />
          </article>

          <section data-chapter-checkpoint aria-labelledby="chapter-checkpoint" className="mt-12 max-w-3xl rounded-lg border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/40">
            <h2 id="chapter-checkpoint" className="text-sm font-semibold text-slate-900 dark:text-slate-100">{copy.checkpoint}</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{copy.checkpointKind[chapter.meta.checkpoint.kind]}</p>
            {gradeProblem && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{copy.checkpointGradeHint}</p>}
            <div className="mt-3">
              <ChapterProgress
                chapterKey={chapterKey}
                checkIds={checkIds(chapter.source)}
                gradeStorageId={language && gradeProblem ? practiceStorageId(language, gradeProblem) : undefined}
                locale={known}
                recordVisit={{ course: knownCourse, chapterId: chapter.id }}
                migration={{ legacy: legacyLessonsByCourse(), chapters: chapterIdsByCourse() }}
              />
            </div>
          </section>

          {language && practice && trailing.length > 0 && (
            <RelatedPracticeProblems
              locale={known}
              language={language}
              heading={copy.problemsHeading}
              intro={practice.relatedIntro}
              actionLabel={copy.openProblem}
              problems={trailing}
            />
          )}

          {(related.length > 0 || chapter.meta.remediation.length > 0) && (
            <div className="mt-12 grid max-w-3xl gap-8 text-sm sm:grid-cols-2">
              {related.length > 0 && (
                <section aria-labelledby="chapter-related">
                  <h2 id="chapter-related" className="font-semibold text-slate-900 dark:text-slate-100">{copy.related}</h2>
                  <ul className="mt-2 space-y-1">
                    {related.map((entry) => (
                      <li key={entry.link}>
                        <Link href={entry.href} className={quietLink}>
                          {entry.course !== knownCourse && `${entry.course === "fundamentals" ? copy.fundamentalsLabel : LANGUAGE_LABEL[entry.course]} · `}
                          {entry.chapterTitle}{entry.sectionTitle ? ` — ${entry.sectionTitle}` : ""}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {chapter.meta.remediation.length > 0 && (
                <section aria-labelledby="chapter-remediation">
                  <h2 id="chapter-remediation" className="font-semibold text-slate-900 dark:text-slate-100">{copy.remediation}</h2>
                  <ul className="mt-2 space-y-1">
                    {chapter.meta.remediation.map((id) => {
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

          {chapter.meta.provenance.length > 0 && (
            <section aria-labelledby="chapter-provenance" className="mt-10 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
              <h2 id="chapter-provenance" className="font-semibold text-slate-900 dark:text-slate-100">{copy.provenanceHeading}</h2>
              <ul className="mt-2 space-y-1">
                {chapter.meta.provenance.map((source) => (
                  <li key={`${source.title}${source.section ?? ""}`}>
                    {source.url ? <a href={source.url} rel="noreferrer" className={quietLink}>{source.title}</a> : source.title}
                    {/* Sections are written as the source numbers them ("§5 Modules…" or a page name), so nothing is prefixed. */}{source.section ? ` · ${source.section}` : ""}{source.license ? ` · ${source.license}` : ""}{source.note ? ` — ${source.note}` : ""}
                  </li>
                ))}
              </ul>
              <p className="mt-2">
                <Link href={`/${known}/licenses`} className={quietLink}>{copy.licensesNote}</Link>
              </p>
            </section>
          )}

          <nav aria-label={copy.chapterNavigation} data-chapter-sequence className="mt-12 grid gap-2 border-t border-slate-200 pt-6 sm:grid-cols-2 dark:border-slate-800">
            {chapter.previous ? (
              <Link href={hrefFor(chapter.previous.id)} rel="prev" className="block min-w-0 rounded-md px-3 py-3 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-900/40">
                <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400">← {copy.previousChapter}</span>
                <span className="mt-1 block font-semibold text-slate-900 dark:text-slate-100">{chapter.previous.meta.title[known]}</span>
              </Link>
            ) : <span />}
            {chapter.next && (
              <Link href={hrefFor(chapter.next.id)} rel="next" data-chapter-next className="block min-w-0 rounded-md px-3 py-3 text-right transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-900/40">
                <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400">{copy.nextChapter} →</span>
                <span className="mt-1 block font-semibold text-slate-900 dark:text-slate-100">{chapter.next.meta.title[known]}</span>
              </Link>
            )}
          </nav>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: legacyHashScript }} />
      <SiteFooter locale={known} />
    </>
  );
}
