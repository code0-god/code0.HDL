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
  hdlSelector: string;
  darkMode: string;
  theme: string;
  language: string;
  localeScope: string;
  siteNavigation: string;
  practice: string;
  search: string;
  chapters: string;
  chapterNavigation: string;
  /** Under a chapter title: a jump to the first runnable example. */
  docsFirstExample: string;
  previousChapter: string;
  nextChapter: string;

  homeTitle: string;
  homeLead: string;
  homeStart: string;
  homeFundamentals: string;
  homePathHeading: string;
  homePathLead: string;
  homeLearnLink: string;
  homePracticeLink: string;
  homeChaptersLink: string;
  homeDemoLanguages: string;
  homeDemoChoose: string;
  homeDemoShared: string;
  homeDemoCaveat: string;

  /** The language choosers and the per-course overview. */
  chooseLearnTitle: string;
  chooseLearnLead: string;
  choosePracticeTitle: string;
  choosePracticeLead: string;
  courseLabel: string;
  courseOutcomes: string;
  coursePrerequisites: string;
  courseChapters: string;
  courseStart: string;
  coursePractice: string;
  courseFundamentals: string;
  courseChapterProblems: (count: number) => string;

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
    hdlSelector: "Hardware language",
    darkMode: "Dark mode",
    theme: "Theme",
    language: "Language",
    localeScope: "Applies across this site.",
    siteNavigation: "Site navigation",
    practice: "Practice",
    search: "Search",
    chapters: "Chapters",
    chapterNavigation: "Chapter navigation",
    docsFirstExample: "Jump to the first runnable example",
    previousChapter: "Previous chapter",
    nextChapter: "Next chapter",

    homeTitle: "Build circuits in code.\nUnderstand them through waveforms.",
    homeLead:
      "Learn hardware with BSV, Verilog, and Chisel. Choose a language, build circuits, run them, and test your designs.",
    homeStart: "Choose a language",
    homeFundamentals: "Explore the fundamentals",
    homePathHeading: "Three courses, one site",
    homePathLead:
      "Start with any of them. Each course runs from its first module to applied work in one language, with the same loop: read a chapter, run its example, then solve a problem that checks the idea.",
    homeLearnLink: "Learn",
    homePracticeLink: "Practice",
    homeChaptersLink: "View the course",
    homeDemoLanguages: "Counter language",
    homeDemoChoose: "Choose a language to see the same counter written in it.",
    homeDemoShared:
      "Shared behaviour: a 2-bit counter, reset to 0, adds 1 on every clock edge and wraps 0, 1, 2, 3, 0. The new value is observed after the edge that wrote it.",
    homeDemoCaveat: "The three runs print the same sequence. That does not make their internal structure or language semantics the same.",

    chooseLearnTitle: "Choose a language to learn",
    chooseLearnLead: "Three independent courses. Each one takes you from a first module to applied work without requiring another HDL.",
    choosePracticeTitle: "Choose a language to practice",
    choosePracticeLead: "Problems follow each course's chapters. Your drafts and solved problems stay in this browser.",
    courseLabel: "Course",
    courseOutcomes: "What you build",
    coursePrerequisites: "Before you start",
    courseChapters: "Chapters",
    courseStart: "Start the first chapter",
    coursePractice: "Open the Practice index",
    courseFundamentals: "Hardware fundamentals",
    courseChapterProblems: (count) => (count === 1 ? "1 problem" : `${count} problems`),

    demoRun: "Run",
    demoReset: "Reset",
    demoOpenLab: "Open in the lab",
    demoOutput: "output",
    demoWaveform: "waveform",
    demoResults: "Counter result",
    demoEditHint: "click to edit",
    demoNoWaveform: "This run produced no waveform.",
    demoStatusPreview: "behaviour preview",
    demoStatusRunning: "running",
    demoStatusPassed: "passed",
    demoStatusFailed: "failed — edit the code and run again",

    footerTagline:
      "Learn BSV, Verilog, and Chisel through connected documentation, runnable examples, and focused practice.",
    footerExecution: "Verilog runs in your browser. Server execution uses a self-hosted Piston sandbox.",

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
    hdlSelector: "하드웨어 언어",
    darkMode: "다크 모드",
    theme: "테마",
    language: "언어",
    localeScope: "사이트 전체에 적용됩니다.",
    siteNavigation: "사이트 탐색",
    practice: "실습",
    search: "검색",
    chapters: "장",
    chapterNavigation: "장 탐색",
    docsFirstExample: "첫 실행 예제로 바로 가기",
    previousChapter: "이전 장",
    nextChapter: "다음 장",

    homeTitle: "코드로 회로를 만들고,\n파형으로 이해하세요.",
    homeLead: "BSV, Verilog, Chisel. 원하는 언어로 회로를 만들고, 실행하고, 검증하며 하드웨어를\u00a0배웁니다.",
    homeStart: "학습 언어 선택",
    homeFundamentals: "공통 기초 보기",
    homePathHeading: "세 개의 학습 과정",
    homePathLead:
      "어느 언어부터 시작해도 됩니다. 각 과정은 첫 모듈부터 응용까지 한 언어로 완결하며, 장을 읽고 예제를 실행한\u00a0뒤 개념을 확인하는 문제를 푸는 순서는 같습니다.",
    homeLearnLink: "학습",
    homePracticeLink: "실습",
    homeChaptersLink: "과정 보기",
    homeDemoLanguages: "카운터 언어",
    homeDemoChoose: "언어를 선택하면 같은 카운터를 그 언어로 작성한 코드를 봅니다.",
    homeDemoShared:
      "공통 동작: 2비트 카운터가 리셋 뒤 0에서 시작해 클록 에지마다 1씩 더하며 0, 1, 2, 3, 0으로 순환합니다. 새 값은 레지스터를 갱신한 클록 에지 직후에 관찰됩니다.",
    homeDemoCaveat: "세 언어의 실행 결과는 같은 수열을 출력합니다. 내부 구조나 언어 의미까지 같다는 뜻은 아닙니다.",

    chooseLearnTitle: "학습 언어 선택",
    chooseLearnLead: "세 개의 독립된 과정입니다. 어느 과정이든 다른 HDL을 먼저 배우지 않고 첫 모듈부터 응용까지 진행합니다.",
    choosePracticeTitle: "실습 언어 선택",
    choosePracticeLead: "문제는 각 과정의 장 순서를 따릅니다. 작성 중인 코드와 완료한 문제는 이 브라우저에 저장됩니다.",
    courseLabel: "과정",
    courseOutcomes: "만드는 것",
    coursePrerequisites: "준비 개념",
    courseChapters: "장 목록",
    courseStart: "첫 장 시작",
    coursePractice: "실습 문제 보기",
    courseFundamentals: "하드웨어 기초",
    courseChapterProblems: (count) => `문제 ${count}개`,

    demoRun: "실행",
    demoReset: "초기화",
    demoOpenLab: "전체 화면에서 열기",
    demoOutput: "출력",
    demoWaveform: "파형",
    demoResults: "카운터 결과",
    demoEditHint: "눌러서 수정",
    demoNoWaveform: "이번 실행에서는 파형이 생성되지 않았습니다.",
    demoStatusPreview: "동작 미리보기",
    demoStatusRunning: "실행 중",
    demoStatusPassed: "성공",
    demoStatusFailed: "실행 실패 — 코드를 고친 뒤 다시 실행",

    footerTagline:
      "문서와 실행 예제, 실습 문제를 이어서 BSV, Verilog, Chisel을 배웁니다.",
    footerExecution: "Verilog는 브라우저에서 실행합니다. 서버 실행에는 자체 호스팅한 Piston 샌드박스를 사용합니다.",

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

