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
  homeFeaturesHeading: string;
  homeLanguagesHeading: string;
  homeNature: string;

  footerTagline: string;
  footerExecutionTerm: string;
  footerExecutionBefore: string;
  footerExecutionAfter: string;
  footerExamplesTerm: string;
  footerExamples: string;
  footerLanguagesTerm: string;
  footerLanguages: string;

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

    homeTitle: "HDL syntax you can run",
    homeLead:
      "The syntax and core concepts of Verilog, Bluespec SystemVerilog and Chisel. Every example runs directly from the documentation, with output and waveform alongside it.",
    homeFeaturesHeading: "Key features",
    homeLanguagesHeading: "Documentation by language",
    homeNature:
      "code0.HDL is an independent open-source educational project. It is not the official documentation site of any language or tool vendor.",

    footerTagline:
      "Verilog, Bluespec SystemVerilog and Chisel, learned through documentation and runnable examples.",
    footerExecutionTerm: "Execution",
    footerExecutionBefore: "Every execution request is routed through ",
    footerExecutionAfter: " to a self-hosted Piston container.",
    footerExamplesTerm: "Verification",
    footerExamples: "Every example is checked in a real execution environment on each push.",
    footerLanguagesTerm: "Documentation",
    footerLanguages: "Available in English and Korean; both share the same example code.",

    footerAbout: "About",
    footerSource: "Source",
    footerLicenses: "Licenses & notices",
    footerPrivacy: "Privacy",
    footerTerms: "Terms",
    footerUnofficial:
      "code0.HDL is not affiliated with Bluespec, Inc. and is not an official documentation or support site.",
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

    homeTitle: "실행하며 배우는 HDL 문법",
    homeLead:
      "Verilog, Bluespec SystemVerilog, Chisel의 문법과 주요 개념을 설명한다. 각 예제는 문서에서 바로 실행할 수 있고, 출력과 파형도 함께 확인할 수 있다.",
    homeFeaturesHeading: "주요 특징",
    homeLanguagesHeading: "언어별 문서",
    homeNature:
      "code0.HDL은 독립적인 오픈소스 교육 프로젝트이며, 각 언어와 도구 제공사의 공식 문서 사이트가 아니다.",

    footerTagline:
      "Verilog, Bluespec SystemVerilog, Chisel을 문서와 실행 예제로 익힌다.",
    footerExecutionTerm: "실행",
    footerExecutionBefore: "모든 실행 요청은 ",
    footerExecutionAfter: "를 통해 자체 호스팅한 Piston 컨테이너로 전달된다.",
    footerExamplesTerm: "검증",
    footerExamples: "모든 예제는 변경사항을 푸시할 때마다 실제 실행 환경에서 검증된다.",
    footerLanguagesTerm: "문서",
    footerLanguages: "본문은 영어와 한국어로 제공하며, 두 문서는 같은 예제 코드를 공유한다.",

    footerAbout: "소개",
    footerSource: "소스",
    footerLicenses: "라이선스 및 고지",
    footerPrivacy: "개인정보처리방침",
    footerTerms: "이용 조건",
    footerUnofficial:
      "code0.HDL은 Bluespec, Inc.와 제휴하지 않았으며 공식 문서나 공식 지원 사이트가 아니다.",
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
    sourceNoteSection: "제",
    sourceNoteLicenceBefore: "원 자료의 저작권과 라이선스는 ",
    sourceNoteLicenceAfter: " 페이지에 적혀 있다.",
  },
};

/**
 * The home page's short list of what the docs actually do. Structured rather
 * than flattened into UiStrings: it is a list, and the page renders it as one.
 */
export interface HomeFeature {
  term: string;
  body: string;
}

export const HOME_FEATURES: Record<Locale, HomeFeature[]> = {
  en: [
    {
      term: "Run from the documentation",
      body: "Compile and run each chapter's example directly on the page you are reading.",
    },
    {
      term: "Output and waveforms",
      body: "Simulation output appears in a terminal, and a design that produces a VCD is shown as a waveform.",
    },
    {
      term: "Verified in CI",
      body: "Every example is checked in a real execution environment on each push. An example that fails to run fails the build.",
    },
    {
      term: "English and Korean",
      body: "The text is written per language, and both versions share the same example code.",
    },
  ],
  ko: [
    {
      term: "문서에서 바로 실행",
      body: "각 장의 예제를 페이지에서 바로 컴파일하고 실행할 수 있다.",
    },
    {
      term: "출력과 파형 확인",
      body: "시뮬레이션 출력은 터미널에 표시되고, VCD가 생성되면 파형으로 시각화된다.",
    },
    {
      term: "CI로 검증",
      body: "변경사항을 푸시할 때마다 모든 예제를 실제 실행 환경에서 검증한다. 실행에 실패하면 빌드도 실패한다.",
    },
    {
      term: "영어·한국어 문서",
      body: "본문은 언어별로 작성하며, 영어와 한국어 문서는 같은 예제 코드를 공유한다.",
    },
  ],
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
