import type { Language, Locale } from "./i18n";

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
 * What each course is, said the same way for all three. The title names the
 * design idea the language is built around; the rest tells a reader what they
 * will have made and what they should already know. No course is the default,
 * the centre, or a step towards another one.
 */
export type CourseCopy = Readonly<{
  title: string;
  summary: string;
  outcomes: readonly string[];
  prerequisites: string;
}>;

export const COURSE: Record<Locale, Record<Language, CourseCopy>> = {
  en: {
    bsv: {
      title: "Design concurrent hardware with rules",
      summary: "Design concurrent behaviour with rules and interfaces.",
      outcomes: [
        "Counters and state machines whose updates are atomic rules",
        "Modules that expose methods through interfaces and compose into a design",
        "FIFO pipelines whose readiness the compiler schedules for you",
      ],
      prerequisites: "Registers, clock edges, and what a combinational circuit is. No other HDL is required.",
    },
    verilog: {
      title: "Learn RTL through signals and clocks",
      summary: "Design combinational and sequential circuits with signals and RTL.",
      outcomes: [
        "Combinational blocks from continuous assignments and vectors",
        "Clocked registers and state machines with reset",
        "Testbenches that drive inputs, print results, and dump a waveform",
      ],
      prerequisites: "Binary numbers and the idea of a clock. No other HDL is required.",
    },
    chisel: {
      title: "From circuits to hardware generators",
      summary: "Design parameterised circuits with Scala-based generators.",
      outcomes: [
        "Modules whose ports and logic are built from Chisel hardware types",
        "Registers, bundles, and vectors wired into sequential designs",
        "Generators that produce a family of circuits from one parameterised class",
      ],
      prerequisites: "Registers and clock edges. Scala is introduced where each chapter needs it. No other HDL is required.",
    },
  },
  ko: {
    bsv: {
      title: "규칙으로 설계하는 동시 회로",
      summary: "규칙과 인터페이스로 동시 동작을 설계합니다.",
      outcomes: [
        "갱신이 원자적 rule로 표현되는 카운터와 상태 기계",
        "인터페이스의 method로 동작을 드러내고 서로 결합하는 모듈",
        "준비 조건을 컴파일러가 스케줄하는 FIFO 파이프라인",
      ],
      prerequisites: "레지스터, 클록 에지, 조합 회로가 무엇인지 알면 충분합니다. 다른 HDL 경험은 필요하지 않습니다.",
    },
    verilog: {
      title: "신호와 클록으로 배우는 RTL 설계",
      summary: "신호와 RTL로 조합·순차회로를 설계합니다.",
      outcomes: [
        "연속 할당과 벡터로 만드는 조합 논리 블록",
        "리셋이 있는 클록 레지스터와 상태 기계",
        "입력을 인가하고 결과를 출력하며 파형을 남기는 테스트벤치",
      ],
      prerequisites: "이진수와 클록의 개념을 알면 충분합니다. 다른 HDL 경험은 필요하지 않습니다.",
    },
    chisel: {
      title: "하나의 회로에서 하드웨어 생성기까지",
      summary: "Scala 기반 생성기로 매개변수화한 회로를 설계합니다.",
      outcomes: [
        "Chisel 하드웨어 타입으로 포트와 논리를 구성한 모듈",
        "레지스터, Bundle, Vec을 연결한 순차 설계",
        "매개변수화한 클래스 하나로 여러 회로를 만드는 생성기",
      ],
      prerequisites: "레지스터와 클록 에지를 알면 충분합니다. Scala 문법은 각 장에서 필요한 지점에 설명합니다. 다른 HDL 경험은 필요하지 않습니다.",
    },
  },
};

export const SITE_PAGES = ["about", "licenses", "privacy", "fundamentals"] as const;
export type SitePage = (typeof SITE_PAGES)[number];

export function asSitePage(value: string | undefined | null): SitePage | null {
  return SITE_PAGES.find((page) => page === value) ?? null;
}
