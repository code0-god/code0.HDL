import { StreamLanguage, type StreamParser } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import grammar from "@/vendor/bsv-grammar/bluespec.tmLanguage.json";

/**
 * A CodeMirror mode for BSV.
 *
 * The docs highlight with the vendored TextMate grammar, but CodeMirror cannot
 * read one — there is no maintained bridge, and the editor needs incremental
 * tokenising anyway. So the panel gets its own tokeniser, with the keyword
 * lists pulled out of that same grammar file rather than typed again here. Two
 * hand-kept lists would drift, and the editor is where a reader will notice.
 *
 * The tags it emits are the ones components/editor/CodeEditor.tsx colours from
 * lib/syntax, so a file looks the same on the page and in the terminal.
 */

/**
 * Every bare word a rule of this name matches.
 *
 * Several rules share a name — `storage.type.bluespec` is used both for the
 * long alternation of declaration keywords and for one-word patterns like
 * `input` — so all of them are collected rather than the first one found. The
 * patterns are `(?x)` extended regexes written across lines, hence stripping
 * whitespace before deciding what is a word.
 */
function keywordsNamed(name: string): string[] {
  const out: string[] = [];
  const walk = (node: unknown): void => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(walk);
    const n = node as { name?: string; match?: string };
    if (n.name === name && typeof n.match === "string") {
      // Split on the regex punctuation, not on \b — treating the b of \b as a
      // delimiter turns `begin` into `egin`. Word boundaries are dropped first.
      const body = n.match.replace(/\s+/g, "").replace(/\\b/g, "|");
      for (const word of body.split(/[|()?:]+/)) {
        if (/^[a-zA-Z_][a-zA-Z0-9_]{1,}$/.test(word)) out.push(word);
      }
    }
    Object.values(node).forEach(walk);
  };
  walk(grammar);
  return out;
}

const KEYWORDS = new Set([
  ...keywordsNamed("storage.type.bluespec"),
  ...keywordsNamed("keyword.control.bluespec"),
  ...keywordsNamed("storage.modifier.bluespec"),
  "provisos",
  "deriving",
  "let",
  "begin",
  "end",
  "action",
  "endaction",
  "actionvalue",
  "endactionvalue",
  "seq",
  "endseq",
  "par",
  "endpar",
]);

const CONSTANTS = new Set(["True", "False", "Action", "ActionValue", "Empty", "Bool", "Integer"]);

const parser: StreamParser<{ inBlockComment: boolean; afterDeclarator: boolean }> = {
  name: "bsv",

  startState: () => ({ inBlockComment: false, afterDeclarator: false }),

  token(stream, state) {
    if (state.inBlockComment) {
      if (stream.skipTo("*/")) {
        stream.match("*/");
        state.inBlockComment = false;
      } else {
        stream.skipToEnd();
      }
      return "comment";
    }

    if (stream.eatSpace()) return null;

    if (stream.match("//")) {
      stream.skipToEnd();
      return "comment";
    }

    if (stream.match("/*")) {
      state.inBlockComment = true;
      return "comment";
    }

    // (* synthesize *) and friends. Not a comment — the compiler reads them.
    if (stream.match(/^\(\*[\s\S]*?\*\)/)) return "meta";

    if (stream.match(/^"(?:[^"\\]|\\.)*"/)) return "string";

    // $display and the rest of the system tasks.
    if (stream.match(/^\$[A-Za-z_][A-Za-z0-9_$]*/)) return "macroName";

    // Sized literals first: 8'd42, 16'hBEEF, 8'b1010_1010, and the '0 / '1 fills.
    if (stream.match(/^\d*'[sS]?[bodhBODH]?[0-9a-fA-F_xXzZ?]+/)) return "number";
    if (stream.match(/^\d[\d_]*(?:\.[\d_]+)?/)) return "number";

    const word = stream.match(/^[A-Za-z_][A-Za-z0-9_$]*/) as RegExpMatchArray | null;
    if (word) {
      const w = word[0];
      const declaring = state.afterDeclarator;

      // `method` and `rule` name the thing that follows, possibly past its
      // return type — method Action push, method Bool notEmpty. The flag holds
      // until a lowercase identifier arrives, which is that name.
      state.afterDeclarator = w === "method" || w === "rule" || w === "function";

      if (KEYWORDS.has(w)) return "keyword";
      if (CONSTANTS.has(w)) return "atom";

      // BSV decides by case: an initial capital names a type, an interface, a
      // package or an enum label. See the Lexical elements chapter.
      if (/^[A-Z]/.test(w)) {
        state.afterDeclarator = declaring; // a return type, not the name yet
        return "typeName";
      }

      // A name being declared, or one being called. The docs' grammar colours
      // both as functions and the two views have to agree.
      if (declaring || stream.peek() === "(") return "function";
      return "variableName";
    }

    if (stream.match(/^[#()[\]{},;:.]/)) return "punctuation";
    if (stream.match(/^(<-|<=|==|!=|<=|>=|&&|\|\||[-+*/%<>=!~&|^])/)) return "operator";

    stream.next();
    return null;
  },

  languageData: {
    commentTokens: { line: "//", block: { open: "/*", close: "*/" } },
  },

  // Spelled out rather than leaning on the default table, which is keyed by
  // CodeMirror 5 mode names. These are the tags lib/syntax colours.
  tokenTable: {
    keyword: tags.keyword,
    comment: tags.comment,
    string: tags.string,
    number: tags.number,
    atom: tags.atom,
    typeName: tags.typeName,
    variableName: tags.variableName,
    function: tags.function(tags.variableName),
    macroName: tags.macroName,
    meta: tags.meta,
    operator: tags.operator,
    punctuation: tags.punctuation,
  },
};

export const bsv = () => StreamLanguage.define(parser);
