import type { Language } from "./i18n";

/** The single learner file each language edits; also the file a Practice Run sends. */
export const STARTER_FILE = {
  bsv: "Main.bsv",
  verilog: "Main.v",
  chisel: "Main.scala",
} as const satisfies Record<Language, string>;
export type StarterFileName = (typeof STARTER_FILE)[Language];

/**
 * BSV problems keep their bare `<chapter>/<slug>` key so browsers that already
 * hold BSV progress and drafts keep them; every later language is namespaced.
 */
export function practiceStorageId(language: Language, id: string): string {
  return language === "bsv" ? id : `${language}:${id}`;
}
