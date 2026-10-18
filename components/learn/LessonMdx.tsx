import Link from "next/link";
import CodeBlock from "@/components/docs/CodeBlock";
import Example from "@/components/docs/Example";
import type { LabLoad } from "@/components/lab/LabPanel";
import { pickExample, type DocExample } from "@/lib/docs";
import type { Locale } from "@/lib/i18n";
import { isCircuitName, isSequentialName } from "@/lib/learn/circuits";
import type { Lesson, LessonExampleRef } from "@/lib/learn";
import BitLab from "./BitLab";
import ConceptCheck from "./ConceptCheck";
import LogicLab from "./LogicLab";
import PredictTable from "./PredictTable";
import StepLab from "./StepLab";

/**
 * The components a lesson's MDX may use. Runnable code is never written in a
 * lesson: `<Example>` names a chapter example from lesson.yaml, so the lab
 * runs the one copy CI runs. Everything interactive is a browser model and is
 * labelled as such by the component itself.
 */
export type LoadedExample = Readonly<{ ref: LessonExampleRef; example: DocExample }>;

export function LessonMdx(lesson: Lesson, locale: Locale, loaded: readonly LoadedExample[]) {
  const lessonKey = `${lesson.track}/${lesson.id}`;
  const demoRun = locale === "ko" ? "실행" : "Run";

  return {
    pre: CodeBlock,
    /** A wide table scrolls inside its own box instead of pushing the page sideways on a phone. */
    table: (props: React.TableHTMLAttributes<HTMLTableElement>) => (
      <div className="my-6 overflow-x-auto">
        <table {...props} className="my-0" />
      </div>
    ),
    /**
     * `id` is the chapter example id (unique within the lesson's examples);
     * `note` is one line the lab panel shows beside the lesson title, so the
     * observation point stays visible while the prose is behind the dialog.
     */
    Example: ({ id, file, note }: { id?: string; file: string; note?: string }) => {
      const example = pickExample(loaded.map((entry) => entry.example), id);
      const entry = loaded.find((candidate) => candidate.example === example)!;
      const load: LabLoad = {
        id: `${entry.ref.docs}#${example.id}`,
        label: note ? `${lesson.title} — ${note}` : lesson.title,
        runtime: entry.ref.language,
        command: example.command,
        files: example.files,
      };
      return <Example file={file} example={example} load={load} label={demoRun} />;
    },
    Check: (props: { id: string; question: string; options?: readonly string[]; answer: string | readonly string[]; explanation: string; placeholder?: string }) => (
      <ConceptCheck {...props} lessonKey={lessonKey} locale={locale} />
    ),
    LogicLab: ({ circuit, showTable }: { circuit: string; showTable?: boolean }) => {
      if (!isCircuitName(circuit)) throw new Error(`${lessonKey}: unknown circuit ${circuit}`);
      return <LogicLab circuit={circuit} showTable={showTable} locale={locale} />;
    },
    BitLab: (props: { width?: number; initial?: number; signed?: boolean }) => <BitLab {...props} locale={locale} />,
    StepLab: ({ model, maxCycles }: { model: string; maxCycles?: number }) => {
      if (!isSequentialName(model)) throw new Error(`${lessonKey}: unknown model ${model}`);
      return <StepLab model={model} maxCycles={maxCycles} locale={locale} />;
    },
    PredictTable: ({ id, model, cycles, columns }: { id: string; model: string; cycles: string; columns?: readonly string[] }) => {
      if (!isSequentialName(model)) throw new Error(`${lessonKey}: unknown model ${model}`);
      return <PredictTable id={id} model={model} cycles={cycles} columns={columns} lessonKey={lessonKey} locale={locale} />;
    },
    /** A link into a chapter, landing on one of its examples when named. */
    Ref: ({ docs, example, children }: { docs: string; example?: string; children: React.ReactNode }) => (
      <Link href={`/docs/${locale}/${docs}${example ? `#example-${example}` : ""}`} className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">
        {children}
      </Link>
    ),
  };
}
