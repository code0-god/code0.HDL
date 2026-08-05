import { readFileSync } from "fs";
import { join } from "path";
import { createHighlighter, type Highlighter } from "shiki";
import { shikiTheme } from "@/lib/syntax";

/**
 * Shiki ships no Bluespec grammar. Verilog was standing in, and it does not know
 * what BSV is made of — interface, method, endinterface, provisos, Action and
 * rule all came out as plain text, which on the module pages was most of the
 * code. Measured on the Stack example: 18 coloured tokens under Verilog against
 * 47 under the real grammar.
 *
 * vendor/bsv-grammar is mchanphilly/vscode-bsv, MIT, vendored with its licence
 * rather than added as a dependency — it is one data file and no code.
 */
const BSV_GRAMMAR = {
  ...JSON.parse(
    readFileSync(join(process.cwd(), "vendor/bsv-grammar/bluespec.tmLanguage.json"), "utf-8")
  ),
  // Shiki registers by `name`; the VS Code grammar identifies itself by scope.
  name: "bsv",
};

/** Grammars a fence or a filename can ask for, by the name used in the source. */
const LANGS = ["verilog", "scala", "bash"];

let singleton: Promise<Highlighter> | null = null;

/**
 * One highlighter for the process. Shiki's codeToHtml builds a fresh one per
 * call, which cannot carry a custom grammar and would reload every grammar for
 * every block on the page.
 */
export function highlighter(): Promise<Highlighter> {
  singleton ??= createHighlighter({ themes: [shikiTheme], langs: [...LANGS, BSV_GRAMMAR] });
  return singleton;
}

/** Maps a fence tag or file extension onto a loaded grammar. */
const GRAMMAR: Record<string, string> = {
  bsv: "bsv",
  v: "verilog",
  sv: "verilog",
  verilog: "verilog",
  scala: "scala",
  sh: "bash",
  bash: "bash",
};

export function grammarFor(tag: string | null | undefined): string | null {
  return tag ? (GRAMMAR[tag] ?? null) : null;
}

export async function highlight(code: string, grammar: string): Promise<string> {
  const hl = await highlighter();
  return hl.codeToHtml(code, { lang: grammar, theme: shikiTheme.name });
}
