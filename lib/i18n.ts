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
      "Verilog, Bluespec SystemVerilog and Chisel, with every example executing in a sandbox on the page you read it on — output and waveform included.",
    homeFeaturesHeading: "How the docs work",
    homeLanguagesHeading: "Languages",
    homeNature:
      "An open-source educational project, written independently. It is not a vendor documentation site.",

    footerTagline:
      "HDL syntax you can run. Verilog, Bluespec SystemVerilog and Chisel, with every example executing in a sandbox on the page you read it on.",
    footerExecutionTerm: "Execution",
    footerExecutionBefore: "A self-hosted Piston container, reached only through ",
    footerExecutionAfter: ".",
    footerExamplesTerm: "Examples",
    footerExamples: "Run against a live backend in CI on every push.",
    footerLanguagesTerm: "Languages",
    footerLanguages: "Prose in English and 한국어. The example is shared, not translated.",

    footerAbout: "About",
    footerSource: "Source",
    footerLicenses: "Licenses & notices",
    footerPrivacy: "Privacy",
    footerTerms: "Terms",
    footerUnofficial:
      "An independent, unofficial educational project. Not affiliated with or endorsed by Bluespec, Inc.",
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

    homeTitle: "읽으면서 실행하는 HDL 문법",
    homeLead:
      "Verilog, Bluespec SystemVerilog, Chisel을 다룬다. 예제는 모두 읽고 있는 페이지 안의 샌드박스에서 실행되며, 출력과 파형까지 함께 나온다.",
    homeFeaturesHeading: "문서의 구성",
    homeLanguagesHeading: "언어",
    homeNature:
      "독립적으로 작성하는 오픈소스 교육 프로젝트다. 벤더의 공식 문서 사이트가 아니다.",

    footerTagline:
      "읽으면서 실행하는 HDL 문법. Verilog, Bluespec SystemVerilog, Chisel의 예제가 모두 읽고 있는 페이지 안의 샌드박스에서 실행된다.",
    footerExecutionTerm: "실행",
    footerExecutionBefore: "자체 호스팅한 Piston 컨테이너에서 실행한다. 통로는 ",
    footerExecutionAfter: " 하나다.",
    footerExamplesTerm: "예제",
    footerExamples: "push마다 CI가 실제 백엔드에 대고 실행한다.",
    footerLanguagesTerm: "언어",
    footerLanguages: "산문은 영어와 한국어로 쓴다. 예제는 한 벌을 공유하며 번역하지 않는다.",

    footerAbout: "소개",
    footerSource: "소스",
    footerLicenses: "라이선스 및 고지",
    footerPrivacy: "개인정보처리방침",
    footerTerms: "이용 조건",
    footerUnofficial:
      "독립적으로 운영되는 비공식 교육 프로젝트이며 Bluespec, Inc.와 제휴하거나 공식적인 보증을 받은 사이트가 아니다.",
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
      term: "Runnable examples",
      body: "Every chapter carries an example that compiles and runs from the page you read it on.",
    },
    {
      term: "Output and waveform",
      body: "Simulation output comes back in a terminal, and a design that dumps VCD comes back as a waveform.",
    },
    {
      term: "Verified in CI",
      body: "Every example is executed against a live backend on each push, so a chapter whose example breaks fails the build.",
    },
    {
      term: "English and Korean",
      body: "The prose is written per language rather than machine-translated, and falls back to English where a chapter is not written yet.",
    },
    {
      term: "One shared example",
      body: "Both languages point at the same source file, so the two cannot drift into running different code.",
    },
  ],
  ko: [
    {
      term: "실행되는 예제",
      body: "장마다 예제가 하나씩 붙어 있고, 읽고 있는 페이지에서 그대로 컴파일하고 실행한다.",
    },
    {
      term: "출력과 파형",
      body: "시뮬레이션 출력은 터미널로 돌아오고, VCD를 남기는 설계는 파형으로 돌아온다.",
    },
    {
      term: "CI 검증",
      body: "push마다 모든 예제를 실제 백엔드에 대고 실행한다. 예제가 깨진 장은 빌드가 실패한다.",
    },
    {
      term: "영어와 한국어",
      body: "산문은 기계 번역이 아니라 언어별로 쓴다. 아직 쓰지 않은 장은 영어 원문을 보여준다.",
    },
    {
      term: "예제는 한 벌",
      body: "두 언어가 같은 소스 파일을 가리킨다. 서로 다른 코드를 실행하는 상태로 갈라지지 않는다.",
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
