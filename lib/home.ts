import { existsSync, readFileSync, readdirSync } from "fs";
import { join } from "path";
import { parse } from "yaml";
import { z } from "zod";
import type { LabFile } from "@/lib/lab/runtimes";

/**
 * The home page's demo: one circuit written three ways. Server only — the page
 * reads this and hands the client plain data.
 *
 * Separate from lib/docs.ts on purpose. A chapter's examples each answer a
 * different question; these three answer the same one in different languages,
 * and comparing them is the whole point.
 */
export const HOME_DIR = join(process.cwd(), "content", "home");

const DemoLanguageSchema = z.object({
  id: z.string().min(1),
  /** The file the editor shows. The rest ride along for the toolchain. */
  editable: z.string().min(1),
  command: z.string().min(1),
  files: z.array(z.string().min(1)).min(1),
  /** Full scope.name paths the waveform shows, in order. */
  signals: z.array(z.string().min(1)).min(1),
});

const DemoSchema = z.object({
  languages: z.array(DemoLanguageSchema).min(1),
});

/** What one language tab needs, with its sources already read off disk. */
export interface HomeDemoLanguage {
  id: string;
  editable: string;
  command: string;
  files: LabFile[];
  signals: string[];
  /** stdout from the last generator run, VCD block already split off. */
  stdout: string;
  /** base64 VCD from the last generator run, or null if it produced none. */
  vcd: string | null;
}

const PreviewSchema = z.record(
  z.string(),
  z.object({ stdout: z.string(), vcd: z.string().nullable() })
);

function readDemoFile(id: string, name: string): string {
  return readFileSync(join(HOME_DIR, id, name), "utf-8");
}

/**
 * Reads the three languages and the preview each of them last produced.
 *
 * A missing preview.json is not fatal: the tab renders its code with an empty
 * terminal, and pressing Run fills it. A generator that has never been run
 * should not take the home page down.
 */
export function readHomeDemo(): HomeDemoLanguage[] {
  const demoPath = join(HOME_DIR, "demo.yaml");
  const parsed = DemoSchema.safeParse(parse(readFileSync(demoPath, "utf-8")));
  if (!parsed.success) {
    throw new Error(`${demoPath} is not a valid demo\n${z.prettifyError(parsed.error)}`);
  }

  const previewPath = join(HOME_DIR, "preview.json");
  let preview: z.infer<typeof PreviewSchema> = {};
  if (existsSync(previewPath)) {
    const read = PreviewSchema.safeParse(JSON.parse(readFileSync(previewPath, "utf-8")));
    if (!read.success) {
      throw new Error(`${previewPath} is not valid\n${z.prettifyError(read.error)}`);
    }
    preview = read.data;
  }

  return parsed.data.languages.map((language) => ({
    ...language,
    files: language.files.map((name) => ({
      name,
      content: readDemoFile(language.id, name),
    })),
    stdout: preview[language.id]?.stdout ?? "",
    vcd: preview[language.id]?.vcd ?? null,
  }));
}

/** The generator writes this; the loader above reads it. */
export function demoLanguageIds(): string[] {
  return readdirSync(HOME_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);
}
