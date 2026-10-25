import { LANGUAGE_LABEL, type Language, type Locale } from "../../lib/i18n.ts";
import { STARTER_FILE } from "../../lib/practice-shared.ts";
import type { WaveformLabels } from "@/components/lab/WaveformView";

export type PracticeWorkspaceStrings = Readonly<{
  locale: Locale;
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
  /** Toolbar status while a submission produced no readable verdict. */
  unverified: string;
  starterUnchanged: string;
  /** Explanations for the error tokens /api/practice/grade and the lab boundary return. */
  gradeErrors: Readonly<Record<string, string>>;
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

type PracticeCopy = Readonly<{
  indexTitle: string;
  indexLead: string;
  openProblem: string;
  solved: string;
  continuePractice: string;
  inProgress: string;
  chapterJump: string;
  storageNote: string;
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

/**
 * Language-specific fields are authored per language; the rest use `{language}`
 * and `{file}` placeholders that practiceCopy() fills for the requested HDL.
 */
type PracticeCopySource = Omit<PracticeCopy, "indexTitle" | "indexLead"> & Readonly<{
  indexTitle: Readonly<Record<Language, string>>;
  indexLead: Readonly<Record<Language, string>>;
}>;

const PRACTICE_COPY_SOURCE: Record<Locale, PracticeCopySource> = {
  en: {
    indexTitle: { bsv: "BSV Practice", verilog: "Verilog Practice", chisel: "Chisel Practice" },
    indexLead: {
      bsv: "Build fluency with short Bluespec problems. Edit the code, run it, then submit your solution.",
      verilog: "Build fluency with short Verilog problems. Edit the module, run its testbench, then submit your solution.",
      chisel: "Build fluency with short Chisel problems. Edit the circuit generator, run the chiseltest testbench, then submit your solution.",
    },
    openProblem: "Practice",
    solved: "Solved",
    continuePractice: "Continue",
    inProgress: "In progress",
    chapterJump: "Jump to a chapter",
    storageNote: "Your drafts and solved problems stay in this browser.",
    problemCount: (count) => `${count} ${count === 1 ? "problem" : "problems"}`,
    practiceIndex: "Practice",
    reviewConcept: "Review this concept",
    previousProblem: "Previous problem",
    nextProblem: "Next problem",
    relatedHeading: "Practice this concept",
    relatedIntro: "Use this concept in a short {language} problem as your next step.",
    railLabel: "{language} problems",
    implementation: "Implementation",
    verification: "Verification",
    workspace: {
      locale: "en",
      workspaceLabel: "{language} Practice editor",
      splitResizeLabel: "Resize problem and editor widths",
      workspaceResizeLabel: "Resize Practice editor height",
      editorLabel: "{language} source editor",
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
      failed: "Not passed",
      runFailed: "Run failed",
      submitError: "We could not read the result. Submit your solution again.",
      requestError: "We could not check your solution. Check your connection and try again.",
      unverified: "Result not confirmed",
      starterUnchanged: "The starter code is unchanged. Complete the TODO in {file} and submit again.",
      gradeErrors: {
        origin_not_allowed: "This page may not send submissions to the checker. Reload the page and try again.",
        rate_limited: "Too many requests in a short time. Wait a moment, then submit again.",
        client_busy: "A previous run or check from this connection is still in progress. Wait for it to finish, then submit again.",
        server_busy: "The checker is busy right now. Wait a moment, then submit again.",
        execution_backend_error: "The checker could not run your code. Your code is kept; try again in a moment.",
        "invalid grade request": "This problem's definition does not match the server. Reload the page and submit again.",
        "unknown practice problem": "This problem's definition does not match the server. Reload the page and submit again.",
        "invalid practice source": "Only the design part is graded, and the read-only part of {file} no longer matches the starter. Reset, apply your change to the design again, and resubmit.",
      },
      runSucceeded: "Run complete",
      runCompleted: "The run finished without output.",
      tests: "Tests",
      output: "Output",
      results: "Results",
      resultsResizeLabel: "Resize Results height",
      waveform: "Waveform",
      testsEmpty: "Submit your solution to check it.",
      noDiagnostics: "No additional details were returned.",
      outputEmpty: "Run {file} to see compiler and simulation output.",
      waveformEmpty: "Run {file} to generate its waveform.",
      waveformUnsupported: "This problem does not produce a waveform.",
      terminalRunning: "running…",
      waveformLabels: {
        signalCount: "{count} signals",
        internal: "internal {count}",
        internalTitle: "Internal signals generated by bsc or firtool",
        hex: "hex",
        dec: "dec",
        zoomIn: "Zoom in",
        zoomOut: "Zoom out",
        unreadable: "The waveform could not be read.",
        noVisibleSignals: "No visible signals. Show internal signals to inspect tool-generated traces.",
      },
    },
  },
  ko: {
    indexTitle: { bsv: "BSV 실습", verilog: "Verilog 실습", chisel: "Chisel 실습" },
    indexLead: {
      bsv: "짧은 Bluespec 문제로 핵심 개념을 익혀\u00a0보세요. 코드를 수정하고 실행한\u00a0다음 풀이를\u00a0제출해\u00a0보세요.",
      verilog: "짧은 Verilog 문제로 핵심 개념을 익혀\u00a0보세요. 모듈을 수정하고 테스트벤치를 실행한\u00a0다음 풀이를\u00a0제출해\u00a0보세요.",
      chisel: "짧은 Chisel 문제로 핵심 개념을 익혀\u00a0보세요. 회로 생성기를 수정하고 chiseltest 테스트벤치를 실행한\u00a0다음 풀이를\u00a0제출해\u00a0보세요.",
    },
    openProblem: "실습",
    solved: "완료",
    continuePractice: "이어서 풀기",
    inProgress: "진행 중",
    chapterJump: "장 바로가기",
    storageNote: "작성 중인 코드와 완료한 문제는 이 브라우저에 저장됩니다.",
    problemCount: (count) => `문제 ${count}개`,
    practiceIndex: "실습",
    reviewConcept: "개념 다시 보기",
    previousProblem: "이전 문제",
    nextProblem: "다음 문제",
    relatedHeading: "이 개념 실습하기",
    relatedIntro: "다음 단계로 짧은 {language} 문제에 이 개념을 적용해 보세요.",
    railLabel: "{language} 문제",
    implementation: "구현 문제",
    verification: "검증 문제",
    workspace: {
      locale: "ko",
      workspaceLabel: "{language} 실습 편집기",
      splitResizeLabel: "문제와 편집기 너비 조절",
      workspaceResizeLabel: "실습 편집기 높이 조절",
      editorLabel: "{language} 소스 편집기",
      edited: "수정됨",
      run: "실행",
      runAgain: "다시 실행",
      running: "실행 중",
      submit: "제출",
      submitting: "풀이 확인 중",
      reset: "초기화",
      resetConfirmation: "수정한 코드를 지우고 시작 코드로 되돌릴까요?",
      ready: "준비",
      passed: "통과",
      failed: "통과하지 못함",
      runFailed: "실행 실패",
      submitError: "결과를 확인하지 못했습니다. 풀이를 다시 제출해 주세요.",
      requestError: "풀이를 확인하지 못했습니다. 연결 상태를 확인한 뒤 다시 시도해 주세요.",
      unverified: "결과 미확인",
      starterUnchanged: "시작 코드가 그대로입니다. {file}의 TODO 부분을 완성한 뒤 다시 제출하세요.",
      gradeErrors: {
        origin_not_allowed: "이 페이지에서는 채점 요청을 보낼 수 없습니다. 페이지를 새로 고친 뒤 다시 시도하세요.",
        rate_limited: "짧은 시간에 요청이 많았습니다. 잠시 뒤 다시 제출하세요.",
        client_busy: "이 연결에서 보낸 이전 실행이나 채점이 아직 진행 중입니다. 끝난 뒤 다시 제출하세요.",
        server_busy: "채점 서버가 지금 바쁩니다. 잠시 뒤 다시 제출하세요.",
        execution_backend_error: "채점 서버가 코드를 실행하지 못했습니다. 작성한 코드는 그대로 남아 있으니 잠시 뒤 다시 시도하세요.",
        "invalid grade request": "문제 정의가 서버와 맞지 않습니다. 페이지를 새로 고친 뒤 다시 제출하세요.",
        "unknown practice problem": "문제 정의가 서버와 맞지 않습니다. 페이지를 새로 고친 뒤 다시 제출하세요.",
        "invalid practice source": "채점 대상은 설계 코드만이며, {file}의 읽기 전용 구간이 시작 코드와 달라졌습니다. 초기화한 뒤 설계 부분만 다시 수정해 제출하세요.",
      },
      runSucceeded: "실행 완료",
      runCompleted: "출력 없이 실행을 마쳤습니다.",
      tests: "테스트",
      output: "출력",
      results: "결과",
      resultsResizeLabel: "결과창 높이 조절",
      waveform: "파형",
      testsEmpty: "풀이를 제출하면 결과를 확인할 수 있습니다.",
      noDiagnostics: "추가 설명이 없습니다.",
      outputEmpty: "{file}를 실행하면 컴파일 및 시뮬레이션 출력을 볼 수 있습니다.",
      waveformEmpty: "{file}를 실행하면 파형을 볼 수 있습니다.",
      waveformUnsupported: "이 문제에서는 파형을 생성하지 않습니다.",
      terminalRunning: "실행 중…",
      waveformLabels: {
        signalCount: "{count}개 신호",
        internal: "내부 신호 {count}개",
        internalTitle: "bsc 또는 firtool이 생성한 내부 신호",
        hex: "16진수",
        dec: "10진수",
        zoomIn: "확대",
        zoomOut: "축소",
        unreadable: "파형을 읽을 수 없습니다.",
        noVisibleSignals: "표시할 신호가 없습니다. 내부 신호 표시를 켜 도구가 생성한 신호를 확인해 보세요.",
      },
    },
  },
};

function fill(text: string, language: Language): string {
  return text
    .split("{language}").join(LANGUAGE_LABEL[language])
    .split("{file}").join(STARTER_FILE[language]);
}

export function practiceCopy(locale: Locale, language: Language): PracticeCopy {
  const source = PRACTICE_COPY_SOURCE[locale];
  return {
    ...source,
    indexTitle: source.indexTitle[language],
    indexLead: source.indexLead[language],
    relatedIntro: fill(source.relatedIntro, language),
    railLabel: fill(source.railLabel, language),
    workspace: {
      ...source.workspace,
      starterUnchanged: fill(source.workspace.starterUnchanged, language),
      gradeErrors: Object.fromEntries(
        Object.entries(source.workspace.gradeErrors).map(([token, text]) => [token, fill(text, language)])
      ),
      workspaceLabel: fill(source.workspace.workspaceLabel, language),
      editorLabel: fill(source.workspace.editorLabel, language),
      outputEmpty: fill(source.workspace.outputEmpty, language),
      waveformEmpty: fill(source.workspace.waveformEmpty, language),
    },
  };
}
