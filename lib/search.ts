import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { parse } from "yaml";
import type { Locale } from "./i18n.ts";
import { DEFAULT_LOCALE } from "./i18n.ts";
import { chaptersFor, conceptLabel, courses, sectionsOf, type Course } from "./learn.ts";

/**
 * Search over the textbook itself: there is no second reference text, so the
 * index is built from the chapters' own prose, one entry per chapter and one
 * per section. A result leads to the exact section. Built on the server per
 * request; a few hundred entries is nothing to read.
 */
export interface SearchEntry {
  course: Course;
  chapter: string;
  /** One-based chapter number in its course. */
  number: number;
  chapterTitle: string;
  section: string | null;
  sectionTitle: string | null;
  href: string;
  /** Lower-cased haystacks, strongest first. */
  title: string;
  heading: string;
  code: string;
  body: string;
}

const LEARN_DIR = join(process.cwd(), "learn");

/** Query word → other spellings that also count as a match, from learn/search-aliases.yaml. */
export type SearchAliases = Readonly<Record<string, readonly string[]>>;

export function searchAliases(): SearchAliases {
  const path = join(LEARN_DIR, "search-aliases.yaml");
  if (!existsSync(path)) return {};
  const raw = parse(readFileSync(path, "utf-8")) as Record<string, unknown> | null;
  const aliases: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(raw ?? {})) {
    if (!Array.isArray(value)) throw new Error(`${path}: ${key} must list its alternatives`);
    aliases[key.toLowerCase()] = value.map((alternative) => String(alternative).toLowerCase());
  }
  return aliases;
}

function codeTokens(source: string): string {
  return [...new Set([...source.matchAll(/`([^`\n]+)`/g)].map((match) => match[1].trim()))].join(" ");
}

/** Prose without markup noise: tags, fences and the id markers. */
function plainText(source: string): string {
  return source
    .replace(/<[^>]+>/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\{#[a-z0-9-]+\}/g, " ")
    .replace(/[#*_|>\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildSearchIndex(locale: Locale): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const course of courses()) {
    for (const chapter of chaptersFor(course)) {
      const dir = join(LEARN_DIR, course, chapter.id);
      let source: string;
      try {
        source = readFileSync(join(dir, `${locale}.mdx`), "utf-8");
      } catch {
        source = readFileSync(join(dir, `${DEFAULT_LOCALE}.mdx`), "utf-8");
      }
      const title = chapter.meta.title[locale];
      const concepts = chapter.meta.provides.flatMap((id) => [conceptLabel(id, "en"), conceptLabel(id, "ko"), id]).join(" ");
      const base = `/learn/${locale}/${course}/${chapter.id}`;
      entries.push({
        course,
        chapter: chapter.id,
        number: chapter.position + 1,
        chapterTitle: title,
        section: null,
        sectionTitle: null,
        href: `${base}?from=search`,
        title: `${title} ${chapter.id.replace(/-/g, " ")}`.toLowerCase(),
        heading: concepts.toLowerCase(),
        code: "",
        body: `${chapter.meta.summary[locale]} ${(chapter.meta.objectives?.[locale] ?? []).join(" ")}`.toLowerCase(),
      });
      // Split the prose at its `##`/`###` headings; each piece is one section's body.
      const sections = sectionsOf(source);
      const pieces = source.split(/^(?=#{2,3} )/m).slice(1);
      for (const piece of pieces) {
        const headingLine = piece.split("\n", 1)[0];
        const section = sections.find((candidate) => headingLine.endsWith(`{#${candidate.id}}`));
        if (!section) continue;
        const bodyText = piece.slice(headingLine.length);
        entries.push({
          course,
          chapter: chapter.id,
          number: chapter.position + 1,
          chapterTitle: title,
          section: section.id,
          sectionTitle: section.title,
          href: `${base}?from=search#${section.id}`,
          title: title.toLowerCase(),
          heading: `${section.title} ${section.id.replace(/-/g, " ")}`.toLowerCase(),
          code: codeTokens(bodyText).toLowerCase(),
          body: plainText(bodyText).toLowerCase(),
        });
      }
    }
  }
  return entries;
}

export interface SearchHit {
  entry: SearchEntry;
  score: number;
}

/**
 * Every query word, or one of its aliases, must appear somewhere in the entry;
 * where it appears sets the rank: a heading beats inline code, which beats the
 * running text. Ties keep course and chapter order. Pure, so it is testable
 * without a page.
 */
export function searchTextbook(index: readonly SearchEntry[], query: string, limit = 40, aliases: SearchAliases = {}): SearchHit[] {
  const words = query.toLowerCase().split(/\s+/).map((word) => word.trim()).filter((word) => word.length >= 2);
  if (words.length === 0) return [];
  // A word matches as itself or as any spelling the alias table gives it; the best place any of them appears counts.
  const spellings = words.map((word) => [word, ...(aliases[word] ?? [])]);
  // The strongest place a spelling appears; a section inherits its chapter's title, which must not outrank its own heading.
  const place = (entry: SearchEntry, spelling: string): number =>
    Math.max(
      entry.title.includes(spelling) ? (entry.section ? 3 : 8) : 0,
      entry.heading.includes(spelling) ? 6 : 0,
      entry.code.includes(spelling) ? 4 : 0,
      entry.body.includes(spelling) ? 1 : 0
    );
  const hits: SearchHit[] = [];
  for (const entry of index) {
    let score = 0;
    for (const options of spellings) {
      const best = Math.max(...options.map((spelling) => place(entry, spelling)));
      if (best === 0) {
        score = 0;
        break;
      }
      score += best;
    }
    if (score > 0) hits.push({ entry, score });
  }
  return hits.sort((left, right) => right.score - left.score).slice(0, limit);
}
