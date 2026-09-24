import type { Locale } from "@/lib/i18n";
import type { WaveformLabels } from "@/components/lab/WaveformView";

export type PracticeWorkspaceStrings = Readonly<{
  workspaceLabel: string;
  splitResizeLabel: string;
  workspaceResizeLabel: string;
  editorLabel: string;
  edited: string;
  run: string;
  runAgain: string;
  running: string;
  submit: string;
  submitting: string;
  reset: string;
  resetConfirmation: string;
  ready: string;
  passed: string;
  failed: string;
  runFailed: string;
  submitError: string;
  requestError: string;
  runSucceeded: string;
  runCompleted: string;
  tests: string;
  output: string;
  results: string;
  resultsResizeLabel: string;
  waveform: string;
  testsEmpty: string;
  noDiagnostics: string;
  outputEmpty: string;
  waveformEmpty: string;
  waveformUnsupported: string;
  terminalRunning: string;
  waveformLabels: WaveformLabels;
}>;

/**
 * One line per chapter that carries problems. The label is not here: a Practice
 * group is a chapter, so it takes the name the docs navigation already shows.
 */
export type PracticeGroupDescriptions = Readonly<Record<string, string>>;

type PracticeCopy = Readonly<{
  indexTitle: string;
  indexLead: string;
  openProblem: string;
  solved: string;
  continuePractice: string;
  inProgress: string;
  chapterJump: string;
  storageNote: string;
  groupDescriptions: PracticeGroupDescriptions;
  problemCount: (count: number) => string;
  practiceIndex: string;
  reviewConcept: string;
  previousProblem: string;
  nextProblem: string;
  relatedHeading: string;
  relatedIntro: string;
  railLabel: string;
  implementation: string;
  verification: string;
  workspace: PracticeWorkspaceStrings;
}>;

export const PRACTICE_COPY: Record<Locale, PracticeCopy> = {
  en: {
    indexTitle: "BSV Practice",
    indexLead: "Build fluency with short Bluespec problems. Edit the code, run it, then submit your solution.",
    openProblem: "Practice",
    solved: "Solved",
    continuePractice: "Continue",
    inProgress: "In progress",
    chapterJump: "Jump to a chapter",
    storageNote: "Your drafts and solved problems stay in this browser.",
    groupDescriptions: {
      introduction: "Start with registers, guarded rules, and visible state changes.",
      "lexical-elements": "Read literals, widths, and don't-care expressions precisely.",
      packages: "Expose useful behavior while keeping implementation details private.",
      types: "Work with bit widths, signed values, and polymorphism.",
      "modules-and-interfaces":
        "Define methods, then drive them from rules that update state atomically and stop when a method is not ready.",
      "static-and-dynamic-semantics":
        "Reason about atomic updates, rule conflicts, and ordered state transitions.",
      "user-defined-types": "Model states and requests with enums, structs, and tagged unions.",
      "typeclasses-and-provisos":
        "Implement overloaded behavior and state the type relationships it requires.",
      "variable-declarations-and-statements":
        "Use typed declarations, selections, loops, and overloaded literals.",
      expressions: "Compose values, execute ActionValue work, and install rule expressions.",
      "pattern-matching":
        "Bind nested data, refine matches with filters, and destructure tuples.",
      "finite-state-machines":
        "Sequence actions, control repetition, and observe FSM completion.",
      "important-primitives":
        "Split typed vectors, preserve FIFO order, and expose queue capacity.",
      "guiding-the-compiler-with-attributes":
        "Control RTL boundaries, port protocols, and rule schedules with checked attributes.",
      "embedding-rtl-in-bsv":
        "Consume imported RTL methods and parameters through a frozen BVI boundary.",
      "embedding-c-in-bsv":
        "Adapt packed values and widths for typed C simulation boundaries.",
    },
    problemCount: (count) => `${count} ${count === 1 ? "problem" : "problems"}`,
    practiceIndex: "Practice",
    reviewConcept: "Review this concept",
    previousProblem: "Previous problem",
    nextProblem: "Next problem",
    relatedHeading: "Practice this concept",
    relatedIntro: "Use this concept in a short BSV problem as your next step.",
    railLabel: "BSV problems",
    implementation: "Implementation",
    verification: "Verification",
    workspace: {
      workspaceLabel: "BSV Practice editor",
      splitResizeLabel: "Resize problem and editor widths",
      workspaceResizeLabel: "Resize Practice editor height",
      editorLabel: "BSV source editor",
      edited: "edited",
      run: "Run",
      runAgain: "Run again",
      running: "Running",
      submit: "Submit",
      submitting: "Checking",
      reset: "Reset",
      resetConfirmation: "Reset your changes to the starter code?",
      ready: "Ready",
      passed: "Passed",
      failed: "Failed",
      runFailed: "Run failed",
      submitError: "We could not read the result. Submit your solution again.",
      requestError: "We could not check your solution. Check your connection and try again.",
      runSucceeded: "Run complete",
      runCompleted: "The run finished without output.",
      tests: "Tests",
      output: "Output",
      results: "Results",
      resultsResizeLabel: "Resize Results height",
      waveform: "Waveform",
      testsEmpty: "Submit your solution to check it.",
      noDiagnostics: "No additional details were returned.",
      outputEmpty: "Run Main.bsv to see compiler and simulation output.",
      waveformEmpty: "Run Main.bsv to generate its waveform.",
      waveformUnsupported: "This problem does not produce a waveform.",
      terminalRunning: "running…",
      waveformLabels: {
        signalCount: "{count} signals",
        internal: "internal {count}",
        internalTitle: "Signals generated by bsc/firtool",
        hex: "hex",
        dec: "dec",
        zoomIn: "Zoom in",
        zoomOut: "Zoom out",
        unreadable: "The waveform could not be read.",
        noVisibleSignals: "No visible signals. Show internal signals to inspect generated traces.",
      },
    },
  },
  ko: {
    indexTitle: "BSV 실습",
    indexLead: "짧은 Bluespec 문제로 핵심 개념을 익혀\u00a0보세요. 코드를 수정하고 실행한\u00a0다음 풀이를\u00a0제출할\u00a0수\u00a0있습니다.",
    openProblem: "실습",
    solved: "완료",
    continuePractice: "이어서 풀기",
    inProgress: "진행 중",
    chapterJump: "장 바로가기",
    storageNote: "작성 중인 코드와 완료한 문제는 이 브라우저에 저장됩니다.",
    groupDescriptions: {
      introduction: "레지스터, guard가 있는 rule, 눈에 보이는 상태 변화부터 시작합니다.",
      "lexical-elements": "literal, 비트 폭, don't-care 식을 정확히 읽습니다.",
      packages: "구현 세부 사항은 감추고 필요한 동작만 공개합니다.",
      types: "비트 폭, 부호, 다형성을 다룹니다.",
      "modules-and-interfaces":
        "method를 정의하고, 그 method를 호출하는 rule이 상태를 원자적으로 바꾸거나 준비되지 않으면 멈추도록 만듭니다.",
      "static-and-dynamic-semantics":
        "원자적 갱신, rule 충돌, 순서가 있는 상태 전이를 다룹니다.",
      "user-defined-types": "enum, struct, tagged union으로 상태와 요청을 모델링합니다.",
      "typeclasses-and-provisos":
        "overload된 동작을 구현하고 필요한 타입 관계를 명시합니다.",
      "variable-declarations-and-statements":
        "타입 선언, selection, loop, overload된 literal을 사용합니다.",
      expressions: "값을 조합하고 ActionValue를 실행하며 rule 식을 설치합니다.",
      "pattern-matching":
        "중첩 데이터를 binding하고 filter로 match를 제한하며 tuple을 분해합니다.",
      "finite-state-machines":
        "Action의 순서를 정하고 반복을 제어하며 FSM 완료 상태를 확인합니다.",
      "important-primitives":
        "타입으로 vector를 나누고 FIFO 순서와 queue capacity를 다룹니다.",
      "guiding-the-compiler-with-attributes":
        "검사되는 어트리뷰트로 RTL 경계, port protocol, rule schedule을 제어합니다.",
      "embedding-rtl-in-bsv":
        "고정된 BVI 경계를 통해 import한 RTL method와 parameter를 사용합니다.",
      "embedding-c-in-bsv":
        "Typed C simulation 경계에 맞게 packed 값과 width를 변환합니다.",
    },
    problemCount: (count) => `문제 ${count}개`,
    practiceIndex: "실습",
    reviewConcept: "개념 다시 보기",
    previousProblem: "이전 문제",
    nextProblem: "다음 문제",
    relatedHeading: "이 개념 실습하기",
    relatedIntro: "다음 단계로 짧은 BSV 문제에 이 개념을 적용해 보세요.",
    railLabel: "BSV 문제",
    implementation: "구현 문제",
    verification: "검증 문제",
    workspace: {
      workspaceLabel: "BSV 실습 편집기",
      splitResizeLabel: "문제와 편집기 너비 조절",
      workspaceResizeLabel: "실습 편집기 높이 조절",
      editorLabel: "BSV 소스 편집기",
      edited: "수정됨",
      run: "실행",
      runAgain: "다시 실행",
      running: "실행 중",
      submit: "제출",
      submitting: "풀이 확인 중",
      reset: "초기화",
      resetConfirmation: "수정한 코드를 지우고 초기 코드로 되돌릴까요?",
      ready: "준비",
      passed: "통과",
      failed: "실패",
      runFailed: "실행 실패",
      submitError: "결과를 확인하지 못했습니다. 풀이를 다시 제출해 주세요.",
      requestError: "풀이를 확인하지 못했습니다. 연결 상태를 확인한 뒤 다시 시도해 주세요.",
      runSucceeded: "실행 완료",
      runCompleted: "출력 없이 실행을 마쳤습니다.",
      tests: "테스트",
      output: "출력",
      results: "결과",
      resultsResizeLabel: "결과창 높이 조절",
      waveform: "파형",
      testsEmpty: "풀이를 제출하면 결과를 확인할 수 있습니다.",
      noDiagnostics: "추가 설명이 없습니다.",
      outputEmpty: "Main.bsv를 실행하면 컴파일 및 시뮬레이션 출력을 볼 수 있습니다.",
      waveformEmpty: "Main.bsv를 실행하면 파형을 볼 수 있습니다.",
      waveformUnsupported: "이 문제에서는 파형을 만들지 않습니다.",
      terminalRunning: "실행 중…",
      waveformLabels: {
        signalCount: "{count}개 신호",
        internal: "내부 신호 {count}개",
        internalTitle: "bsc/firtool이 생성한 내부 신호",
        hex: "16진수",
        dec: "10진수",
        zoomIn: "확대",
        zoomOut: "축소",
        unreadable: "파형을 읽을 수 없습니다.",
        noVisibleSignals: "표시할 신호가 없습니다. 내부 신호를 켜서 생성된 신호를 확인해 보세요.",
      },
    },
  },
};
