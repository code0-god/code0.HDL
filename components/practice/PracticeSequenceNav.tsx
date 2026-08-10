import Link from "next/link";
import { formatCurriculumNumber } from "@/lib/curriculum";

type PracticeSequenceItem = Readonly<{
  href: string;
  order: number;
  title: string;
  group: string;
}>;

type PracticeSequenceLabels = Readonly<{
  navigation: string;
  previous: string;
  next: string;
}>;

export function PracticeSequenceNav({
  labels,
  previous,
  next,
}: Readonly<{
  labels: PracticeSequenceLabels;
  previous: PracticeSequenceItem | undefined;
  next: PracticeSequenceItem | undefined;
}>) {
  return (
    <nav aria-label={labels.navigation} className="mt-10 grid gap-4 border-t border-slate-200 pt-6 dark:border-slate-800 sm:grid-cols-2">
      {previous && (
        <Link href={previous.href} className="min-w-0 rounded-md px-3 py-3 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-900/40">
          <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400">{labels.previous}</span>
          <span className="mt-1 block text-pretty font-semibold text-slate-900 dark:text-slate-100">
            <span aria-hidden className="mr-2 font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {formatCurriculumNumber(previous.order)}
            </span>
            {previous.title}
          </span>
          <span className="mt-1 block text-sm text-slate-600 dark:text-slate-400">{previous.group}</span>
        </Link>
      )}
      {next && (
        <Link href={next.href} className={`min-w-0 rounded-md px-3 py-3 text-right transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:bg-slate-900/40 ${previous ? "" : "sm:col-start-2"}`}>
          <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400">{labels.next}</span>
          <span className="mt-1 block text-pretty font-semibold text-slate-900 dark:text-slate-100">
            {next.title}
            <span aria-hidden className="ml-2 font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {formatCurriculumNumber(next.order)}
            </span>
          </span>
          <span className="mt-1 block text-sm text-slate-600 dark:text-slate-400">{next.group}</span>
        </Link>
      )}
    </nav>
  );
}
