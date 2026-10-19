import { existsSync, readFileSync, readdirSync } from "fs";
import { join } from "path";
import { parse } from "yaml";
import { localiseComments } from "@/lib/comments";
import { z } from "zod";
import { PageReferenceSchema } from "@/lib/content";
import type { LabFile } from "@/lib/lab/runtimes";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n";

/**
 * Runnable examples live apart from any prose: one set per former chapter,
 * one directory per example, so the textbook chapters and the Practice
 * problems that reuse an example all read the same copy. The prose itself is
 * the textbook under learn/, read by lib/learn.ts.
 */
const EXAMPLES_DIR = join(process.cwd(), "examples");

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

/**
 * Only the comment text is per-locale; the code itself is the one copy CI runs.
 * See lib/comments.ts for why that line is drawn where it is.
 *
 * A malformed overlay falls back to English rather than propagating. Comment
 * translation is a finish on the page, and one bad quote in a YAML value took a
 * whole chapter to a 404 before this was here — the suite catches the file, but
 * a reader should never lose the page over it.
 *
 * One overlay covers a whole example set, so a comment repeated across two of
 * its examples is translated once.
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

function loadExample(id: string, dir: string, overlay: Record<string, string> | null): DocExample & { order: number } {
  // A build input, so a malformed one fails the build naming its path rather
  // than yielding an example with no command that only breaks in the suite.
  const path = join(dir, "example.yaml");

  // Two failures, both naming the file: YAML that does not parse, and YAML that
  // parses into the wrong shape. Letting parse() throw on its own would report
  // the first without saying which of a hundred example.yaml files it came from.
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
      content: localiseComments(readFileSync(join(dir, name), "utf-8"), overlay),
    })),
  };
}

/** The example sets an HDL ships, in name order. */
export function exampleSetsFor(language: string): string[] {
  const dir = join(EXAMPLES_DIR, language);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

/**
 * One set's runnable examples, in reading order: `examples/<hdl>/<set>/<id>/`,
 * each example in its own directory so two of them may hold a file of the same
 * name — a `Top.bsv` per example is the normal case, not an edge one. The set is
 * the former chapter directory, which keeps every `hdl/set#id` key stable.
 */
export function readExamples(
  language: string,
  set: string,
  locale: Locale = DEFAULT_LOCALE
): DocExample[] {
  const dir = join(EXAMPLES_DIR, language, set);
  if (!existsSync(dir)) throw new Error(`${language}/${set} has no example set under examples/`);
  const overlay = readOverlay(dir, locale);

  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(dir, e.name, "example.yaml")))
    .map((e) => loadExample(e.name, join(dir, e.name), overlay))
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
