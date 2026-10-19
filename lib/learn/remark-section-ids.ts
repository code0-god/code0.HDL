/**
 * Headings end with `{#section-id}` in the textbook MDX. The id is the stable
 * anchor both locales share, so a link to a section survives a retitled
 * heading and a translation. This plugin strips the marker from the text and
 * sets it as the heading's `id`; lib/learn.ts reads the same marker to build
 * tables of contents and the search index without rendering anything.
 */
import type { Root, Content, Heading, Text } from "mdast";
import { SECTION_ID_RE } from "./section-ids";

function visit(node: Root | Content, apply: (heading: Heading) => void): void {
  if (node.type === "heading") apply(node);
  if ("children" in node) for (const child of node.children) visit(child as Content, apply);
}

export default function remarkSectionIds() {
  return (tree: Root) => {
    visit(tree, (heading) => {
      const last = heading.children.at(-1);
      if (!last || last.type !== "text") return;
      const match = SECTION_ID_RE.exec(last.value);
      if (!match) return;
      (last as Text).value = last.value.slice(0, match.index).trimEnd();
      heading.data = { ...heading.data, hProperties: { ...(heading.data?.hProperties as object), id: match[1] } };
    });
  };
}
