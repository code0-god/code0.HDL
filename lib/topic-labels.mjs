const TOPIC_LABEL = {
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
    "pattern-matching": "Pattern Matching",
    "finite-state-machines": "Finite State Machines",
    "important-primitives": "Important Primitives",
    "guiding-the-compiler-with-attributes": "Guiding the Compiler with Attributes",
    "embedding-rtl-in-bsv": "Embedding RTL in a BSV Design",
    "embedding-c-in-bsv": "Embedding C in a BSV Design",
    "data-types": "Data Types",
    "combinational-circuits": "Combinational Circuits",
    "bundles-and-vecs": "Bundles and Vecs",
    "sequential-circuits": "Sequential Circuits",
    "interfaces-and-connections": "Interfaces and Connections",
    "muxes-and-input-selection": "Muxes and Input Selection",
    "polymorphism-and-parameterization": "Polymorphism and Parameterization",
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
    "pattern-matching": "패턴 매칭",
    "finite-state-machines": "유한 상태 기계",
    "important-primitives": "주요 primitive",
    "guiding-the-compiler-with-attributes": "어트리뷰트로 컴파일러 제어하기",
    "embedding-rtl-in-bsv": "BSV design에 RTL 포함하기",
    "embedding-c-in-bsv": "BSV design에 C 포함하기",
    "data-types": "데이터 타입",
    "combinational-circuits": "조합 회로",
    "bundles-and-vecs": "Bundle과 Vec",
    modules: "모듈",
    "sequential-circuits": "순차 회로",
    memories: "메모리",
    "interfaces-and-connections": "인터페이스와 연결",
    enumerations: "열거형",
    "muxes-and-input-selection": "멀티플렉서와 입력 선택",
    "polymorphism-and-parameterization": "다형성과 매개변수화",
    printing: "printf 출력",
  },
};

/**
 * @param {string} topic
 * @param {"en" | "ko"} [locale]
 */
export function topicLabel(topic, locale = "en") {
  return (
    TOPIC_LABEL[locale][topic] ??
    TOPIC_LABEL.en[topic] ??
    topic.replace(/-/g, " ").replace(/^./, (character) => character.toUpperCase())
  );
}
