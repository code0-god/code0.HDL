import { existsSync, readFileSync, readdirSync } from "fs";
import { join } from "path";
import { parse } from "yaml";
import { z } from "zod";
import { LOCALES } from "./i18n.ts";
import type { Locale } from "./i18n";
import { PRACTICE_LANGUAGES, type PracticeLanguage } from "./practice-grading.ts";
import { STARTER_FILE, practiceStorageId, type StarterFileName } from "./practice-shared.ts";

export { PRACTICE_LANGUAGES, STARTER_FILE, practiceStorageId, type PracticeLanguage };

const PRACTICE_ROOT = join(process.cwd(), "practice");
const LocalizedTextSchema = z.object({ en: z.string().min(1), ko: z.string().min(1) }).strict();
export const PRACTICE_KINDS = ["implementation", "verification"] as const;
export type PracticeKind = (typeof PRACTICE_KINDS)[number];

function problemSchema(language: PracticeLanguage) {
  return z
    .object({
      title: LocalizedTextSchema,
      description: LocalizedTextSchema,
      kind: z.enum(PRACTICE_KINDS),
      order: z.number().int().nonnegative(),
      relatedDocsPath: z.string().regex(new RegExp(`^${language}/[a-z-]+$`)),
      relatedExampleId: z.string().min(1),
      runCommand: z.string().min(1),
      waveform: z.boolean(),
      graderTop: z.string().regex(language === "bsv" ? /^mk[A-Za-z0-9_]+$/ : /^[A-Za-z_][A-Za-z0-9_]*$/),
      graderAdapter: z.literal("PracticeDut.bsv").optional(),
    })
    .strict()
    .refine((problem) => language === "bsv" || problem.graderAdapter === undefined, {
      message: "only BSV problems may declare a grader adapter",
      path: ["graderAdapter"],
    });
}

export const PracticeProblemSchema = problemSchema("bsv");

type PracticeProblemYaml = z.infer<typeof PracticeProblemSchema>;

export type PracticeProblemMetadata = Readonly<{
  title: string;
  description: string;
  kind: PracticeKind;
  order: number;
  relatedDocsPath: string;
  relatedExampleId: string;
  runCommand: string;
  waveform: boolean;
}>;

export type PublicPracticeProblem = Readonly<{
  id: string;
  language: PracticeLanguage;
  /** Key for browser progress and drafts; see practiceStorageId. */
  storageId: string;
  locale: Locale;
  source: string;
  starter: Readonly<{ name: StarterFileName; content: string }>;
  metadata: PracticeProblemMetadata;
}>;

export type PracticeGroup = Readonly<{
  /** The docs topic the group's problems belong to, without the language prefix. */
  topic: string;
  problems: readonly PublicPracticeProblem[];
}>;

export type PracticeGrader = Readonly<{
  top: string;
  adapter: Readonly<{ name: "PracticeDut.bsv"; content: string }> | undefined;
  trustedTestbench: Readonly<{ name: "TrustedTestbench.v"; content: string }>;
}>;

type PracticeDirectory = Readonly<{
  id: string;
  language: PracticeLanguage;
  path: string;
  metadata: PracticeProblemYaml;
}>;

function readProblemYaml(path: string, language: PracticeLanguage): PracticeProblemYaml {
  let raw: unknown;
  try {
    raw = parse(readFileSync(path, "utf-8"));
  } catch (error) {
    throw new Error(`${path} is not valid YAML\n${String(error)}`);
  }

  const parsed = problemSchema(language).safeParse(raw);
  if (!parsed.success) {
    throw new Error(`${path} is not a valid practice problem\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}

function requireLocalizedProse(path: string, id: string): void {
  for (const locale of LOCALES) {
    if (!existsSync(join(path, `${locale}.mdx`))) {
      throw new Error(`${id} is missing ${locale}.mdx`);
    }
  }
}

function practiceDirectories(language: PracticeLanguage): readonly PracticeDirectory[] {
  const languageDir = join(PRACTICE_ROOT, language);
  if (!existsSync(languageDir)) return [];

  return readdirSync(languageDir, { withFileTypes: true })
    .filter((chapter) => chapter.isDirectory())
    .flatMap((chapter) => {
      const chapterPath = join(languageDir, chapter.name);
      return readdirSync(chapterPath, { withFileTypes: true })
        .filter(
          (problem) =>
            problem.isDirectory() && existsSync(join(chapterPath, problem.name, "problem.yaml"))
        )
        .map((problem) => {
          const path = join(chapterPath, problem.name);
          const id = `${chapter.name}/${problem.name}`;
          requireLocalizedProse(path, id);
          return {
            id,
            language,
            path,
            metadata: readProblemYaml(join(path, "problem.yaml"), language),
          };
        });
    })
    .sort((left, right) => left.metadata.order - right.metadata.order || left.id.localeCompare(right.id));
}

function practiceDirectoryFor(problemId: string, language: PracticeLanguage): PracticeDirectory {
  const directory = practiceDirectories(language).find((candidate) => candidate.id === problemId);
  if (!directory) throw new Error(`Unknown ${language} practice problem: ${problemId}`);
  return directory;
}

function publicMetadata(metadata: PracticeProblemYaml, locale: Locale): PracticeProblemMetadata {
  return Object.freeze({
    title: metadata.title[locale],
    description: metadata.description[locale],
    kind: metadata.kind,
    order: metadata.order,
    relatedDocsPath: metadata.relatedDocsPath,
    relatedExampleId: metadata.relatedExampleId,
    runCommand: metadata.runCommand,
    waveform: metadata.waveform,
  });
}

function publicProblem(directory: PracticeDirectory, locale: Locale): PublicPracticeProblem {
  const sourcePath = join(directory.path, `${locale}.mdx`);
  if (!existsSync(sourcePath)) throw new Error(`${directory.id} is missing ${locale}.mdx`);

  const starterName = STARTER_FILE[directory.language];
  return Object.freeze({
    id: directory.id,
    language: directory.language,
    storageId: practiceStorageId(directory.language, directory.id),
    locale,
    source: readFileSync(sourcePath, "utf-8"),
    starter: Object.freeze({
      name: starterName,
      content: readFileSync(join(directory.path, "starter", starterName), "utf-8"),
    }),
    metadata: publicMetadata(directory.metadata, locale),
  });
}

export function listPracticeProblems(
  locale: Locale,
  language: PracticeLanguage = "bsv"
): readonly PublicPracticeProblem[] {
  return Object.freeze(practiceDirectories(language).map((directory) => publicProblem(directory, locale)));
}

/** Languages that ship at least one problem, in the site's language order. */
export function practiceLanguages(): readonly PracticeLanguage[] {
  return PRACTICE_LANGUAGES.filter((language) => practiceDirectories(language).length > 0);
}

/**
 * Problems grouped the way the chapters are, because Practice and Learn have to
 * describe one curriculum. The group is the chapter a problem points at, not the
 * directory it happens to live in — `rules/atomic-update` teaches part of the
 * Modules and interfaces chapter and belongs under it.
 *
 * Insertion order is launch order, which already follows the chapters, so the
 * groups come out in chapter order without a second list to keep in step.
 */
export function groupPracticeProblems(
  locale: Locale,
  language: PracticeLanguage = "bsv"
): readonly PracticeGroup[] {
  const groups = new Map<string, PublicPracticeProblem[]>();

  for (const problem of listPracticeProblems(locale, language)) {
    const topic = problem.metadata.relatedDocsPath.slice(language.length + 1);
    const problems = groups.get(topic);
    if (problems) {
      problems.push(problem);
    } else {
      groups.set(topic, [problem]);
    }
  }

  return Object.freeze(
    [...groups].map(([topic, problems]) => Object.freeze({ topic, problems: Object.freeze(problems) }))
  );
}

export function loadPracticeProblem(
  problemId: string,
  locale: Locale,
  language: PracticeLanguage = "bsv"
): PublicPracticeProblem {
  return publicProblem(practiceDirectoryFor(problemId, language), locale);
}

export function loadPracticeGrader(problemId: string, language: PracticeLanguage = "bsv"): PracticeGrader {
  const directory = practiceDirectoryFor(problemId, language);
  return Object.freeze({
    top: directory.metadata.graderTop,
    adapter: directory.metadata.graderAdapter
        ? Object.freeze({
          name: directory.metadata.graderAdapter,
          content: readFileSync(join(directory.path, "grader", directory.metadata.graderAdapter), "utf-8"),
        })
      : undefined,
    trustedTestbench: Object.freeze({
      name: "TrustedTestbench.v",
      content: readFileSync(join(directory.path, "grader", "TrustedTestbench.v"), "utf-8"),
    }),
  });
}
