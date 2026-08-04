/**
 * One palette, two renderers.
 *
 * A doc renders its examples with Shiki; the panel edits them in CodeMirror.
 * Two highlighters over the same source means the reader watches the colours
 * change as the code moves from the page into the terminal, which reads as two
 * different programs. Both are built from the table below so they cannot drift.
 */
/**
 * One typeface too. Matching colours across two different mono stacks still
 * reads as two different renderings of the same code — the letterforms carry
 * more of that impression than the palette does.
 */
export const MONO =
  'ui-monospace, "SF Mono", "Cascadia Code", "JetBrains Mono", Menlo, Consolas, monospace';

export const SYNTAX = {
  bg: "#1b1f24",
  fg: "#d5dae1",
  comment: "#6a7684",
  keyword: "#ff7b9c",
  string: "#9ecbff",
  number: "#f2b866",
  type: "#7ee0d0",
  func: "#c8a2ff",
  variable: "#d5dae1",
  operator: "#8b95a1",
  meta: "#00ADB5",
  invalid: "#ff6b6b",
} as const;

/**
 * A TextMate theme is the only shape Shiki takes. Scopes are grouped by the
 * role they play rather than by grammar, so a language Shiki maps loosely
 * (Bluespec onto Verilog) still lands somewhere sensible.
 */
export const shikiTheme = {
  name: "code0",
  type: "dark" as const,
  colors: {
    "editor.background": SYNTAX.bg,
    "editor.foreground": SYNTAX.fg,
  },
  tokenColors: [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: SYNTAX.comment, fontStyle: "italic" } },
    { scope: ["keyword", "storage", "storage.type", "storage.modifier", "keyword.control"], settings: { foreground: SYNTAX.keyword } },
    { scope: ["string", "string.quoted", "punctuation.definition.string"], settings: { foreground: SYNTAX.string } },
    { scope: ["constant.numeric", "constant.language", "constant.character"], settings: { foreground: SYNTAX.number } },
    { scope: ["entity.name.type", "entity.name.class", "support.type", "support.class"], settings: { foreground: SYNTAX.type } },
    { scope: ["entity.name.function", "support.function", "meta.function-call"], settings: { foreground: SYNTAX.func } },
    { scope: ["variable", "variable.other", "variable.parameter"], settings: { foreground: SYNTAX.variable } },
    { scope: ["keyword.operator", "punctuation"], settings: { foreground: SYNTAX.operator } },
    { scope: ["entity.name.tag", "meta.preprocessor", "keyword.other.directive"], settings: { foreground: SYNTAX.meta } },
    { scope: ["invalid"], settings: { foreground: SYNTAX.invalid } },
  ],
};
