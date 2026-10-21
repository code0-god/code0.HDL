import Link from "next/link";
import CodeBlock from "@/components/docs/CodeBlock";
import Example from "@/components/docs/Example";
import { RelatedPracticeProblems } from "@/components/docs/RelatedPracticeProblems";
import type { LabLoad } from "@/components/lab/LabPanel";
import type { DocExample } from "@/lib/docs";
import type { Locale } from "@/lib/i18n";
import { isCircuitName, isSequentialName } from "@/lib/learn/circuits";
import { exampleAnchor, resolveExampleRef, type Chapter, type ExampleRef } from "@/lib/learn";
import BitLab from "./BitLab";
import ConceptCheck from "./ConceptCheck";
import { LEARN_COPY } from "./copy";
import LogicLab from "./LogicLab";
import PredictTable from "./PredictTable";
import StepLab from "./StepLab";

/**
 * The components a chapter's MDX may use. Runnable code is never written in a
 * chapter: `<Example>` names an example from chapter.yaml, so the lab runs the
 * one copy CI runs. Everything interactive is a browser model and is labelled
 * as such by the component itself.
 */
export type LoadedExample = Readonly<{ ref: ExampleRef; example: DocExample }>;

export type ChapterProblem = Readonly<{
  id: string;
  anchorId: string;
  title: string;
  description: string;
  order: number;
  /** The `hdl/set#id` key of the example the problem applies. */
  relatedExample: string;
}>;

/**
 * Where each example's Practice callout goes: the last `<Example>` tag the
 * prose gives that example, keyed `hdl/set#id` → that tag's file. A chapter
 * that shows only part of an example (one file of several) still gets the
 * callout, after the part it shows. Examples the prose never shows are absent,
 * and the page lists their problems at the end of the chapter instead.
 */
export function calloutPlacement(source: string, examples: readonly ExampleRef[]): Map<string, string> {
  const placement = new Map<string, string>();
  for (const [, attributes] of source.matchAll(/<Example\b([^>]*)\/>/g)) {
    const id = /\bid="([^"]+)"/.exec(attributes)?.[1];
    const set = /\bset="([^"]+)"/.exec(attributes)?.[1];
    const file = /\bfile="([^"]+)"/.exec(attributes)?.[1];
    const ref = resolveExampleRef(examples, id, set);
    if (ref && file) placement.set(ref.key, file);
  }
  return placement;
}

export function ChapterMdx({
  chapter,
  locale,
  loaded,
  problems,
  practice,
}: {
  chapter: Chapter;
  locale: Locale;
  loaded: readonly LoadedExample[];
  problems: readonly ChapterProblem[];
  /** Practice copy for the chapter's HDL; null in the fundamentals, which name no problems. */
  practice: { relatedHeading: string; relatedIntro: string; openProblem: string } | null;
}) {
  const chapterKey = `${chapter.course}/${chapter.id}`;
  const runLabel = LEARN_COPY[locale].run;
  const placement = calloutPlacement(chapter.source, chapter.examples);

  return {
    pre: CodeBlock,
    /** A wide table scrolls inside its own box instead of pushing the page sideways on a phone. */
    table: (props: React.TableHTMLAttributes<HTMLTableElement>) => (
      <div data-wide className="my-6 overflow-x-auto">
        <table {...props} className="my-0" />
      </div>
    ),
    /**
     * `id` is the example id (unique within the chapter); `note` is one line
     * the lab panel shows beside the chapter title, so the observation point
     * stays visible while the prose is behind the dialog. After the last tag
     * the prose gives an example, the Practice problems that apply it follow.
     */
    Example: ({ id, set, file, note }: { id?: string; set?: string; file: string; note?: string }) => {
      const ref = resolveExampleRef(chapter.examples, id, set);
      const entry = loaded.find((candidate) => candidate.ref.key === ref?.key);
      if (!entry) throw new Error(`${chapterKey}: Example id=${id} set=${set} does not identify one loaded example`);
      const example = entry.example;
      const language = entry.ref.language;
      const anchorId = exampleAnchor(chapter.examples, entry.ref.key);
      const load: LabLoad = {
        id: entry.ref.key,
        label: note ? `${chapter.title} — ${note}` : chapter.title,
        runtime: language,
        command: example.command,
        files: example.files,
      };
      const applied = problems.filter((problem) => problem.relatedExample === entry.ref.key);
      return (
        <>
          <Example file={file} example={example} load={load} label={runLabel} locale={locale} anchorId={anchorId} />
          {practice && applied.length > 0 && file === placement.get(entry.ref.key) && (
            <RelatedPracticeProblems
              locale={locale}
              language={language}
              heading={practice.relatedHeading}
              intro={practice.relatedIntro}
              actionLabel={practice.openProblem}
              problems={applied}
            />
          )}
        </>
      );
    },
    Check: (props: { id: string; question: string; options?: readonly string[]; answer: string | readonly string[]; explanation: string; placeholder?: string }) => (
      <ConceptCheck {...props} lessonKey={chapterKey} locale={locale} />
    ),
    LogicLab: ({ circuit, showTable }: { circuit: string; showTable?: boolean }) => {
      if (!isCircuitName(circuit)) throw new Error(`${chapterKey}: unknown circuit ${circuit}`);
      return <LogicLab circuit={circuit} showTable={showTable} locale={locale} />;
    },
    BitLab: (props: { width?: number; initial?: number; signed?: boolean }) => <BitLab {...props} locale={locale} />,
    StepLab: ({ model, maxCycles }: { model: string; maxCycles?: number }) => {
      if (!isSequentialName(model)) throw new Error(`${chapterKey}: unknown model ${model}`);
      return <StepLab model={model} maxCycles={maxCycles} locale={locale} />;
    },
    PredictTable: ({ id, model, cycles, columns }: { id: string; model: string; cycles: string; columns?: readonly string[] }) => {
      if (!isSequentialName(model)) throw new Error(`${chapterKey}: unknown model ${model}`);
      return <PredictTable id={id} model={model} cycles={cycles} columns={columns} lessonKey={chapterKey} locale={locale} />;
    },
    /**
     * A link into another chapter: `docs` is `course/chapter`, `section` a
     * section id, `example` an example id (its figure anchor).
     */
    Ref: ({ docs, section, example, children }: { docs: string; section?: string; example?: string; children: React.ReactNode }) => (
      <Link
        href={`/learn/${locale}/${docs}${section ? `#${section}` : example ? `#example-${example}` : ""}`}
        className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
      >
        {children}
      </Link>
    ),
  };
}
