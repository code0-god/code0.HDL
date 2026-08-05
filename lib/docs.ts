import { existsSync, readFileSync, readdirSync } from "fs";
import { join } from "path";
import { parse } from "yaml";
import { localiseComments } from "@/lib/comments";
import { parseFrontmatter, type PageMetadata, type PageReference } from "@/lib/content";
import type { LabFile } from "@/lib/lab/runtimes";

export {
  LOCALES,
  DEFAULT_LOCALE,
  LOCALE_LABEL,
  LANGUAGES,
  LANGUAGE_LABEL,
  topicLabel,
} from "@/lib/i18n";
export type { Locale, Language } from "@/lib/i18n";

import { LANGUAGES, DEFAULT_LOCALE, type Locale, type Language } from "@/lib/i18n";

const DOCS_DIR = join(process.cwd(), "docs");

/**
 * Topics are read off disk rather than declared, because BSV follows the BSV
 * Language Reference Guide and will not stay in step with the other two. A
 * fixed list here would have to be edited every time a chapter lands.
 */
export function topicsFor(language: string): string[] {
  const dir = join(DOCS_DIR, language);
  if (!existsSync(dir)) return [];

  // A reference has an order, and it is not alphabetical. `order` in a topic's
  // example.yaml places it; topics without one sort by name after the placed
  // ones, which keeps a half-ordered language readable while it is being
  // reorganised.
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(dir, e.name, "example.yaml")))
    .map((e) => {
      const meta = parse(readFileSync(join(dir, e.name, "example.yaml"), "utf-8")) as {
        order?: number;
      };
      return { name: e.name, order: meta.order ?? Number.MAX_SAFE_INTEGER };
    })
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
    .map((t) => t.name);
}

export function allDocs(): { language: Language; topic: string }[] {
  return LANGUAGES.flatMap((language) =>
    topicsFor(language).map((topic) => ({ language, topic }))
  );
}

/**
 * Every BSV chapter follows the reference guide's subject order — that is the
 * whole reason the BSV side is not four topics like the other two. Saying so on
 * each page is the honest disclosure, and defaulting it here beats asking every
 * chapter's frontmatter to repeat the same four lines. A chapter that took
 * something further from the guide overrides this with its own `reference:`.
 */
export const BSV_REFERENCE: PageReference = {
  title: "BSV Language Reference Guide",
  url: "https://github.com/B-Lang-org/bsc/tree/main/doc/BSV_ref_guide",
  mode: "reference",
};

function referenceFor(language: string, meta: Partial<PageMetadata>): PageReference | null {
  if (meta.reference) return meta.reference;
  return language === "bsv" ? BSV_REFERENCE : null;
}

export interface DocExample {
  runtime: string;
  command: string;
  files: LabFile[];
}

export interface Doc {
  title: string;
  /** The chapter's own frontmatter, for whatever the page needs beyond the title. */
  meta: Partial<PageMetadata>;
  /** Where the subject matter came from, and what was done with it. */
  reference: PageReference | null;
  /** MDX body with the prose only; examples are spliced in by <Example/>. */
  source: string;
  /** The locale actually rendered, which is not always the one requested. */
  locale: Locale;
  /** True when the requested locale had no file and English was served. */
  fellBack: boolean;
  example: DocExample;
}

/**
 * One copy of the runnable code, shared by every translation. Two copies drift,
 * and CI would run the same program once per locale to learn nothing.
 */
export function readExample(
  language: string,
  topic: string,
  locale: Locale = DEFAULT_LOCALE
): DocExample {
  const dir = join(DOCS_DIR, language, topic);
  const meta = parse(readFileSync(join(dir, "example.yaml"), "utf-8")) as {
    runtime: string;
    command: string;
    files: string[];
  };

  // Only the comment text is per-locale; the code itself is the one copy CI
  // runs. See lib/comments.ts for why that line is drawn where it is.
  //
  // A malformed overlay falls back to English rather than propagating. Comment
  // translation is a finish on the page, and one bad quote in a YAML value took
  // a whole chapter to a 404 before this was here — the suite catches the file,
  // but a reader should never lose the page over it.
  const overlayPath = join(dir, `comments.${locale}.yaml`);
  let overlay: Record<string, string> | null = null;
  if (locale !== DEFAULT_LOCALE && existsSync(overlayPath)) {
    try {
      overlay = parse(readFileSync(overlayPath, "utf-8")) as Record<string, string>;
    } catch (err) {
      console.error(`Ignoring malformed ${overlayPath}:`, err);
    }
  }

  return {
    runtime: meta.runtime,
    command: meta.command,
    files: meta.files.map((name) => ({
      name,
      content: localiseComments(readFileSync(join(dir, "example", name), "utf-8"), overlay),
    })),
  };
}

export function readDoc(locale: Locale, language: string, topic: string): Doc {
  const dir = join(DOCS_DIR, language, topic);
  const wanted = join(dir, `${locale}.mdx`);
  const fellBack = !existsSync(wanted);
  const path = fellBack ? join(dir, `${DEFAULT_LOCALE}.mdx`) : wanted;

  const source = readFileSync(path, "utf-8");
  const meta = parseFrontmatter(source);
  return {
    title: meta.title ?? `${language} — ${topic}`,
    meta,
    reference: referenceFor(language, meta),
    source,
    locale: fellBack ? DEFAULT_LOCALE : locale,
    fellBack,
    example: readExample(language, topic, fellBack ? DEFAULT_LOCALE : locale),
  };
}
