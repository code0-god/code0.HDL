import { codeToHtml } from "shiki";
import { shikiTheme, SYNTAX, MONO } from "@/lib/syntax";

/**
 * Shiki has no Bluespec grammar. Verilog is the closest that exists and catches
 * the shared skeleton — module, endmodule, the system tasks — which is most of
 * what a reader is scanning for.
 */
const GRAMMAR: Record<string, string> = {
  bsv: "verilog",
  verilog: "verilog",
  scala: "scala",
  sh: "bash",
  bash: "bash",
};

function textOf(node: unknown): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(textOf).join("");
  const props = (node as { props?: { children?: unknown } })?.props;
  return props ? textOf(props.children) : "";
}

function languageOf(node: unknown): string | null {
  const props = (node as { props?: { className?: string } })?.props;
  const match = /language-([a-zA-Z0-9+#-]+)/.exec(props?.className ?? "");
  return match?.[1] ?? null;
}

/**
 * The fenced blocks in the prose — a syntax form, a command, a listing of what
 * the example printed. They share the surface and the typeface of the runnable
 * blocks so the page reads as one thing, and differ by having no filename and
 * no Run: nothing here is offered as something to execute.
 *
 * A block with no language, or one Shiki has no grammar for, still gets the
 * surface. Output listings are not code and should not be coloured as if they
 * were.
 */
export default async function CodeBlock({ children }: { children?: React.ReactNode }) {
  const code = textOf(children).replace(/\n$/, "");
  const lang = languageOf(children);
  const grammar = lang ? GRAMMAR[lang] : null;

  const body = grammar
    ? await codeToHtml(code, { lang: grammar, theme: shikiTheme })
    : null;

  return (
    <div
      className="not-prose my-5 overflow-x-auto rounded-lg border border-slate-800/60 px-4 py-3 [&_pre]:bg-transparent"
      style={{ background: SYNTAX.bg, fontFamily: MONO, fontSize: "13px", lineHeight: 1.5 }}
      {...(body
        ? { dangerouslySetInnerHTML: { __html: body } }
        : { children: <pre style={{ color: SYNTAX.fg }}>{code}</pre> })}
    />
  );
}
