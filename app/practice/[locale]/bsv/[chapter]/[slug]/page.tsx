import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import SiteFooter from "@/components/chrome/SiteFooter";
import { PRACTICE_COPY } from "@/components/practice/copy";
import { ProblemRail } from "@/components/practice/ProblemRail";
import { PracticeSequenceNav } from "@/components/practice/PracticeSequenceNav";
import { PracticeWorkspace } from "@/components/practice/PracticeWorkspace";
import { asLocale, LOCALES } from "@/lib/i18n";
import { listPracticeProblems, loadPracticeProblem } from "@/lib/practice";
import { localeAlternates } from "@/lib/seo";

type PracticeDetailProps = Readonly<{
  params: Promise<{ locale: string; chapter: string; slug: string }>;
}>;

export function generateStaticParams() {
  const problems = listPracticeProblems("en");
  return LOCALES.flatMap((locale) => problems.flatMap((problem) => {
    const [chapter = "", slug = "", extra] = problem.id.split("/");
    return chapter && slug && !extra ? [{ locale, chapter, slug }] : [];
  }));
}

export async function generateMetadata({ params }: PracticeDetailProps): Promise<Metadata> {
  const { locale, chapter, slug } = await params;
  const known = asLocale(locale);
  if (!known) return {};
  const id = `${chapter}/${slug}`;
  if (!listPracticeProblems(known).some((problem) => problem.id === id)) return {};
  const problem = loadPracticeProblem(id, known);
  return {
    title: problem.metadata.title,
    description: problem.metadata.description,
    alternates: localeAlternates((next) => `/practice/${next}/bsv/${id}`, known),
    openGraph: {
      title: problem.metadata.title,
      description: problem.metadata.description,
      locale: known,
      type: "article",
    },
  };
}

export default async function PracticeDetailPage({ params }: PracticeDetailProps) {
  const { locale, chapter, slug } = await params;
  const known = asLocale(locale);
  if (!known) notFound();
  const id = `${chapter}/${slug}`;
  const problems = listPracticeProblems(known);
  if (!problems.some((problem) => problem.id === id)) notFound();
  const problem = loadPracticeProblem(id, known);
  const copy = PRACTICE_COPY[known];
  const currentIndex = problems.findIndex((item) => item.id === id);
  const previous = problems[currentIndex - 1];
  const next = problems[currentIndex + 1];
  const groups = copy.groups.map((group) => ({
    id: group.id,
    label: group.label,
    problems: problems
      .filter((item) => item.id.startsWith(`${group.id}/`))
      .map((item) => ({ id: item.id, title: item.metadata.title })),
  }));
  const currentGroup = groups.find((group) => group.id === chapter);
  const previousGroup = previous ? groups.find((group) => previous.id.startsWith(`${group.id}/`)) : undefined;
  const nextGroup = next ? groups.find((group) => next.id.startsWith(`${group.id}/`)) : undefined;
  if (!currentGroup || (previous && !previousGroup) || (next && !nextGroup)) notFound();
  const sequenceLabels = {
    navigation: copy.railLabel,
    previous: copy.previousProblem,
    next: copy.nextProblem,
  };
  const previousSequence = previous && previousGroup ? {
    href: `/practice/${known}/bsv/${previous.id}`,
    title: previous.metadata.title,
    group: previousGroup.label,
  } : undefined;
  const nextSequence = next && nextGroup ? {
    href: `/practice/${known}/bsv/${next.id}`,
    title: next.metadata.title,
    group: nextGroup.label,
  } : undefined;

  return (
    <>
      <div className="mx-auto max-w-6xl overflow-x-clip px-4 py-10 sm:px-6 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8 lg:py-14">
        <aside className="mb-8 border-b border-slate-200 pb-8 dark:border-slate-800 lg:mb-0 lg:border-0 lg:pb-0">
          <div className="lg:sticky lg:top-10">
            <ProblemRail locale={known} label={copy.railLabel} groups={groups} currentId={id} solvedLabel={copy.solved} />
          </div>
        </aside>
        <div className="min-w-0">
          <nav aria-label={copy.practiceIndex} className="mb-5 flex min-w-0 flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Link href={`/practice/${known}/bsv`} className="rounded-sm text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
              {copy.practiceIndex}
            </Link>
            <span aria-hidden="true">/</span>
            <Link href={`/practice/${known}/bsv#${currentGroup.id}`} className="rounded-sm hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:text-slate-100">
              {currentGroup.label}
            </Link>
          </nav>
          <div className="min-w-0 xl:grid xl:grid-cols-[minmax(14rem,20rem)_minmax(0,1fr)] xl:items-start xl:gap-6">
            <article id="practice-problem-article" className={`prose prose-slate min-w-0 max-w-none prose-h1:text-2xl dark:prose-invert ${known === "ko" ? "text-pretty [word-break:keep-all]" : "break-words"}`}>
              <p className="not-prose mb-3 font-mono text-[11px] uppercase tracking-wider text-accent">
                {problem.metadata.kind === "implementation" ? copy.implementation : copy.verification}
              </p>
              <MDXRemote source={problem.source} options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }} />
            </article>
            <div className="mt-8 min-w-0 xl:mt-0">
              <Link href={`/docs/${known}/${problem.metadata.relatedDocsPath}#practice-${problem.id.replace("/", "-")}`} className="mb-4 inline-flex rounded-sm text-sm font-medium text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                {copy.reviewConcept}
              </Link>
              <PracticeWorkspace
                problemId={problem.id}
                starter={problem.starter.content}
                runCommand={problem.metadata.runCommand}
                supportsWaveform={problem.metadata.waveform}
                strings={copy.workspace}
              />
              <PracticeSequenceNav labels={sequenceLabels} previous={previousSequence} next={nextSequence} />
            </div>
          </div>
        </div>
      </div>
      <SiteFooter locale={known} />
    </>
  );
}
