/**
 * Frontmatter shared by the HDL chapters and the operational pages. No
 * filesystem here — the two loaders that do touch disk (lib/docs.ts,
 * lib/site.ts) both parse their headers through this.
 */
import { parse } from "yaml";

/**
 * Where a page's subject matter came from, and what was done with it. `mode`
 * is the distinction the licences page turns on: following the subject order of
 * a specification is not the same act as reproducing its sentences.
 *
 * - `reference` — the source set the subject order; the prose here is ours.
 * - `adapted`   — some of the source's own material was reworked into this page.
 * - `quoted`    — the source is reproduced, in part, as written.
 */
export interface PageReference {
  title: string;
  section?: string;
  url?: string;
  license?: string;
  mode?: "reference" | "adapted" | "quoted";
  note?: string;
}

export interface PageMetadata {
  title: string;
  description?: string;
  /**
   * Where the chapter sits in its language's reading order. A reference has an
   * order and it is not alphabetical; a chapter without one sorts by name after
   * the placed ones. Lives here rather than beside an example because it
   * describes the chapter, and a chapter may carry several examples.
   */
  order?: number;
  /** ISO date. Shown on the operational pages, which have to say when they changed. */
  updated?: string;
  /** ISO date, for the pages that take effect on one — privacy and terms. */
  effective?: string;
  /** Pages that must never carry an ad slot, whatever the ad flag says. */
  noAds?: boolean;
  noIndex?: boolean;
  reference?: PageReference;
}

const FRONTMATTER = /^---\n([\s\S]*?)\n---/;

/**
 * Parsed as YAML rather than scanned line by line, so a nested `reference:`
 * block is readable to this the same way it is to a person. A malformed header
 * yields an empty record instead of throwing: the page's body is still worth
 * serving, and the title falls back to one the caller supplies.
 */
export function parseFrontmatter(source: string): Partial<PageMetadata> {
  const match = FRONTMATTER.exec(source);
  if (!match) return {};
  try {
    const parsed = parse(match[1]);
    return parsed && typeof parsed === "object" ? (parsed as Partial<PageMetadata>) : {};
  } catch (err) {
    console.error("Ignoring malformed frontmatter:", err);
    return {};
  }
}
