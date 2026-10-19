import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import SiteFooter from "@/components/chrome/SiteFooter";
import { LEARN_COPY } from "@/components/learn/copy";
import { practiceCopy } from "@/components/practice/copy";
import PracticeChapterContext from "@/components/practice/PracticeChapterContext";
import { ProblemRail } from "@/components/practice/ProblemRail";
import { PracticeSequenceNav } from "@/components/practice/PracticeSequenceNav";
import { PracticeSplitPane } from "@/components/practice/PracticeSplitPane";
import { PracticeWorkspace } from "@/components/practice/PracticeWorkspace";
import { formatCurriculumNumber } from "@/lib/curriculum";
import { asLanguage, asLocale, LOCALES } from "@/lib/i18n";
import { problemHome } from "@/lib/learn";
import { listPracticeProblems, loadPracticeProblem, practiceLanguages } from "@/lib/practice";
import { groupPracticeProblemsByChapter, practiceReturnHref } from "@/lib/practice-textbook";
import { localeAlternates } from "@/lib/seo";

type PracticeDetailProps = Readonly<{
  params: Promise<{ locale: string; language: string; chapter: string; slug: string }>;
}>;

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => practiceLanguages().flatMap((language) =>
    listPracticeProblems("en", language).flatMap((problem) => {
      const [chapter = "", slug = "", extra] = problem.id.split("/");
      return chapter && slug && !extra ? [{ locale, language, chapter, slug }] : [];
    })
  ));
}

export async function generateMetadata({ params }: PracticeDetailProps): Promise<Metadata> {
  const { locale, language, chapter, slug } = await params;
  const known = asLocale(locale);
  const hdl = asLanguage(language);
  if (!known || !hdl) return {};
  const id = `${chapter}/${slug}`;
  if (!listPracticeProblems(known, hdl).some((problem) => problem.id === id)) return {};
  const problem = loadPracticeProblem(id, known, hdl);
  return {
    title: problem.metadata.title,
    description: problem.metadata.description,
    alternates: localeAlternates((next) => `/practice/${next}/${hdl}/${id}`, known),
    openGraph: {
      title: problem.metadata.title,
      description: problem.metadata.description,
      locale: known,
      type: "article",
    },
  };
}

export default async function PracticeDetailPage({ params }: PracticeDetailProps) {
  const { locale, language, chapter, slug } = await params;
  const known = asLocale(locale);
  const hdl = asLanguage(language);
  if (!known || !hdl) notFound();
  const id = `${chapter}/${slug}`;
  const problems = listPracticeProblems(known, hdl);
  if (!problems.some((problem) => problem.id === id)) notFound();
  const problem = loadPracticeProblem(id, known, hdl);
  const copy = practiceCopy(known, hdl);
  const currentIndex = problems.findIndex((item) => item.id === id);
  const previous = problems[currentIndex - 1];
  const next = problems[currentIndex + 1];
  // The rail divides problems by textbook chapter, so a group holds every
  // problem that chapter lists whatever directory it sits in.
  const groups = groupPracticeProblemsByChapter(known, hdl).map((group) => ({
    id: group.chapter.id,
    label: group.chapter.meta.title[known],
    problems: group.problems.map((item) => ({
      id: item.id,
      storageId: item.storageId,
      order: item.metadata.order,
      title: item.metadata.title,
    })),
  }));
  const groupOf = (problemId: string) =>
    groups.find((group) => group.problems.some((item) => item.id === problemId));
  const currentGroup = groupOf(id);
  const previousGroup = previous ? groupOf(previous.id) : undefined;
  const nextGroup = next ? groupOf(next.id) : undefined;
  if (!currentGroup || (previous && !previousGroup) || (next && !nextGroup)) notFound();
  const home = problemHome(hdl, id);
  const returnHref = practiceReturnHref(known, hdl, id);
  if (!home || !returnHref) notFound();
  const learn = LEARN_COPY[known];
  const sequenceLabels = {
    navigation: copy.railLabel,
    previous: copy.previousProblem,
    next: copy.nextProblem,
  };
  const previousSequence = previous && previousGroup ? {
    href: `/practice/${known}/${hdl}/${previous.id}`,
    order: previous.metadata.order,
    title: previous.metadata.title,
    group: previousGroup.label,
  } : undefined;
  const nextSequence = next && nextGroup ? {
    href: `/practice/${known}/${hdl}/${next.id}`,
    order: next.metadata.order,
    title: next.metadata.title,
    group: nextGroup.label,
  } : undefined;

  return (
    <>
      <div className="mx-auto flex w-full max-w-none flex-col overflow-x-clip px-4 py-10 sm:px-6 lg:py-14 min-[1440px]:grid min-[1440px]:grid-cols-[13rem_minmax(0,1fr)] min-[1440px]:gap-8">
        <aside className="order-last mb-8 border-b border-slate-200 pb-8 dark:border-slate-800 min-[1440px]:order-none min-[1440px]:mb-0 min-[1440px]:border-0 min-[1440px]:pb-0">
          <div className="min-[1440px]:sticky min-[1440px]:top-24">
            <ProblemRail locale={known} language={hdl} label={copy.railLabel} groups={groups} currentId={id} solvedLabel={copy.solved} />
          </div>
        </aside>
        <div className="min-w-0">
          <nav aria-label={copy.practiceIndex} className="mb-5 flex min-w-0 flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Link href={`/practice/${known}/${hdl}`} className="rounded-sm text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
              {copy.practiceIndex}
            </Link>
            <span aria-hidden="true">/</span>
            <Link href={`/practice/${known}/${hdl}#${currentGroup.id}`} className="rounded-sm hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:text-slate-100">
              {currentGroup.label}
            </Link>
          </nav>
          <PracticeSplitPane
            label={copy.workspace.splitResizeLabel}
            problem={(
              <>
                <article id="practice-problem-article" className={`prose prose-slate min-w-0 max-w-none prose-h1:text-3xl prose-h2:text-xl prose-h3:text-lg dark:prose-invert ${known === "ko" ? "text-pretty [word-break:keep-all]" : "break-words"}`}>
                  <p
                    data-curriculum-number={formatCurriculumNumber(problem.metadata.order)}
                    className="not-prose mb-3 flex items-center gap-3 font-mono text-[11px] uppercase tracking-wider text-accent"
                  >
                    <span>{formatCurriculumNumber(problem.metadata.order)}</span>
                    <span>{problem.metadata.kind === "implementation" ? copy.implementation : copy.verification}</span>
                  </p>
                  <MDXRemote source={problem.source} options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }} />
                </article>
                <PracticeSequenceNav labels={sequenceLabels} previous={previousSequence} next={nextSequence} />
              </>
            )}
            workspace={(
              <div className="min-w-0 xl:flex xl:h-full xl:flex-col">
                <PracticeChapterContext href={returnHref} chapterTitle={home.meta.title[known]} openedFrom={learn.openedFromChapter(home.meta.title[known])} back={learn.backToChapter} />
                <Link href={returnHref} data-practice-review className="mb-4 inline-flex rounded-sm text-sm font-medium text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                  {copy.reviewConcept}
                </Link>
                <PracticeWorkspace
                  problemId={problem.id}
                  storageId={problem.storageId}
                  language={hdl}
                  starter={problem.starter.content}
                  runCommand={problem.metadata.runCommand}
                  supportsWaveform={problem.metadata.waveform}
                  strings={copy.workspace}
                />
              </div>
            )}
          />
        </div>
      </div>
      <SiteFooter locale={known} fullWidth />
    </>
  );
}
