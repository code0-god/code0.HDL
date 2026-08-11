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
export const LOCALE_CHANGE_EVENT = "code0hdl:locale";
export type LocaleChangeDetail = Readonly<{
  locale: Locale;
}>;

declare global {
  interface WindowEventMap {
    "code0hdl:locale": CustomEvent<LocaleChangeDetail>;
  }
}

/** Narrows anything — a cookie value, a route segment — to a known locale. */
export function asLocale(value: string | undefined | null): Locale | null {
  return (LOCALES as readonly string[]).includes(value ?? "") ? (value as Locale) : null;
}

export const LOCALE_LABEL: Record<Locale, string> = {
  en: "English",
  ko: "한국어",
};

export const LANGUAGES = ["bsv", "verilog", "chisel"] as const;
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
    "lexical-elements": "Lexical Elements",
    "modules-and-interfaces": "Modules and Interfaces",
    "static-and-dynamic-semantics": "Static and Dynamic Semantics",
    "user-defined-types": "User-Defined Types",
    "typeclasses-and-provisos": "Typeclasses and Provisos",
    "variable-declarations-and-statements": "Variable Declarations and Statements",
    expressions: "Expressions",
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
    "static-and-dynamic-semantics": "정적·동적 의미론",
    "user-defined-types": "사용자 정의 타입",
    "typeclasses-and-provisos": "타입클래스와 proviso",
    "variable-declarations-and-statements": "변수 선언과 문장",
    expressions: "식",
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

export type HomePathStep = Readonly<{
  title: string;
  description: string;
  learnTopic: string;
  practiceId?: string;
}>;

export const HOME_PATH: Record<Locale, readonly HomePathStep[]> = {
  en: [
    {
      title: "First Steps",
      description: "See how rules turn a clock into clear state changes.",
      learnTopic: "introduction",
      practiceId: "first-steps/intro-counter",
    },
    {
      title: "Types",
      description: "Choose widths and numeric types that match the hardware you mean.",
      learnTopic: "types",
      practiceId: "types/narrowing",
    },
    {
      title: "Modules and Interfaces",
      description: "Connect stateful modules through explicit methods and contracts.",
      learnTopic: "modules-and-interfaces",
      practiceId: "modules-and-interfaces/value-method",
    },
    {
      title: "Scheduling",
      description: "Understand how method readiness controls whether calling rules can run.",
      learnTopic: "modules-and-interfaces",
      practiceId: "scheduling/implicit-condition",
    },
    {
      title: "Rules",
      description: "Describe atomic actions and the conditions that let them fire.",
      learnTopic: "static-and-dynamic-semantics",
      practiceId: "rules/atomic-update",
    },
    {
      title: "Data Types",
      description: "Model hardware states directly with structs and tagged unions.",
      learnTopic: "user-defined-types",
      practiceId: "data-types/tagged-union",
    },
  ],
  ko: [
    {
      title: "첫걸음",
      description: "규칙이 클록에 맞춰 상태를 바꾸는 과정을 살펴봅니다.",
      learnTopic: "introduction",
      practiceId: "first-steps/intro-counter",
    },
    {
      title: "타입",
      description: "의도한 하드웨어에 맞는 비트 폭과 수 타입을 고릅니다.",
      learnTopic: "types",
      practiceId: "types/narrowing",
    },
    {
      title: "모듈과 인터페이스",
      description: "명확한 메서드와 계약으로 상태가 있는 모듈을 연결합니다.",
      learnTopic: "modules-and-interfaces",
      practiceId: "modules-and-interfaces/value-method",
    },
    {
      title: "스케줄링",
      description: "메서드 준비 조건이 호출 규칙의 실행 여부를 정하는 방식을 이해합니다.",
      learnTopic: "modules-and-interfaces",
      practiceId: "scheduling/implicit-condition",
    },
    {
      title: "규칙",
      description: "원자적으로 실행할 동작과 실행 조건을 작성합니다.",
      learnTopic: "static-and-dynamic-semantics",
      practiceId: "rules/atomic-update",
    },
    {
      title: "데이터 타입",
        description: "구조체와 tagged union으로 하드웨어 상태를 직접 표현합니다.",
      learnTopic: "user-defined-types",
      practiceId: "data-types/tagged-union",
    },
  ],
};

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
  learn: string;
  hdls: string;
  darkMode: string;
  theme: string;
  language: string;
  localeScope: string;
  siteNavigation: string;
  practice: string;
  chapters: string;

  homeTitle: string;
  homeLead: string;
  homeStart: string;
  homePathHeading: string;
  homePathLead: string;
  homeLearnLink: string;
  homePracticeLink: string;
  homeReferencesHeading: string;
  homeReferencesLead: string;
  homeReferenceSuffix: string;
  homeChaptersLink: string;

  demoRun: string;
  demoReset: string;
  demoOpenLab: string;
  demoOutput: string;
  demoWaveform: string;
  demoResults: string;
  demoEditHint: string;
  demoNoWaveform: string;
  demoStatusPreview: string;
  demoStatusRunning: string;
  demoStatusPassed: string;
  demoStatusFailed: string;

  footerTagline: string;
  footerExecution: string;

  footerAbout: string;
  footerLicenses: string;
  footerPrivacy: string;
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
    learn: "Learn",
    hdls: "HDLs",
    darkMode: "Dark mode",
    theme: "Theme",
    language: "Language",
    localeScope: "Applies across this site.",
    siteNavigation: "Site navigation",
    practice: "Practice",
    chapters: "Chapters",

    homeTitle: "Learn BSV, run it, solve it.",
    homeLead:
      "Start with a small Bluespec design. Read how it works, run the counter, then use focused problems to make the ideas stick.",
    homeStart: "Learn BSV",
    homePathHeading: "A path through BSV",
    homePathLead: "Follow the concepts in order, moving between explanations and small programs.",
    homeLearnLink: "Learn",
    homePracticeLink: "Practice",
    homeReferencesHeading: "Other HDL references",
    homeReferencesLead: "Need to read an existing design in another HDL? The earlier reference notes remain available.",
    homeReferenceSuffix: "reference",
    homeChaptersLink: "All chapters",

    demoRun: "Run",
    demoReset: "Reset",
    demoOpenLab: "Open in the lab",
    demoOutput: "output",
    demoWaveform: "waveform",
    demoResults: "Counter result",
    demoEditHint: "click to edit",
    demoNoWaveform: "This run produced no waveform.",
    demoStatusPreview: "example result",
    demoStatusRunning: "running",
    demoStatusPassed: "passed",
    demoStatusFailed: "failed — edit the code and run again",

    footerTagline:
      "Learn BSV through connected documentation, runnable examples, and focused practice.",
    footerExecution: "Examples run in a self-hosted Piston sandbox.",

    footerAbout: "About",
    footerLicenses: "Licenses & notices",
    footerPrivacy: "Privacy",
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
    learn: "학습",
    hdls: "HDLs",
    darkMode: "다크 모드",
    theme: "테마",
    language: "언어",
    localeScope: "사이트 전체에 적용된다.",
    siteNavigation: "사이트 탐색",
    practice: "실습",
    chapters: "장",

    homeTitle: "BSV를 배우고, 실행하고, 문제로 익힙니다.",
    homeLead: "작은 Bluespec 설계를 읽고 카운터를 실행한\u00a0뒤, 짧은\u00a0문제로 개념을 익힙니다.",
    homeStart: "BSV 학습 시작",
    homePathHeading: "BSV 학습 순서",
    homePathLead: "개념을 순서대로 살펴보고, 설명과 작은 프로그램을 오가며 익힙니다.",
    homeLearnLink: "학습",
    homePracticeLink: "실습",
    homeReferencesHeading: "다른 HDL 참고 문서",
    homeReferencesLead: "다른 HDL로 작성된 설계를 읽어야 할 때는 기존 참고 문서를 이용할 수 있습니다.",
    homeReferenceSuffix: "참고 문서",
    homeChaptersLink: "전체 장",

    demoRun: "실행",
    demoReset: "초기화",
    demoOpenLab: "전체 화면에서 열기",
    demoOutput: "출력",
    demoWaveform: "파형",
    demoResults: "카운터 결과",
    demoEditHint: "눌러서 수정",
    demoNoWaveform: "이번 실행은 파형을 만들지 않았다.",
    demoStatusPreview: "예시 결과",
    demoStatusRunning: "실행 중",
    demoStatusPassed: "성공",
    demoStatusFailed: "실행 실패 — 코드를 고친 뒤 다시 실행",

    footerTagline:
      "문서와 실행 예제, 실습 문제를 이어서 BSV를 배웁니다.",
    footerExecution: "예제는 자체 호스팅한 Piston 샌드박스에서 실행됩니다.",

    footerAbout: "소개",
    footerLicenses: "라이선스 및 고지",
    footerPrivacy: "개인정보처리방침",
    footerUnofficial:
      "이 사이트는 Bluespec,\u00a0Inc.와 제휴하지 않았으며, Bluespec\u2060의 공식 문서나 지원 사이트가 아닙니다.",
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

export { LANGUAGE_BLURB } from "./i18n-pages.ts";
