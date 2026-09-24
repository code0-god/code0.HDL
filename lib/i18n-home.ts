import type { Locale } from "./i18n";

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
