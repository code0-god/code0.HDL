import { codeToHtml } from "shiki";
import RunExample from "@/components/lab/RunExample";
import type { LabLoad } from "@/components/lab/LabPanel";
import type { DocExample } from "@/lib/docs";
import { shikiTheme, SYNTAX, MONO } from "@/lib/syntax";

/**
 * Shiki has no Bluespec grammar. Verilog is the closest that exists and catches
 * the shared skeleton — module, endmodule, the system tasks — which is most of
 * what a reader is scanning for.
 */
const GRAMMAR: Record<string, string> = {
  v: "verilog",
  bsv: "verilog",
  scala: "scala",
  sh: "bash",
  sv: "verilog",
};

function grammarFor(name: string): string {
  return GRAMMAR[name.split(".").pop() ?? ""] ?? "text";
}

/**
 * Renders one file of the doc's runnable example. The file lives on disk once
 * and every translation of the prose points at that same copy, so a reader in
 * either language runs the code CI runs.
 */
export default async function Example({
  file,
  example,
  load,
}: {
  file: string;
  example: DocExample;
  load: LabLoad;
}) {
  const source = example.files.find((f) => f.name === file);

  if (!source) {
    return (
      <p className="not-prose my-6 rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-300">
        No file named <code>{file}</code> in this example. Check example.yaml.
      </p>
    );
  }

  const html = await codeToHtml(source.content.replace(/\n$/, ""), {
    lang: grammarFor(file),
    theme: shikiTheme,
  });

  return (
    <figure
      className="not-prose my-6 overflow-hidden rounded-lg border border-slate-800/60"
      style={{ background: SYNTAX.bg }}
    >
      <figcaption className="flex items-center gap-3 border-b border-slate-800/60 px-4 py-2">
        <span className="font-mono text-xs text-slate-400">{file}</span>
        <span className="ml-auto">
          <RunExample load={load} />
        </span>
      </figcaption>
      <div
        className="overflow-x-auto px-4 py-3 [&_pre]:bg-transparent"
        style={{ fontFamily: MONO, fontSize: "13px", lineHeight: 1.5 }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </figure>
  );
}
