/**
 * Comment overlays.
 *
 * The example is one file on disk and stays that way — a second copy of the code
 * is a second thing to keep correct, and the reader in one locale would end up
 * running something CI never checked. Comments are the exception worth making,
 * because they are inert: swapping their text cannot change what the program
 * does.
 *
 * So the source keeps its English comments and each locale ships a mapping from
 * comment text to comment text. A comment with no entry stays in English, which
 * is a legible half-translated state rather than a broken one.
 */

/**
 * A run of consecutive `//` lines, or one `/* … *\/` block, with the indentation
 * in front of it. Runs are matched whole because a sentence wrapped across three
 * lines is one thought, and splitting it into three keys asks a translator to
 * translate half-sentences.
 */
const COMMENT_RE = /^([ \t]*)((?:\/\/[^\n]*(?:\n[ \t]*\/\/[^\n]*)*)|\/\*[\s\S]*?\*\/)$/gm;

/** Strips the markers and surrounding space so a mapping key is the text itself. */
function textOf(comment: string): string {
  if (comment.startsWith("//")) {
    return comment
      .split("\n")
      .map((line) => line.trim().replace(/^\/\/\s?/, ""))
      .join(" ")
      .trim();
  }
  return comment
    .slice(2, -2)
    .split("\n")
    .map((line) => line.replace(/^\s*\*?\s?/, "").trim())
    .join(" ")
    .trim();
}

/**
 * Re-wraps translated text in the marker style the original used.
 *
 * The translation is trimmed first: a YAML block scalar keeps the newline that
 * ends it, and splitting on that produced one empty line, which came out as a
 * bare `//` under every translated comment.
 */
function render(original: string, indent: string, translated: string): string {
  translated = translated.replace(/\s+$/, "");
  if (original.startsWith("//")) {
    return translated
      .split("\n")
      .map((line) => `${indent}// ${line}`.trimEnd())
      .join("\n");
  }
  const lines = translated.split("\n");
  if (lines.length === 1) return `${indent}/* ${lines[0]} */`;
  return [
    `${indent}/* ${lines[0]}`,
    ...lines.slice(1).map((line) => `${indent}   ${line}`),
    `${indent}*/`,
  ].join("\n");
}

/**
 * Replaces every comment that has an entry. Returns the source unchanged when
 * there is no mapping at all, which is the default locale's situation.
 */
export function localiseComments(
  source: string,
  mapping: Record<string, string> | null
): string {
  if (!mapping) return source;
  return source.replace(COMMENT_RE, (whole, indent: string, comment: string) => {
    const translated = mapping[textOf(comment)];
    return translated ? render(comment, indent, translated) : whole;
  });
}

/** Every comment in a source, as the keys a mapping would need. */
export function commentKeys(source: string): string[] {
  return [...source.matchAll(COMMENT_RE)].map((m) => textOf(m[2]));
}
