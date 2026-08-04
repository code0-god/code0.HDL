import { codeToHtml } from "shiki";
import RunExample from "@/components/lab/RunExample";
import type { LabLoad } from "@/components/lab/LabPanel";
import { shikiTheme, SYNTAX, MONO } from "@/lib/syntax";

/**
 * Shiki has no Bluespec grammar. Verilog is the closest thing that exists and
 * catches the shared skeleton — module, endmodule, the system tasks — which is
 * most of what a reader is scanning for.
 */
const GRAMMAR: Record<string, string> = {
  verilog: "verilog",
  bsv: "verilog",
  scala: "scala",
  sh: "bash",
  bash: "bash",
};

interface Props {
  children?: React.ReactNode;
  "data-file"?: string;
  "data-lang"?: string;
  /** The whole runnable example, injected by the page, not by MDX. */
  example?: LabLoad;
}

function textOf(node: unknown): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(textOf).join("");
  const props = (node as { props?: { children?: unknown } })?.props;
  return props ? textOf(props.children) : "";
}

export default async function CodeBlock({ children, example, ...rest }: Props) {
  const file = rest["data-file"];
  const lang = rest["data-lang"] ?? "text";
  const code = textOf(children).replace(/\n$/, "");

  // Same theme the panel's editor is built from, so the code a reader is looking
  // at does not change colour when it lands in the terminal.
  const html = await codeToHtml(code, { lang: GRAMMAR[lang] ?? "text", theme: shikiTheme });

  // A block with no filename is prose — a command being described, an expected
  // output. It is shown, not offered as something to run.
  const runnable = Boolean(file && example);

  return (
    <figure
      className="not-prose my-6 overflow-hidden rounded-lg border border-slate-800/60"
      style={{ background: SYNTAX.bg }}
    >
      {(file || runnable) && (
        <figcaption className="flex items-center gap-3 border-b border-slate-800/60 px-4 py-2">
          <span className="font-mono text-xs text-slate-400">{file}</span>
          {runnable && (
            <span className="ml-auto">
              <RunExample load={example!} />
            </span>
          )}
        </figcaption>
      )}
      <div
        className="overflow-x-auto px-4 py-3 [&_pre]:bg-transparent"
        style={{ fontFamily: MONO, fontSize: "13px", lineHeight: 1.5 }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </figure>
  );
}
