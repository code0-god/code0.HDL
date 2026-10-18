import { LANGUAGE_LABEL, type Language, type Locale } from "../../lib/i18n.ts";
import { STARTER_FILE } from "../../lib/practice-shared.ts";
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

/**
 * Language-specific fields are authored per language; the rest use `{language}`
 * and `{file}` placeholders that practiceCopy() fills for the requested HDL.
 */
type PracticeCopySource = Omit<PracticeCopy, "indexTitle" | "indexLead" | "groupDescriptions"> & Readonly<{
  indexTitle: Readonly<Record<Language, string>>;
  indexLead: Readonly<Record<Language, string>>;
  groupDescriptions: Readonly<Record<Language, PracticeGroupDescriptions>>;
}>;

const PRACTICE_COPY_SOURCE: Record<Locale, PracticeCopySource> = {
  en: {
    indexTitle: { bsv: "BSV Practice", verilog: "Verilog Practice", chisel: "Chisel Practice" },
    indexLead: {
      bsv: "Build fluency with short Bluespec problems. Edit the code, run it, then submit your solution.",
      verilog: "Build fluency with short Verilog problems. Edit the module, run its testbench, then submit your solution.",
      chisel: "Build fluency with short Chisel problems. Edit the generator, run its chiseltest bench, then submit your solution.",
    },
    openProblem: "Practice",
    solved: "Solved",
    continuePractice: "Continue",
    inProgress: "In progress",
    chapterJump: "Jump to a chapter",
    storageNote: "Your drafts and solved problems stay in this browser.",
    groupDescriptions: { verilog: {
      "basic-syntax": "Declare vector widths, select bit ranges, and drive outputs with continuous assignments.",
      module: "Size arithmetic results and connect module instances through named ports.",
      testbench: "Read clocked testbench traces to fix counter wrapping and reset priority.",
      waveform: "Read VCD waveforms to time registered outputs and spot stages that update on the wrong edge.",
    }, chisel: {
      introduction: "Let Scala parameters decide which adders a generator builds, and count what elaboration produced.",
      printing: "Read printf traces from inside the circuit to check conversions and find a register update that goes wrong.",
      testbench: "Use expect messages and idle-cycle timeouts to locate the cycle where a design goes wrong.",
      waveform: "Record VCD waveforms and read register timing at rising edges to latch values and keep counts across pauses.",
      "data-types": "Read literal widths, keep carries, and control how signed values extend.",
      "combinational-circuits": "Combine bit fields and reductions, and set priority by connection order.",
      "bundles-and-vecs": "Pack and unpack Bundles and Vecs with predictable bit layouts.",
      modules: "Place child instances, wire every input, and count what the generator builds.",
      "sequential-circuits": "Use registers to remember the previous cycle, and decide which state reset must define.",
      memories: "Match surrounding logic to each memory's read latency, from same-cycle reads to synchronous SRAM reads.",
      "interfaces-and-connections":
        "Keep interfaces whole across connections and make both ends of a ready-valid link agree on every transfer.",
      enumerations: "Name FSM states with ChiselEnum and keep fixed opcode encodings exact.",
      "muxes-and-input-selection": "Pick a selection utility from its priority, default, and key assumptions.",
      "polymorphism-and-parameterization":
        "Shape generic hardware from a gen template and derive widths from validated parameters.",
    }, bsv: {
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
    } },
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
      failed: "Failed",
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
    indexTitle: { bsv: "BSV 실습", verilog: "Verilog 실습", chisel: "Chisel 실습" },
    indexLead: {
      bsv: "짧은 Bluespec 문제로 핵심 개념을 익혀\u00a0보세요. 코드를 수정하고 실행한\u00a0다음 풀이를\u00a0제출할\u00a0수\u00a0있습니다.",
      verilog: "짧은 Verilog 문제로 핵심 개념을 익혀\u00a0보세요. 모듈을 수정하고 테스트벤치를 실행한\u00a0다음 풀이를\u00a0제출할\u00a0수\u00a0있습니다.",
      chisel: "짧은 Chisel 문제로 핵심 개념을 익혀\u00a0보세요. 회로 생성기를 수정하고 chiseltest로 실행한\u00a0다음 풀이를\u00a0제출할\u00a0수\u00a0있습니다.",
    },
    openProblem: "실습",
    solved: "완료",
    continuePractice: "이어서 풀기",
    inProgress: "진행 중",
    chapterJump: "장 바로가기",
    storageNote: "작성 중인 코드와 완료한 문제는 이 브라우저에 저장됩니다.",
    groupDescriptions: { verilog: {
      "basic-syntax": "벡터 폭을 선언하고 비트 범위를 선택하며 연속 대입으로 출력을 구동합니다.",
      module: "연산 결과의 폭을 정하고 이름 포트 연결로 모듈 인스턴스를 연결합니다.",
      testbench: "클록 테스트벤치 출력을 읽고 카운터의 순환과 리셋 우선순위를 고칩니다.",
      waveform: "VCD 파형으로 레지스터 출력의 타이밍을 읽고 잘못된 에지에서 갱신되는 단을 찾습니다.",
    }, chisel: {
      introduction: "Scala 매개변수로 생성기가 만들 덧셈기를 정하고, elaboration 결과를 세어 확인합니다.",
      printing: "회로 안의 printf 출력을 읽어 변환 결과를 확인하고 잘못된 레지스터 갱신을 찾습니다.",
      testbench: "expect 메시지와 `idle cycle` timeout으로 설계가 틀리는 사이클을 찾습니다.",
      waveform: "VCD 파형에서 상승 에지의 레지스터 타이밍을 읽어 값을 래치하고, 일시 정지 중에도 카운트를 유지합니다.",
      "data-types": "리터럴 폭을 읽고, 자리올림을 보존하며, 부호 있는 값의 확장 방식을 다룹니다.",
      "combinational-circuits": "비트 필드와 축약 연산을 조합하고 연결 순서로 우선순위를 정합니다.",
      "bundles-and-vecs": "예측 가능한 비트 배치로 Bundle과 Vec을 변환하고 다시 읽습니다.",
      modules: "하위 인스턴스를 배치하고 모든 입력을 연결하며 생성기가 만드는 인스턴스 수를 셉니다.",
      "sequential-circuits": "레지스터로 이전 사이클을 기억하고, 리셋이 정의해야 하는 상태를 구분합니다.",
      memories: "같은 사이클 읽기부터 동기 SRAM 읽기까지, 메모리의 읽기 지연에 주변 로직을 맞춥니다.",
      "interfaces-and-connections":
        "연결을 거쳐도 인터페이스를 온전히 유지하고, ready-valid 연결의 두 끝이 모든 전송에 합의하게 합니다.",
      enumerations: "ChiselEnum으로 FSM 상태에 이름을 붙이고 고정된 opcode 인코딩을 정확히 유지합니다.",
      "muxes-and-input-selection": "우선순위, 기본값, 키에 대한 전제를 보고 알맞은 선택 유틸리티를 고릅니다.",
      "polymorphism-and-parameterization":
        "gen 템플릿으로 generic 하드웨어를 만들고 검증된 매개변수에서 폭을 계산합니다.",
    }, bsv: {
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
    } },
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
      resetConfirmation: "수정한 코드를 지우고 초기 코드로 되돌릴까요?",
      ready: "준비",
      passed: "통과",
      failed: "실패",
      runFailed: "실행 실패",
      submitError: "결과를 확인하지 못했습니다. 풀이를 다시 제출해 주세요.",
      requestError: "풀이를 확인하지 못했습니다. 연결 상태를 확인한 뒤 다시 시도해 주세요.",
      unverified: "결과 미확인",
      starterUnchanged: "초기 코드가 그대로입니다. {file}의 TODO 부분을 완성한 뒤 다시 제출하세요.",
      gradeErrors: {
        origin_not_allowed: "이 페이지에서는 채점 요청을 보낼 수 없습니다. 페이지를 새로 고친 뒤 다시 시도하세요.",
        rate_limited: "짧은 시간에 요청이 많았습니다. 잠시 뒤 다시 제출하세요.",
        client_busy: "이 연결에서 보낸 이전 실행이나 채점이 아직 진행 중입니다. 끝난 뒤 다시 제출하세요.",
        server_busy: "채점 서버가 지금 바쁩니다. 잠시 뒤 다시 제출하세요.",
        execution_backend_error: "채점 서버가 코드를 실행하지 못했습니다. 작성한 코드는 그대로 남아 있으니 잠시 뒤 다시 시도하세요.",
        "invalid grade request": "문제 정의가 서버와 맞지 않습니다. 페이지를 새로 고친 뒤 다시 제출하세요.",
        "unknown practice problem": "문제 정의가 서버와 맞지 않습니다. 페이지를 새로 고친 뒤 다시 제출하세요.",
        "invalid practice source": "채점 대상은 설계 코드만이며, {file}의 읽기 전용 구간이 초기 코드와 달라졌습니다. 초기화한 뒤 설계 부분만 다시 수정해 제출하세요.",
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
    groupDescriptions: source.groupDescriptions[language],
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
