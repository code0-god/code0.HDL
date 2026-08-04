interface HastNode {
  type?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  data?: { meta?: string };
  children?: HastNode[];
}

/**
 * MDX drops a fence's info string past the language, so ```verilog counter.v
 * loses the filename before it reaches a component. This lifts it onto the
 * <pre> as data-file, which is how a block declares itself part of the runnable
 * example rather than an illustration.
 *
 * Walks the tree directly instead of pulling in unist-util-visit, which is only
 * present here as somebody else's transitive dependency.
 */
export function rehypeFileMeta() {
  return (tree: HastNode) => {
    const walk = (node: HastNode) => {
      if (node.tagName === "pre") {
        const code = node.children?.find((c) => c.tagName === "code");
        if (code) {
          const file = (code.data?.meta ?? "").trim().split(/\s+/)[0];
          const lang = (code.properties?.className as string[] | undefined)
            ?.map(String)
            .find((c) => c.startsWith("language-"));

          node.properties = {
            ...node.properties,
            ...(file ? { "data-file": file } : {}),
            ...(lang ? { "data-lang": lang.slice("language-".length) } : {}),
          };
        }
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}
