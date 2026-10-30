# Learn·Practice 작성 가이드

Learn과 Practice를 짧은 reference 요약이 아니라 단계형 학습 자료로 작성하는 규칙을
정한다. 실행 예제의 파일 구조와 metadata는 `EXAMPLES.md`, 한국어 문체와 용어는
`STYLE-ko.md`를 따른다.

## 1. 목표

문서 분량을 늘리는 것 자체가 목표가 아니다. 학습자가 다음 흐름을 혼자 수행할 수
있어야 한다.

1. 새 개념이 필요한 이유를 이해한다.
2. 코드에서 타입, 상태, 규칙(`rule`), `method`의 관계를 찾는다.
3. compile 또는 simulation 결과를 실행 전에 예측한다.
4. 실제 결과가 어떤 언어 계약을 증명하는지 설명한다.
5. 잘못된 코드의 증상과 원인을 구분한다.
6. 같은 개념을 다른 설계에 적용한다.

공식 reference는 다룰 범위와 정확한 규칙을 정한다. Learn은 그 내용을 학습 순서로
재구성한다. 원문 순서대로 압축하거나 원문 산문을 옮겨 적지 않는다.

## 2. 현재 기준선과 문제

2026-10-21 디스크 기준 현재 curriculum은 다음과 같다.

- Fundamentals Learn 8장
- BSV Learn 24장, Practice 52개
- Verilog Learn 13장, Practice 13개
- Chisel Learn 17장, Practice 30개

아래 수치는 2026-08-16 기준 BSV Learn 16장과 Practice 50개를 측정해
2026-08-17에 기록한 개선 전 기준선이다.

- Learn 영문 본문은 장당 평균 약 747 words, 범위는 220–1,524 words다.
- Practice 영문 본문은 문제당 평균 약 166 words다.
- Practice 50개가 모두 `Problem`, `Requirements`, `Hints and concept` 세 section만
  사용한다.
- `modules-and-interfaces`, `expressions`,
  `variable-declarations-and-statements`는 다루는 개념 수에 비해 walkthrough가 짧다.
- 예제가 이미 여러 개인 장도 예제 사이의 예측, 실행 추적, 결과 해석이 부족하다.

이 수치는 pass/fail 기준이 아니다. 개선 전 기준선이며 문서가 다시 압축 요약으로
퇴행하는지 판단할 때만 사용한다.

## 3. Learn 장의 단계형 구조

모든 장이 똑같은 heading을 강제로 사용할 필요는 없다. 다음 학습 단계는 빠뜨리지
않는다. 완료 여부는 section 수가 아니라 reviewer가 다음 학습 흐름을 실제로 따라갈 수
있는지로 판단한다.

- 주제와 독자의 선행 지식에 맞춰 도입하고, 개념이 필요한 이유와 mental model을
  설명한다.
- 대표 경로의 상태 변화 또는 출력을 입력·초기 상태부터 관찰 결과까지 단계별로
  추적한다.
- 실패가 학습 목표에 도움이 될 때는 화면의 증상과 원인을 진단한다.
- 단순한 숫자 치환이 아니라 배운 계약을 다시 적용하게 하는 변형을 둔다.
- 핵심 계약을 요약하고 다음 장에서 이어질 개념을 안내한다.

첫 번째 warm-up은 의도적으로 예외를 둘 수 있다. Intro Counter처럼 첫 수정의 code가
작아도 실행 전 예측, 상태 또는 출력 관찰, 실행 후 해석이 완결되면 불필요한 기능을
덧붙이지 않는다. 이 예외는 작은 code를 허용할 뿐, worked trace나 관찰 단계를
생략하도록 허용하지 않는다.

### 3.1 학습 목표와 선행 개념

- 장 도입의 `이 장에서 배울 내용`에 다룰 문법과 개념을 명사구 3–5개로 적는다.
  "이 장을 마치면 ~할 수 있다" 형식의 목표 문장은 쓰지 않는다.
- 문법 요소마다 개념, `**형식**` 블록, 짧은 코드, 설명을 두고, 장 끝에 자주 하는
  실수와 답이 접힌 확인 문제를 둔다. 한국어 문체는 `STYLE-ko.md` §3을 따른다.
- 먼저 알아야 할 타입, 문법, 이전 장을 연결한다.
- 이 기능이 해결하는 hardware 또는 verification 문제와 필요한 맥락을 설명한다.

### 3.2 Mental model

- 개념이 `elaboration`, scheduling, simulation, synthesis 중 어디에서 작동하는지
  밝힌다.
- 비슷한 개념과 차이를 설명한다.
- 새 용어를 syntax보다 먼저 정의한다.

### 3.3 핵심 규칙

- 문법 형태, 타입 계약, `proviso`, `implicit condition`을 분리해 설명한다.
- compile-time 동작과 runtime 동작을 섞지 않는다.
- synthesizable 동작과 simulation-only 동작을 구분한다.
- 규칙을 나열한 뒤 각 규칙이 필요한 이유를 한 문장 이상 설명한다.

### 3.4 Runnable walkthrough

각 실행 예제 주변에 다음 흐름을 둔다.

1. **읽기** — 먼저 볼 인터페이스, 타입, `rule`, `method`를 지정한다.
2. **추적** — 데이터와 제어가 어느 declaration을 통과하는지 따라간다.
3. **예측** — `Run` 전에 compile 또는 simulation 결과를 예상하게 한다.
4. **실행** — `<Example>` panel에서 실제 code를 실행한다.
5. **해석** — 결과가 어떤 계약을 증명하는지 설명한다.
6. **변형** — 값, 폭, guard, `proviso` 중 하나를 바꿨을 때의 차이를 질문한다.

대표 walkthrough에는 입력이나 초기 상태, 중간 state transition, 마지막 output 또는
compile 결과가 어떻게 이어지는지 worked trace를 둔다. 변형은 그 trace나 계약의
예측을 실제로 바꾸어야 하며, 같은 설명에 숫자만 바꾸는 활동으로 채우지 않는다.

실행 결과를 prose에 복사하지 않는다. Panel이 결과를 표시하고 prose는 관찰할
signal, ordering, diagnostic의 의미를 설명한다.

### 3.5 실패 사례

- 초보자가 만들 가능성이 높은 오류를 고른다.
- 화면에 보이는 증상과 root cause를 분리한다.
- 컴파일 실패가 학습 목표면 `expect.code: nonzero`와 진단 pattern을 가진
  runnable example로 만든다.
- 단순 오타나 아직 배우지 않은 개념을 실패 예제로 사용하지 않는다.

### 3.6 설계 판단

- 언제 이 기능을 사용하고 언제 더 단순한 대안을 선택하는지 적는다.
- 재사용, scheduling, synthesis, foreign boundary 등 실제 tradeoff를 설명한다.
- 공식 reference의 모든 세부 항목을 같은 깊이로 다루지 않는다. 자주 쓰는 사용
  경로는 walkthrough로, 드문 항목은 reference 항목 목록으로 정리한다.

### 3.7 점검과 요약

- 학습자가 말로 답할 수 있는 확인 질문을 3–5개 둔다.
- 장의 핵심 계약을 짧게 다시 정리한다.
- 다음 장에서 어떤 개념으로 이어지는지 연결한다.

## 4. Practice의 단계형 구조

Practice prose는 정답을 제공하지 않으면서 문제 해결 순서를 제공해야 한다.

### 4.1 문제 상황

- 기대 동작과 현재 관찰 가능한 증상을 함께 적는다.
- 학습자가 수정할 수 있는 영역과 `immutable` 영역을 구분한다.
- 테스트 입력과 관찰 순서는 공개할 수 있다. 기대값, 비교 마스크, Reference.*는 서버 전용으로 유지한다.
- Submit은 브라우저에서 관찰 테스트를 실행하고 기록만 서버에 보낸다. 서버는 코드를 실행하지 않고 기대 기록과 비교한다.
- 검사 프로그램과 기대 기록은 `scripts/regenerate-practice-trusted-verilog.sh`로 생성하며 생성된 파일을 직접 수정하지 않는다.

### 4.2 해결 단계

1. **Starter 읽기** — 먼저 확인할 인터페이스, `function`, `rule`을 지정한다.
2. **결과 예측** — 현재 code의 compile 또는 simulation 결과를 예상한다.
3. **수정 지점 찾기** — 계약을 깨는 editable declaration을 찾는다.
4. **최소 수정** — 필요한 동작만 바꾸고 주변 구조를 유지한다.
5. **Run** — public simulation에서 변화한 동작을 확인한다.
6. **설명** — 수정이 타입, scheduling, packed representation에 맞는 이유를
   설명한다.

### 4.3 완료 조건

- 단순히 “채점 통과”라고 쓰지 않는다.
- 여러 input, state transition, boundary condition에서 유지돼야 할 관찰 가능한
  계약을 적는다.
- 화면에 보이는 sample 하나를 hard-code해도 만족하지 못하는 조건을 포함한다.

### 4.4 단계형 힌트

힌트는 작은 것부터 공개한다. 먼저 개념 또는 위반된 계약을 떠올리게 하고, 필요할 때
수정할 declaration 위치를 좁힌 뒤 primitive, conversion, type-level operation처럼
구체적인 도구를 안내한다. 문제 복잡도에 따라 단계를 합치거나 더 나눌 수 있으므로
힌트 수와 heading 형태를 고정하지 않는다. Reviewer는 앞 힌트를 읽지 않고도 마지막
힌트로 곧장 정답을 복사할 수 있는지가 아니라, 공개 순서가 학습자의 다음 추론을
돕는지를 판단한다.

정답 expression이나 완성된 method body는 prose에 넣지 않는다.

### 4.5 추가 실험

필수 수정이 끝난 뒤 값, width, call order 중 하나를 바꾸어 같은 개념을 다시
확인하게 한다. 추가 실험은 채점 조건이 아니며 `starter` 구조를 크게
바꾸도록 요구하지 않는다.

## 5. 편집 목표

`Word count`를 test로 고정하지 않는다. 다음 범위는 review용 목표다.

- 단순 Learn 장: 영문 700–1,200단어
- 복합 Learn 장: 영문 1,200–2,000단어
- Practice: 영문 250–400단어
- 실행 예제마다 최소 한 번의 실행 전 예측과 실행 후 해석

짧아도 학습 흐름이 완결되면 늘리지 않는다. 길어도 같은 규칙을 반복하면 줄인다.
표, code, heading 수만 늘려 목표를 맞추지 않는다.

## 6. 영어와 한국어

- 영어와 한국어는 같은 학습 목표와 실행 source를 공유한다.
- 한국어는 영어 초안의 문장이나 문단 순서를 template로 삼지 않고 독립적으로
  구성하고 작성한다.
- 한국어 도입은 주제와 독자의 선행 지식에 맞춰 규칙, 문제 상황 또는 관찰할 현상으로
  시작할 수 있다(`STYLE-ko.md` §1). 어느 방식을 택하든 정확한 규칙, 성립 조건과
  적용 범위는 빠뜨리지 않는다.
- Code comment는 `comments.ko.yaml` overlay로 번역한다.
- 두 locale 모두 같은 `<Example>`을 참조한다.
- 새 용어와 금지 표현은 `STYLE-ko.md`를 따른다.

## 7. 개선 우선순위

전체 문서를 한 번에 확장하지 않는다. 각 묶음에서 Learn과 관련 Practice를 함께
수정한다.

### 7.1 시범 적용

1. `modules-and-interfaces`
2. `expressions`

두 장은 이후 BSV 학습의 기반이며 기존 예제 수에 비해 단계별 설명이 짧다. 새 예제를
추가하기 전에 기존 예제의 읽기, 예측, 실행, 해석을 보강한다.

### 7.2 핵심 의미론

- `variable-declarations-and-statements`
- `static-and-dynamic-semantics`
- `typeclasses-and-provisos`
- `pattern-matching`

### 7.3 컴파일러 연동

- `important-primitives`
- `guiding-the-compiler-with-attributes`
- `embedding-rtl-in-bsv`
- `embedding-c-in-bsv`

### 7.4 기초 장 점검

- `introduction`
- `lexical-elements`
- `packages`
- `types`
- `user-defined-types`
- `finite-state-machines`

## 8. 완료 기준

완료 판단은 reviewer가 읽어야 하는 산문 품질과 machine으로 검증할 계약을 분리한다.
Heading 이름이나 개수, hint 개수, word count, 특정 문구는 학습 깊이의 대리 지표로
사용하지 않는다.

### 8.1 Reviewer가 확인할 산문 품질

- 공식 reference 범위를 원문을 복제하지 않은 독자적 산문으로 설명한다.
- Learn은 새 개념을 example보다 먼저 framing하고, worked state/output trace, 적용할
  만한 실패의 증상과 원인, 의미 있는 변형, 요약, 다음 장 handoff를 갖춘다.
- 첫 warm-up을 작게 유지했다면 예측과 관찰이 여전히 완결되는지 확인한다.
- Practice는 문제 해결 단계와 점진적 힌트를 제공하지만 정답 code를 노출하지 않는다.
- 영어와 한국어 prose를 각각 독립적으로 읽고 같은 학습 목표를 다루는지 확인한다.
- 여러 장에 그대로 붙일 수 있는 반복 문장이나 section 채우기로 완료를 주장하지
  않는다.

### 8.2 Machine으로 검증할 계약

- 실행 source는 locale별로 복제하지 않는다.
- `comments.ko.yaml`이 모든 공유 코드 주석을 덮는다.
- 두 locale이 같은 `<Example>` ID와 file을 참조하고 선언된 example file을 빠뜨리지
  않는다.
- 의도한 실패마다 해당 example의 metadata가 정확한 diagnostic을 검증한다.
- 성공하는 runnable은 학습 목표에 맞는 안정적인 output, state transition, waveform,
  compile 결과 중 하나를 드러내며, machine-consumed 계약은 실행 검증으로 보호한다.
- 관련 Learn example과 Practice grading을 실제 실행한다.
- 영어와 한국어 page를 실제 route에서 확인한다.
- Production build가 통과한다.

Prose 품질은 reviewer가 실제 학습 흐름을 따라가며 판단한다. Test는 metadata, parsed
fields, 실행 동작, shipped source equality처럼 machine-consumed 계약만 검증하고 prose
wording, heading, 개수 조건을 고정하지 않는다.
