/**
 * Frontmatter shared by the HDL chapters and the operational pages. No
 * filesystem here — the two loaders that do touch disk (lib/docs.ts,
 * lib/site.ts) both parse their headers through this.
 *
 * These are build inputs, not user input. A header that does not parse, or one
 * whose `order` is a string, is a mistake in the repository, and the useful
 * response is a failed build naming the file. The version of this that logged
 * and carried on lost `order`, `noAds` and effective dates silently.
 */
import { parse } from "yaml";
import { z } from "zod";

/**
 * Where a page's subject matter came from, and what was done with it. `mode`
 * is the distinction the licences page turns on: following the subject order of
 * a specification is not the same act as reproducing its sentences.
 *
 * - `reference` — the source set the subject order; the prose here is ours.
 * - `adapted`   — some of the source's own material was reworked into this page.
 * - `quoted`    — the source is reproduced, in part, as written.
 */
export const PageReferenceSchema = z.object({
  title: z.string(),
  section: z.string().optional(),
  url: z.string().optional(),
  license: z.string().optional(),
  mode: z.enum(["reference", "adapted", "quoted"]).optional(),
  note: z.string().optional(),
});

export type PageReference = z.infer<typeof PageReferenceSchema>;

export const PageMetadataSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  /**
   * Where the chapter sits in its language's reading order. A reference has an
   * order and it is not alphabetical; a chapter without one sorts by name after
   * the placed ones. Lives here rather than beside an example because it
   * describes the chapter, and a chapter may carry several examples.
   */
  order: z.number().int().optional(),
  /** ISO date. Shown on the operational pages, which have to say when they changed. */
  updated: z.string().optional(),
  /** ISO date, for the pages that take effect on one — the privacy policy. */
  effective: z.string().optional(),
  /** Pages that must never carry an ad slot, whatever the ad flag says. */
  noAds: z.boolean().optional(),
  noIndex: z.boolean().optional(),
  reference: PageReferenceSchema.optional(),
});

/**
 * `title` is optional here and required by the callers, which supply their own
 * fallback — a chapter falls back to its slug rather than to nothing.
 */
export type PageMetadata = z.infer<typeof PageMetadataSchema> & { title?: string };

const FRONTMATTER = /^---\n([\s\S]*?)\n---/;

/**
 * Parsed as YAML rather than scanned line by line, so a nested `reference:`
 * block is readable to this the same way it is to a person.
 *
 * `where` is the path, and it appears in whatever this throws. A stack trace
 * pointing at this function alone would not say which of a hundred files is
 * wrong.
 */
export function parseFrontmatter(source: string, where: string): PageMetadata {
  const match = FRONTMATTER.exec(source);
  if (!match) return {};

  let parsed: unknown;
  try {
    parsed = parse(match[1]);
  } catch (err) {
    throw new Error(`${where}: frontmatter is not valid YAML\n${String(err)}`);
  }
  if (parsed === null || parsed === undefined) return {};

  const result = PageMetadataSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`${where}: frontmatter is not valid\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
