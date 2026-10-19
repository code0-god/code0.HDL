import { SYNTAX, MONO } from "@/lib/syntax";
import { grammarFor, highlight } from "@/lib/highlight";

function textOf(node: unknown): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(textOf).join("");
  const props = (node as { props?: { children?: unknown } })?.props;
  return props ? textOf(props.children) : "";
}

function tagOf(node: unknown): string | null {
  const props = (node as { props?: { className?: string } })?.props;
  return /language-([a-zA-Z0-9+#-]+)/.exec(props?.className ?? "")?.[1] ?? null;
}

/**
 * The fenced blocks in the prose — a syntax form, a command, a listing of what
 * the example printed. They share the surface and the typeface of the runnable
 * blocks so the page reads as one thing, and differ by having no filename and
 * no Run: nothing here is offered as something to execute.
 *
 * A block with no language, or one no grammar covers, still gets the surface.
 * Output listings are not code and should not be coloured as if they were.
 */
export default async function CodeBlock({ children }: { children?: React.ReactNode }) {
  const code = textOf(children).replace(/\n$/, "");
  const grammar = grammarFor(tagOf(children));
  const html = grammar ? await highlight(code, grammar) : null;

  return (
    <div
      data-wide
      className="not-prose my-5 overflow-x-auto rounded-lg border border-slate-800/60 px-4 py-3 [&_pre]:bg-transparent"
      style={{ background: SYNTAX.bg, fontFamily: MONO, fontSize: "13px", lineHeight: 1.5 }}
      {...(html
        ? { dangerouslySetInnerHTML: { __html: html } }
        : { children: <pre style={{ color: SYNTAX.fg }}>{code}</pre> })}
    />
  );
}
