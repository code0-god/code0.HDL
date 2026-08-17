import { existsSync, readFileSync, readdirSync } from "fs";
import { join } from "path";
import { parse } from "yaml";
import { localiseComments } from "@/lib/comments";
import { z } from "zod";
import {
  PageReferenceSchema,
  parseFrontmatter,
  type PageMetadata,
  type PageReference,
} from "@/lib/content";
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
 *
 * A directory is a chapter when it has prose in the default locale. What it
 * carries beside that — one `example.yaml` or an `examples/` directory of them —
 * is the example loader's business, not this one's.
 */
export function topicsFor(language: string): string[] {
  const dir = join(DOCS_DIR, language);
  if (!existsSync(dir)) return [];

  return readdirSync(dir, { withFileTypes: true })
    .filter(
      (e) => e.isDirectory() && existsSync(join(dir, e.name, `${DEFAULT_LOCALE}.mdx`))
    )
    .map((e) => {
      const mdx = join(dir, e.name, `${DEFAULT_LOCALE}.mdx`);
      const meta = parseFrontmatter(readFileSync(mdx, "utf-8"), mdx);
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

/**
 * What a run has to produce to count. Absent means the ordinary case: the
 * command succeeds.
 *
 * `stderr` is not optional decoration on a failing example. Without a pattern,
 * "exited non-zero" passes when the example fails for a typo or because a
 * toolchain moved under it, which is the opposite of what an intentional
 * compile error is there to demonstrate.
 */
export const ExampleExpectSchema = z.object({
  code: z.enum(["zero", "nonzero"]).optional(),
  stdout: z.string().optional(),
  stderr: z.string().optional(),
});

export type ExampleExpect = z.infer<typeof ExampleExpectSchema>;

/** One `example.yaml`, before its files are read off disk. */
export const ExampleMetaSchema = z.object({
  order: z.number().int().optional(),
  runtime: z.string().min(1),
  command: z.string().min(1),
  files: z.array(z.string().min(1)).min(1),
  /** True when the run emits a VCD the viewer should show. */
  waveform: z.boolean().optional(),
  expect: ExampleExpectSchema.optional(),
  /**
   * Only for an example actually derived from another source. A chapter that
   * follows a reference's subject order says so at the page level; this says
   * the code itself came from somewhere.
   */
  provenance: PageReferenceSchema.optional(),
});

export type ExampleMeta = z.infer<typeof ExampleMetaSchema>;

export interface DocExample extends Omit<ExampleMeta, "order" | "files"> {
  /** Unique within the chapter. `default` for a chapter carrying only one. */
  id: string;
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
  /** In reading order. Never empty for a chapter the router will serve. */
  examples: DocExample[];
}

/**
 * Only the comment text is per-locale; the code itself is the one copy CI runs.
 * See lib/comments.ts for why that line is drawn where it is.
 *
 * A malformed overlay falls back to English rather than propagating. Comment
 * translation is a finish on the page, and one bad quote in a YAML value took a
 * whole chapter to a 404 before this was here — the suite catches the file, but
 * a reader should never lose the page over it.
 *
 * One overlay covers the whole chapter, so a comment repeated across two of its
 * examples is translated once.
 */
function readOverlay(dir: string, locale: Locale): Record<string, string> | null {
  const path = join(dir, `comments.${locale}.yaml`);
  if (locale === DEFAULT_LOCALE || !existsSync(path)) return null;
  try {
    return parse(readFileSync(path, "utf-8")) as Record<string, string>;
  } catch (err) {
    console.error(`Ignoring malformed ${path}:`, err);
    return null;
  }
}

function loadExample(
  id: string,
  dir: string,
  filesDir: string,
  overlay: Record<string, string> | null
): DocExample & { order: number } {
  // A build input, so a malformed one fails the build naming its path rather
  // than yielding an example with no command that only breaks in the suite.
  const path = join(dir, "example.yaml");

  // Two failures, both naming the file: YAML that does not parse, and YAML that
  // parses into the wrong shape. Letting parse() throw on its own would report
  // the first without saying which of thirty example.yaml files it came from.
  let raw: unknown;
  try {
    raw = parse(readFileSync(path, "utf-8"));
  } catch (err) {
    throw new Error(`${path} is not valid YAML\n${String(err)}`);
  }

  const parsed = ExampleMetaSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`${path} is not a valid example\n${z.prettifyError(parsed.error)}`);
  }
  const meta = parsed.data;
  return {
    id,
    order: meta.order ?? Number.MAX_SAFE_INTEGER,
    runtime: meta.runtime,
    command: meta.command,
    waveform: meta.waveform,
    expect: meta.expect,
    provenance: meta.provenance,
    files: meta.files.map((name) => ({
      name,
      content: localiseComments(readFileSync(join(filesDir, name), "utf-8"), overlay),
    })),
  };
}

/**
 * A chapter's runnable examples, in reading order.
 *
 * Two shapes are accepted. `examples/<id>/` gives a chapter several examples,
 * each in its own directory so two of them may hold a file of the same name — a
 * `Top.bsv` per example is the normal case, not an edge one. A chapter with a
 * single example keeps the flat `example.yaml` beside `example/`, and its id is
 * `default`.
 *
 * Carrying both is an error rather than a merge: which one a bare
 * `<Example file="…" />` means would be a coin toss, and a chapter that wants a
 * combined example can put it in `examples/summary/`.
 */
export function readExamples(
  language: string,
  topic: string,
  locale: Locale = DEFAULT_LOCALE
): DocExample[] {
  const dir = join(DOCS_DIR, language, topic);
  const multiDir = join(dir, "examples");
  const hasMulti = existsSync(multiDir);
  const hasSingle = existsSync(join(dir, "example.yaml"));

  if (hasMulti && hasSingle) {
    throw new Error(
      `${language}/${topic} has both example.yaml and examples/. Move the single ` +
        `example into examples/ (summary/ if it is the combined one).`
    );
  }

  const overlay = readOverlay(dir, locale);

  if (!hasMulti) {
    const [example] = [loadExample("default", dir, join(dir, "example"), overlay)];
    return [example];
  }

  return readdirSync(multiDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(multiDir, e.name, "example.yaml")))
    .map((e) => loadExample(e.name, join(multiDir, e.name), join(multiDir, e.name), overlay))
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

/**
 * The one example named by an `<Example>` block. A chapter with a single
 * example needs no id; one with several must name which, because the block sits
 * under the prose that explains that example and nothing else.
 */
export function pickExample(examples: DocExample[], id?: string): DocExample {
  if (id) {
    const found = examples.find((e) => e.id === id);
    if (!found) {
      throw new Error(
        `No example "${id}". This chapter has: ${examples.map((e) => e.id).join(", ")}`
      );
    }
    return found;
  }
  if (examples.length !== 1) {
    throw new Error(
      `<Example> needs an id where a chapter has several: ${examples
        .map((e) => e.id)
        .join(", ")}`
    );
  }
  return examples[0];
}

export function readDoc(locale: Locale, language: string, topic: string): Doc {
  const dir = join(DOCS_DIR, language, topic);
  const wanted = join(dir, `${locale}.mdx`);
  const fellBack = !existsSync(wanted);
  const path = fellBack ? join(dir, `${DEFAULT_LOCALE}.mdx`) : wanted;

  const source = readFileSync(path, "utf-8");
  const meta = parseFrontmatter(source, path);
  return {
    title: meta.title ?? `${language} — ${topic}`,
    meta,
    reference: referenceFor(language, meta),
    source,
    locale: fellBack ? DEFAULT_LOCALE : locale,
    fellBack,
    examples: readExamples(language, topic, fellBack ? DEFAULT_LOCALE : locale),
  };
}
