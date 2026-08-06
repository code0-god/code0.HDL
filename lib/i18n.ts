/**
 * Locale and language names, with no filesystem behind them. Kept apart from
 * lib/docs.ts because the nav is a client component: importing the loader there
 * drags `fs` into the browser bundle.
 */

export const LOCALES = ["en", "ko"] as const;
export type Locale = (typeof LOCALES)[number];

/** Prose falls back to this one; an example never needs a fallback. */
export const DEFAULT_LOCALE: Locale = "en";

/**
 * The reader's choice, for the pages that have no locale in their path — the
 * home page. A cookie rather than localStorage so the server renders that page
 * in the right language on the first paint instead of correcting it after.
 */
export const LOCALE_COOKIE = "locale";

/** Narrows anything — a cookie value, a route segment — to a known locale. */
export function asLocale(value: string | undefined | null): Locale | null {
  return (LOCALES as readonly string[]).includes(value ?? "") ? (value as Locale) : null;
}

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

/**
 * English needs entries only where the slug does not already read as a title;
 * Korean needs one per chapter. Terms follow the table in STYLE-ko.md.
 */
const TOPIC_LABEL: Record<Locale, Record<string, string>> = {
  en: {
    "basic-syntax": "Basic syntax",
    module: "Module",
    testbench: "Testbench",
    waveform: "Waveform",
  },
  ko: {
    "basic-syntax": "기본 문법",
    module: "모듈",
    testbench: "테스트벤치",
    waveform: "파형",
    introduction: "소개",
    "lexical-elements": "어휘 요소",
    packages: "패키지",
    types: "타입",
    "modules-and-interfaces": "모듈과 인터페이스",
    "user-defined-types": "사용자 정의 타입",
  },
};

/**
 * Falls back through English to the slug, so a BSV chapter following the
 * reference guide shows a readable name the moment its directory exists rather
 * than waiting on an entry in this table — half-translated and readable rather
 * than blank, the same rule the prose fallback follows.
 */
export function topicLabel(topic: string, locale: Locale = DEFAULT_LOCALE): string {
  return (
    TOPIC_LABEL[locale]?.[topic] ??
    TOPIC_LABEL[DEFAULT_LOCALE][topic] ??
    topic.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase())
  );
}

/**
 * The chrome around the prose: the header, the footer, the home page and the
 * notes the layouts attach to a document. Long-form copy is not here — the
 * operational pages are MDX on disk, next to the docs they sit beside.
 *
 * Spelled out as an interface rather than an index signature so a string added
 * for one locale and forgotten in the other fails typecheck instead of
 * rendering as `undefined` on the page that forgot it.
 */
export interface UiStrings {
  skipToContent: string;
  hdls: string;
  darkMode: string;
  language: string;
  localeScope: string;
  chapters: string;

  homeTitle: string;
  homeLead: string;
  homeStart: string;
  homeBrowse: string;
  homeLanguagesHeading: string;
  homeLanguagesLead: string;
  homeChaptersLink: string;
  homeNature: string;
  homeAboutLink: string;

  demoRun: string;
  demoReset: string;
  demoOpenLab: string;
  demoOutput: string;
  demoWaveform: string;
  demoEditHint: string;
  demoNoWaveform: string;
  demoStatusReady: string;
  demoStatusRunning: string;
  demoStatusPassed: string;
  demoStatusFailed: string;

  footerTagline: string;
  footerExecution: string;

  footerAbout: string;
  footerSource: string;
  footerLicenses: string;
  footerPrivacy: string;
  footerTerms: string;
  footerUnofficial: string;
  footerLinksLabel: string;
  footerCopyright: string;

  siteUpdated: string;
  siteEffective: string;

  sourceNoteHeading: string;
  sourceNoteFollowsBefore: string;
  sourceNoteFollowsAfter: string;
  sourceNoteAdaptedBefore: string;
  sourceNoteAdaptedAfter: string;
  sourceNoteQuotedBefore: string;
  sourceNoteQuotedAfter: string;
  sourceNoteSection: string;
  sourceNoteLicenceBefore: string;
  sourceNoteLicenceAfter: string;
}

export const UI: Record<Locale, UiStrings> = {
  en: {
    skipToContent: "Skip to content",
    hdls: "HDLs",
    darkMode: "Dark mode",
    language: "Language",
    localeScope: "Applies to the docs.",
    chapters: "Chapters",

    homeTitle: "Read HDL, change it, run it",
    homeLead:
      "The syntax and hardware behaviour of Verilog, Bluespec SystemVerilog and Chisel, learned from small examples. Edit one and the compiler output and the waveform follow.",
    homeStart: "Start with BSV",
    homeBrowse: "Browse the documentation",
    homeLanguagesHeading: "Documentation by language",
    homeLanguagesLead:
      "Each language has its own chapters. The differences visible in the counter above run through the rest of the syntax.",
    homeChaptersLink: "All chapters",
    homeNature: "An independent, open-source educational project.",
    homeAboutLink: "About the project",

    demoRun: "Run",
    demoReset: "Reset",
    demoOpenLab: "Open in the lab",
    demoOutput: "output",
    demoWaveform: "waveform",
    demoEditHint: "Click the code to edit it, then run.",
    demoNoWaveform: "This run produced no waveform.",
    demoStatusReady: "ready",
    demoStatusRunning: "running",
    demoStatusPassed: "passed",
    demoStatusFailed: "failed",

    footerTagline:
      "Learning documentation for Verilog · Bluespec SystemVerilog · Chisel",
    footerExecution: "Examples run in a self-hosted Piston sandbox.",

    footerAbout: "About",
    footerSource: "Source",
    footerLicenses: "Licenses & notices",
    footerPrivacy: "Privacy",
    footerTerms: "Terms",
    footerUnofficial:
      "This site is not affiliated with Bluespec, Inc., and is not Bluespec's official documentation or support site.",
    footerLinksLabel: "Site",
    footerCopyright: "code0.HDL contributors",

    siteUpdated: "Last updated",
    siteEffective: "Effective",

    sourceNoteHeading: "Reference",
    sourceNoteFollowsBefore: "This page follows the subject order of the ",
    sourceNoteFollowsAfter:
      ". Its explanation and runnable examples were written for code0.HDL.",
    sourceNoteAdaptedBefore: "Parts of this page are adapted from the ",
    sourceNoteAdaptedAfter: ", reformatted and annotated for code0.HDL.",
    sourceNoteQuotedBefore: "Parts of this page are quoted from the ",
    sourceNoteQuotedAfter: ".",
    sourceNoteSection: "§",
    sourceNoteLicenceBefore: "The original copyright and licence are listed under ",
    sourceNoteLicenceAfter: ".",
  },
  ko: {
    skipToContent: "본문으로 건너뛰기",
    hdls: "HDLs",
    darkMode: "다크 모드",
    language: "언어",
    localeScope: "문서에 적용된다.",
    chapters: "장",

    homeTitle: "HDL을 읽고, 바꾸고, 실행한다",
    homeLead:
      "Verilog, Bluespec SystemVerilog, Chisel의 문법과 하드웨어 동작을 작은 예제로 익힌다. 코드를 수정하면 컴파일 출력과 파형이 따라 바뀐다.",
    homeStart: "BSV로 시작",
    homeBrowse: "문서 둘러보기",
    homeLanguagesHeading: "언어별 문서",
    homeLanguagesLead:
      "세 언어를 각각 별도의 장으로 다룬다. 위 카운터에서 드러난 표현의 차이가 문법 전반에서 이어진다.",
    homeChaptersLink: "전체 장",
    homeNature: "독립적인 오픈소스 교육 프로젝트다.",
    homeAboutLink: "프로젝트 소개",

    demoRun: "실행",
    demoReset: "초기화",
    demoOpenLab: "전체 화면에서 열기",
    demoOutput: "출력",
    demoWaveform: "파형",
    demoEditHint: "코드를 눌러 수정한 뒤 실행한다.",
    demoNoWaveform: "이번 실행은 파형을 만들지 않았다.",
    demoStatusReady: "준비됨",
    demoStatusRunning: "실행 중",
    demoStatusPassed: "성공",
    demoStatusFailed: "실패",

    footerTagline:
      "Verilog · Bluespec SystemVerilog · Chisel 학습 문서",
    footerExecution: "예제는 자체 호스팅한 Piston 샌드박스에서 실행된다.",

    footerAbout: "소개",
    footerSource: "소스",
    footerLicenses: "라이선스 및 고지",
    footerPrivacy: "개인정보처리방침",
    footerTerms: "이용 조건",
    footerUnofficial:
      "이 사이트는 Bluespec, Inc.와 제휴하지 않았고, Bluespec의 공식 문서 또는 지원 사이트도 아니다.",
    footerLinksLabel: "사이트",
    footerCopyright: "code0.HDL contributors",

    siteUpdated: "최종 수정",
    siteEffective: "시행일",

    sourceNoteHeading: "참고 자료",
    sourceNoteFollowsBefore: "이 문서는 ",
    sourceNoteFollowsAfter:
      "의 주제 순서를 참고한다. 설명과 실행 예제는 code0.HDL을 위해 작성한다.",
    sourceNoteAdaptedBefore: "이 문서의 일부는 ",
    sourceNoteAdaptedAfter: "을 바탕으로 재구성하고 해설을 덧붙인 것이다.",
    sourceNoteQuotedBefore: "이 문서의 일부는 ",
    sourceNoteQuotedAfter: "에서 직접 인용했다.",
    sourceNoteSection: "제",
    sourceNoteLicenceBefore: "원 자료의 저작권과 라이선스는 ",
    sourceNoteLicenceAfter: " 페이지에 적혀 있다.",
  },
};

/** One line per language on the home page's navigation cards. */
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

/**
 * The operational pages — about, licences, privacy, terms. Their bodies are
 * MDX on disk; this is only the routing table and the labels around them.
 */
export const SITE_PAGES = ["about", "licenses", "privacy", "terms"] as const;
export type SitePage = (typeof SITE_PAGES)[number];

export function asSitePage(value: string | undefined | null): SitePage | null {
  return (SITE_PAGES as readonly string[]).includes(value ?? "")
    ? (value as SitePage)
    : null;
}
