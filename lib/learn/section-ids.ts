/** The trailing `{#id}` marker a textbook heading carries; shared by the remark plugin and the loader. */
export const SECTION_ID_RE = /\s*\{#([a-z0-9]+(?:-[a-z0-9]+)*)\}\s*$/;

/**
 * MDX reads `{` as the start of a JavaScript expression before any remark
 * plugin runs, and `#id` is not one, so the raw marker fails to compile. The
 * page escapes the braces of each heading marker first; the escaped braces
 * reach the plugin as plain text, where SECTION_ID_RE finds them as usual.
 */
export function escapeSectionIds(source: string): string {
  return source.replace(/^(#{1,6} .*?)\s*\{#([a-z0-9]+(?:-[a-z0-9]+)*)\}[ \t]*$/gm, "$1 \\{#$2\\}");
}
