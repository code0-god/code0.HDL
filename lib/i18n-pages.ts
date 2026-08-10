import type { Language, Locale } from "./i18n";

export const LANGUAGE_BLURB: Record<Locale, Record<Language, string>> = {
  en: {
    verilog: "RTL syntax and the shape of a simulation.",
    bsv: "Rules, types, modules and interfaces.",
    chisel: "Hardware generators written in Scala.",
  },
  ko: {
    verilog: "RTL 문법과 시뮬레이션의 흐름.",
    bsv: "rule, 타입, 모듈과 인터페이스.",
    chisel: "Scala로 작성하는 하드웨어 생성기.",
  },
};

export const SITE_PAGES = ["about", "licenses", "privacy", "terms"] as const;
export type SitePage = (typeof SITE_PAGES)[number];

export function asSitePage(value: string | undefined | null): SitePage | null {
  if (value === "about" || value === "licenses" || value === "privacy" || value === "terms") {
    return value;
  }
  return null;
}
