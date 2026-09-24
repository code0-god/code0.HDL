import type { Locale } from "./i18n";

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
  chapterNavigation: string;
  previousChapter: string;
  nextChapter: string;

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
    chapterNavigation: "Chapter navigation",
    previousChapter: "Previous chapter",
    nextChapter: "Next chapter",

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
    chapterNavigation: "장 탐색",
    previousChapter: "이전 장",
    nextChapter: "다음 장",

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

