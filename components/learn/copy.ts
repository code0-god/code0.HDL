import type { Locale } from "@/lib/i18n";

/**
 * Every string the lesson pages and their interactive labs show. Complete per
 * locale, typed, threaded in from the server like the other domain copy
 * modules, so a label added for one language cannot render as `undefined` in
 * the other.
 */
export type LearnCopy = Readonly<{
  pathLabel: string;
  fundamentalsLabel: string;
  fundamentalsTitle: string;
  fundamentalsLead: string;
  pathTitle: (hdl: string) => string;
  pathLead: string;
  referenceLead: string;
  openReference: string;
  openPractice: string;
  lessons: string;
  lessonLabel: string;
  startPath: string;
  continuePath: string;
  teaches: string;
  needsFirst: string;
  needsNothing: string;
  taughtIn: string;
  checkpoint: string;
  checkpointKind: Readonly<Record<"concept" | "run" | "grade", string>>;
  checkpointGradeHint: string;
  checksProgress: (correct: number, total: number) => string;
  gradePassed: string;
  gradeNotYet: string;
  previousLesson: string;
  nextLesson: string;
  lessonNavigation: string;
  remediation: string;
  readMore: string;
  problemsHeading: string;
  openProblem: string;
  fellBack: string;
  provenanceHeading: string;
  /** Interactive labs. */
  conceptExperiment: string;
  conceptExperimentNote: string;
  inputs: string;
  outputs: string;
  truthTable: string;
  currentRow: string;
  toggleBit: (name: string) => string;
  unsigned: string;
  signed: string;
  hex: string;
  placeValues: string;
  bitIndex: string;
  clockEdge: string;
  resetModel: string;
  cycle: string;
  beforeEdge: string;
  afterEdge: string;
  inputsAtEdge: string;
  stateTable: string;
  noEdgesYet: string;
  edgesSoFar: (count: number) => string;
  /** Checks and predictions. */
  check: string;
  checkAnswer: string;
  correct: string;
  incorrect: string;
  tryAgain: string;
  yourAnswer: string;
  answerPlaceholder: string;
  explanation: string;
  predictTable: string;
  predictHint: string;
  compare: string;
  allMatch: string;
  firstMismatch: (cycle: number, column: string, expected: string, actual: string) => string;
  emptyCells: (count: number) => string;
  showExpected: string;
  expected: string;
  checkResult: string;
}>;

export const LEARN_COPY: Record<Locale, LearnCopy> = {
  en: {
    pathLabel: "Learning path",
    fundamentalsLabel: "Fundamentals",
    fundamentalsTitle: "Hardware fundamentals, step by step",
    fundamentalsLead:
      "Eight short units on bits, logic, state and time, with experiments you can operate in the page. No HDL is needed yet; each unit says which language lessons use it.",
    pathTitle: (hdl) => `${hdl} learning path`,
    pathLead:
      "The recommended order from a first module to a small design you write from a requirement. Each lesson runs real examples from the chapters and ends in a check, a run, or a graded problem.",
    referenceLead: "The chapters are the full reference for this language. The path reads only the sections each lesson needs.",
    openReference: "Open the chapter reference",
    openPractice: "Open the Practice index",
    lessons: "Lessons",
    lessonLabel: "Lesson",
    startPath: "Start the first lesson",
    continuePath: "Continue where you left off",
    teaches: "This lesson teaches",
    needsFirst: "Before this lesson",
    needsNothing: "No earlier concepts are needed.",
    taughtIn: "taught in",
    checkpoint: "Checkpoint",
    checkpointKind: {
      concept: "Answer the checks in this lesson",
      run: "Run the example and compare it with your prediction",
      grade: "Submit the Practice problem for grading",
    },
    checkpointGradeHint: "Grading runs on the server against hidden tests; the result is recorded in this browser only.",
    checksProgress: (correct, total) => `${correct} of ${total} checks answered correctly`,
    gradePassed: "Graded problem passed",
    gradeNotYet: "Graded problem not passed yet",
    previousLesson: "Previous lesson",
    nextLesson: "Next lesson",
    lessonNavigation: "Lesson navigation",
    remediation: "If this felt too fast",
    readMore: "Read the full rule in the chapter",
    problemsHeading: "Practice",
    openProblem: "Open the problem",
    fellBack: "This lesson has no Korean text yet; the English lesson is shown.",
    provenanceHeading: "Sources",
    conceptExperiment: "Concept experiment",
    conceptExperimentNote: "A browser model of the circuit, not a compiled design. The real toolchain runs in the examples.",
    inputs: "Inputs",
    outputs: "Outputs",
    truthTable: "Truth table",
    currentRow: "current inputs",
    toggleBit: (name) => `Toggle ${name}`,
    unsigned: "Unsigned",
    signed: "Two's complement",
    hex: "Hex",
    placeValues: "Place value",
    bitIndex: "Bit",
    clockEdge: "Clock edge",
    resetModel: "Reset to initial state",
    cycle: "Cycle",
    beforeEdge: "before the edge",
    afterEdge: "after the edge",
    inputsAtEdge: "inputs sampled at the edge",
    stateTable: "State table",
    noEdgesYet: "No edge has happened yet. Set the inputs, then apply a clock edge.",
    edgesSoFar: (count) => (count === 1 ? "1 edge applied" : `${count} edges applied`),
    check: "Check",
    checkAnswer: "Check the answer",
    correct: "Correct.",
    incorrect: "Not yet.",
    tryAgain: "Try again",
    yourAnswer: "Your answer",
    answerPlaceholder: "Type a number",
    explanation: "Why",
    predictTable: "Predict, then compare",
    predictHint: "Fill in each cell before comparing. Empty cells count as a mismatch.",
    compare: "Compare with the model",
    allMatch: "Every cell matches the model.",
    firstMismatch: (cycle, column, expected, actual) =>
      `First mismatch at cycle ${cycle}, column ${column}: the model has ${expected}, you wrote ${actual}.`,
    emptyCells: (count) => (count === 1 ? "1 cell is still empty." : `${count} cells are still empty.`),
    showExpected: "Show the model's values",
    expected: "Model",
    checkResult: "Check result",
  },
  ko: {
    pathLabel: "학습 경로",
    fundamentalsLabel: "공통 기초",
    fundamentalsTitle: "하드웨어 기초, 단계별로",
    fundamentalsLead:
      "비트·논리·상태·시간을 다루는 여덟 단원입니다. 페이지 안에서 직접 조작하는 실험이 있고, 아직 HDL은 필요하지 않습니다. 각 단원은 어느 언어 수업이 그 개념을 쓰는지 밝힙니다.",
    pathTitle: (hdl) => `${hdl} 학습 경로`,
    pathLead:
      "첫 모듈에서 요구사항만 보고 작은 회로를 설계하는 단계까지 이어지는 추천 순서입니다. 각 수업은 장의 실제 예제를 실행하고, 확인 문제·실행·채점 문제 가운데 하나로 마무리합니다.",
    referenceLead: "장 목록은 이 언어의 전체 레퍼런스입니다. 학습 경로는 각 수업에 필요한 절만 읽습니다.",
    openReference: "장 레퍼런스 보기",
    openPractice: "실습 문제 보기",
    lessons: "수업",
    lessonLabel: "수업",
    startPath: "첫 수업 시작",
    continuePath: "이어서 학습",
    teaches: "이 수업에서 배우는 개념",
    needsFirst: "먼저 알아야 할 개념",
    needsNothing: "먼저 알아야 할 개념이 없습니다.",
    taughtIn: "배우는 곳",
    checkpoint: "확인 지점",
    checkpointKind: {
      concept: "이 수업의 확인 문제에 답합니다",
      run: "예제를 실행해 예측과 비교합니다",
      grade: "실습 문제를 제출해 채점을 받습니다",
    },
    checkpointGradeHint: "채점은 서버의 비공개 테스트로 진행되며, 결과는 이 브라우저에만 기록됩니다.",
    checksProgress: (correct, total) => `확인 문제 ${total}개 중 ${correct}개 정답`,
    gradePassed: "채점 문제 통과",
    gradeNotYet: "채점 문제 아직 통과하지 않음",
    previousLesson: "이전 수업",
    nextLesson: "다음 수업",
    lessonNavigation: "수업 탐색",
    remediation: "너무 빠르게 느껴졌다면",
    readMore: "장에서 전체 규칙 읽기",
    problemsHeading: "실습",
    openProblem: "문제 열기",
    fellBack: "이 수업은 아직 한국어판이 없어 영어 수업을 표시합니다.",
    provenanceHeading: "참고 자료",
    conceptExperiment: "개념 실험",
    conceptExperimentNote: "컴파일한 설계가 아니라 브라우저 안의 회로 모델입니다. 실제 도구 체인은 예제에서 실행됩니다.",
    inputs: "입력",
    outputs: "출력",
    truthTable: "진리표",
    currentRow: "현재 입력",
    toggleBit: (name) => `${name} 전환`,
    unsigned: "부호 없는 수",
    signed: "2의 보수",
    hex: "16진수",
    placeValues: "자리값",
    bitIndex: "비트",
    clockEdge: "클록 에지",
    resetModel: "초기 상태로",
    cycle: "사이클",
    beforeEdge: "에지 직전",
    afterEdge: "에지 직후",
    inputsAtEdge: "에지에서 샘플링한 입력",
    stateTable: "상태표",
    noEdgesYet: "아직 에지가 없습니다. 입력을 정한 뒤 클록 에지를 인가하세요.",
    edgesSoFar: (count) => `에지 ${count}회 인가`,
    check: "확인 문제",
    checkAnswer: "정답 확인",
    correct: "정답입니다.",
    incorrect: "아직 아닙니다.",
    tryAgain: "다시 시도",
    yourAnswer: "답",
    answerPlaceholder: "숫자를 입력하세요",
    explanation: "이유",
    predictTable: "예측한 뒤 비교",
    predictHint: "비교하기 전에 모든 칸을 채우세요. 빈 칸은 불일치로 셉니다.",
    compare: "모델과 비교",
    allMatch: "모든 칸이 모델과 일치합니다.",
    firstMismatch: (cycle, column, expected, actual) =>
      `첫 불일치: 사이클 ${cycle}, ${column} 열. 모델은 ${expected}, 입력한 값은 ${actual}입니다.`,
    emptyCells: (count) => `빈 칸이 ${count}개 있습니다.`,
    showExpected: "모델 값 보기",
    expected: "모델",
    checkResult: "확인 결과",
  },
};
