/**
 * Locale and language names, with no filesystem behind them. Kept apart from
 * lib/docs.ts because the nav is a client component: importing the loader there
 * drags `fs` into the browser bundle.
 */

export const LOCALES = ["en", "ko"] as const;
export type Locale = (typeof LOCALES)[number];

/** Prose falls back to this one; an example never needs a fallback. */
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_LABEL: Record<Locale, string> = {
  en: "English",
  ko: "한국어",
};

export const LANGUAGES = ["verilog", "bsv", "chisel"] as const;
export type Language = (typeof LANGUAGES)[number];

export const LANGUAGE_LABEL: Record<Language, string> = {
  verilog: "Verilog",
  bsv: "BSV",
  chisel: "Chisel",
};

const TOPIC_LABEL: Record<string, string> = {
  "basic-syntax": "Basic syntax",
  module: "Module",
  testbench: "Testbench",
  waveform: "Waveform",
};

/**
 * Falls back to the slug, so a BSV chapter following the reference guide shows a
 * readable name the moment its directory exists rather than waiting on an entry
 * in this table.
 */
export function topicLabel(topic: string): string {
  return (
    TOPIC_LABEL[topic] ?? topic.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase())
  );
}
