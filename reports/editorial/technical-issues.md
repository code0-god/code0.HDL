# 기술 정확성 검토

기준: `b28dfbc98b359ceda495e4db124984899eda0d71`. 검토일: 2026-10-21.
분야별 원래 검토 기록은 `reviews/*.json`의 `technicalCorrections`에 있습니다.
최종 통합 검증의 명령·수치·제한은 `editorial-summary.md`에 기록합니다.
단순한 문장 교정과 기술적 일반화의 교정을 구분했으며, 올바른 심화 설명과 정답은 보존했습니다.

## 1. 공통 기초: 논리 모델과 물리 회로

기존 설명은 비트를 실제 전압 두 값으로 읽거나, 같은 진리표를 가진 회로를 모든 면에서
구별할 수 없다고 읽을 여지가 있었습니다. 입력 전압을 논리값으로 해석하는 조건과 모델의
범위를 밝히고, 논리적 등가는 지연 시간·면적·소비 전력의 동일함까지 뜻하지 않는다고 고쳤습니다.
설계·검증의 산출물도 “세 가지 글” 대신 요구사항·설계 코드·테스트벤치로 설명했습니다.

근거: TI의 논리 임계값 설명과 실제 회로 모델·예제의 입력/출력 관계를 대조했습니다.
`technical-checks.mjs`는 폭 2~8의 모든 비트 패턴, 부호/0 확장, 2의 보수 최솟값 경계,
전가산기·디코더 진리표, 카운터·파이프라인·상승 검출의 기계 값을 검사합니다.

- https://www.ti.com/lit/pdf/szza036

## 2. 예측표가 실제로 검증하는 경계

짧은 카운터 예측표가 15에서 0으로의 순환까지 검사한다는 주장을 고쳤습니다.
그 입력열은 15에 도달하지 않습니다. 표가 실제로 포함하는 clear/enable/hold와 별도로
순환 경계를 확인하도록 안내했습니다. 고정 폭 최솟값을 부호 반전할 때의 오버플로,
파이프라인 입력 적용과 갱신 뒤 관찰도 같은 기준으로 설명했습니다.

검증: 실제 `runCycles`/`parseCycles` 모델로 짧은 입력열과 16회 증가를 각각 검사합니다.
원래 `PredictTable` 입력과 정답 값은 바꾸지 않았습니다.

## 3. BSV: value method와 실행 조건

value method가 반드시 저장 상태 자체만 반환해야 한다는 일반화를 제거했습니다.
상태를 변경하지 않고 계산한 값을 반환할 수 있으며, 해당 실습이 “카운트 그대로”를
요구한다는 별도의 계약을 설명했습니다. 명시 가드가 없으면 반드시 매 사이클 실행된다거나,
가드가 거짓이면 다른 rule도 레지스터를 바꾸지 못한다는 표현도 한정했습니다.

정확한 규칙은 명시 가드, 호출한 method들의 implicit condition, 스케줄링을 함께 보는 것입니다.
기존 method·가드·출력·실습 정답은 유지했습니다.

근거: B-Lang의 언어 규칙과 해당 장의 실제 Counter·guard 예제를 대조했습니다.

- https://github.com/B-Lang-org/bsc/blob/main/doc/BSV_ref_guide/BSV_lang.tex

## 4. BSV: 읽기·쓰기 순환, shadowing, urgency

같은 레지스터에 대한 두 쓰기만으로 충돌이 결정된다고 설명하지 않습니다.
서로 다른 rule의 쓰기는 순서가 정해져 나중 쓰기가 앞 쓰기를 가릴 수 있습니다.
반대로 각 rule이 다른 rule이 쓰는 상태를 먼저 읽어야 하면 읽기·쓰기 순환 때문에
같은 사이클에 실행할 순서가 없어집니다. 한 rule 안의 두 쓰기 오류와도 구분합니다.

영문 `OverlapScheduling.bsv`와 `RuleConflict.bsv` 주석 및 대응 overlay 키도
실제 충돌 원인인 읽기·쓰기 관계를 가리키도록 함께 고쳤습니다.
원래 rule 본문·가드·동작은 그대로입니다.

`technical-checks.mjs --piston`의 추가 실험은 원래 실행 명령을 사용해 다음을 검사합니다.

- `winner` 읽기를 제거했을 때 `G0036`/`G0117`, 두 rule의 `Blocking rules: (none)`, winner 2.
- 쓰기 대상을 나눴을 때 compatible 1,3 / winner 1 및 충돌 경고 없음.
- 명시 urgency를 바꿨을 때 `G0021`만 남고 winner 2.
- `x <= y + 1` 변형의 `G0010`/`G0021` 및 x 0 / y 0.
- 한 rule에 쓰기를 추가한 변형의 컴파일 실패와 `G0004`.

각 결과는 고정 툴체인의 관측값으로 검사합니다. 다른 컴파일러에서도 같은 임의 우선순위가
선택된다는 언어 보장으로 일반화하지 않습니다.

## 5. BSV: 실제 예제 선택과 기존 주소

타입클래스 장에는 `bsv/types#width-proviso`와
`bsv/typeclasses-and-provisos#width-proviso`가 함께 있습니다.
기존 id-only 첫 항목 선택은 후자의 appendTag 절에서도 pad0101 소스를 보여 줬습니다.

예제·문제 ID를 바꾸지 않고 `<Example set="…">`로 두 원본을 구분했습니다.
렌더링, Practice 배치와 구조 검사가 동일한 선택 규칙을 사용합니다.
기존 첫 예제의 `#example-width-proviso`는 유지하고, 충돌하는 두 번째 예제에는
`#example-typeclasses-and-provisos-width-proviso`를 부여했습니다.
구주소의 묶음별 fragment 매핑도 실제 원본으로 연결합니다.

해당 manifest의 `runtime: language`는 실제 등록된 `bsv`로 교정했습니다.
누락된 원본 파일 진단도 locale에 맞게 표시합니다.
단위 검사와 375px 양언어 렌더링 회귀가 두 원본, 앵커 유일성과 페이지 넘침을 검사합니다.

## 6. BSV: 리터럴 단위와 도메인

`Percent`의 기존 산술은 10배인데 이름과 출력이 basis points였습니다.
100배로 바꾸거나 폭·출력·채점 계약을 바꾸지 않고 실제 단위를 본문·힌트·원시 주석에 밝혔습니다.
`basisPoints`와 출력 표식은 호환성을 위한 기존 이름입니다.

실제 Piston에서 100과 101 리터럴은 1000과 1010이 되었고,
명시적인 `inLiteralRange` 호출은 각각 1과 0을 반환했습니다.
사용자 정의 인스턴스의 도메인 검사와 저장 가능한 비트 패턴을 구분합니다.
`?` 시작 코드의 이 툴체인 관측값 170도 실제 실행으로 확인했습니다.

근거:

- https://raw.githubusercontent.com/B-Lang-org/bsc/main/doc/libraries_ref_guide/LibDoc/Prelude.tex
- https://www.investor.gov/introduction-investing/investing-basics/glossary/basis-point

## 7. BSV: 패키지 선언과 BDPI

export-before-import를 반드시 지켜야 하는 순서처럼 설명하지 않도록 고쳤습니다.
실제 `import FIFO::*; export mkTop;`를 컴파일·실행했습니다.
limit 7 변형은 멈추는 값뿐 아니라 `value = 0`부터 `4`까지의 출력열도 검사합니다.
이것은 현재 툴체인의 관측이며, 동시에 준비된 rule의 `$finish` 처리 순서를 일반화하지 않습니다.

BDPI에서는 비트의 부호 해석과 C의 전달 타입을 구분하고 잘못된 ABI 조합의 결과를 보장하지 않습니다.
공유 라이브러리의 C 함수 이름만 바꾼 최소 실험은 실제 `undefined symbol: c_add_bias`와
종료 코드 127을 확인했습니다. ABI 폭·포인터가 틀린 프로그램의 결과를 이 실험으로 증명하지 않습니다.

## 8. Verilog: X/Z, 관찰 시점과 폭

`==`는 피연산자에 x가 있다는 이유만으로 항상 x를 반환하지 않습니다.
알려진 비트만으로 불일치가 결정될 수 있습니다. FSM의 미정 상태도 모든 출력이 반드시 x라는
뜻은 아니므로 `x & 0`으로 결과가 정해지는 경우를 구분했습니다.
두 거듭제곱 나눗셈과 시프트 설명에는 unsigned·목적지 폭·식 문맥을 명시했습니다.
에지에서 blocking을 쓰면 실행 순서 race가 생길 수 있지만 그 구문만으로 에지 사이에
프로세스가 실행되는 것은 아닙니다.

최소 Icarus 실행은 초기화하지 않은 변수 x, 구동하지 않은 net z와
nonblocking 갱신 뒤 `$strobe`의 값 1을 검사했습니다.
원래 Operators 및 FSM 예제는 전체 lab 실행 검증 대상입니다.
영어 원시 주석과 한국어 overlay도 같은 조건을 설명하도록 맞췄습니다.

근거:

- https://steveicarus.github.io/iverilog/usage/icarus_verilog_quirks.html
- https://raw.githubusercontent.com/steveicarus/iverilog/master/verinum.cc

## 9. Verilog: FIFO와 실습 완료 조건

FIFO의 “push/pop 동시”는 요청이 아니라 실제 수락 여부를 기준으로 설명했습니다.
비어 있을 때의 dout를 유효 데이터로 보장하지 않으며,
full/empty가 count의 매 변화마다 반드시 반전되는 것도 아닙니다.
4비트 포인터로 표현 가능한 DEPTH 범위를 문구에 반영했습니다.

연산 선택 실습은 `sel`이 달라지면 항상 출력값도 달라야 한다는 조건 대신
선택한 연산을 수행해야 한다고 고쳤습니다. 서로 다른 연산도 입력에 따라 같은 값을 낼 수 있습니다.
기존 시작 코드·포트·완료 판정·채점기는 유지했습니다.

## 10. Chisel: 물리 신호, 선택과 폭

`Bool`/`UInt` 신호가 “시뮬레이션 중에만 존재한다”는 설명을
시뮬레이션에서 실제 하드웨어 신호를 모델링한다는 설명으로 고쳤습니다.
Vec 인덱스는 `n > 1`에서 `log2Ceil(n)`이며, 폭을 줄여도 n 미만이라는 범위 조건은 별개입니다.
`Mux1H`는 선택자가 많아야 하나가 아니라 **정확히 하나**여야 합니다.
0개·여러 개를 선택한 특정 출력은 이 입력들의 정의된 동작으로 약속하지 않습니다.

영문 Pick.scala 주석과 overlay 키도 함께 고쳤습니다.
코드·선택자·관측 출력·Check 정답 값은 보존했습니다.

근거는 사이트 툴체인과 같은 v6.7.0의 문서·소스입니다.

- https://raw.githubusercontent.com/chipsalliance/chisel/v6.7.0/docs/src/explanations/muxes-and-input-selection.md
- https://github.com/chipsalliance/chisel/blob/v6.7.0/src/main/scala/chisel3/util/Mux.scala
- https://github.com/chipsalliance/chisel/blob/v6.7.0/core/src/main/scala/chisel3/SeqUtils.scala

## 11. Chisel: 메모리, 연결과 관찰

메모리의 동기 읽기 지연, 읽기 중 enable/reset과 동시 읽기·쓰기 조건을 구분했습니다.
Vec/Bundle의 비트 배치, 확장 산술, handshake의 수락 조건, retiming된 데이터/태그의
관찰 시점도 실제 시작 코드·reference·예제에 맞춰 설명했습니다.
limit-width는 현재 8비트 외부 포트와 실험 가능한 범위를 밝혀
무제한 Scala Int 구성까지 보장하는 표현을 피했습니다.

aggregate printf의 인라인 조각은 구동 코드가 생략된 형식 예시라고 명시했습니다.
기존 코드 블록을 임의로 완성하거나 실행 가능한 독립 회로라고 보고하지 않았습니다.

- https://raw.githubusercontent.com/chipsalliance/chisel/v6.7.0/core/src/main/scala/chisel3/Mem.scala
- https://raw.githubusercontent.com/chipsalliance/chisel/v6.7.0/core/src/main/scala/chisel3/Bits.scala
- https://raw.githubusercontent.com/chipsalliance/chisel/v6.7.0/core/src/main/scala/chisel3/Aggregate.scala
- https://github.com/ucb-bar/chiseltest/blob/v6.0.0/src/main/scala/chiseltest/internal/AccessCheck.scala

## 12. 보존 검사와 검증 한계

`protected-checks.mjs`는 기준 커밋과 실제 변경 파일을 비교합니다.
MDX 절 ID·코드 블록·정답 위치와 값·예측 계약·lab/Ref 속성,
Example ID와 파일, 표시 문구를 제외한 YAML 기계 필드, 실행 소스의 주석 외 본문을 검사합니다.
의도한 runtime 교정만 별도로 허용합니다. 진도 저장 코드와 비공개 grader 파일도 확인합니다.

`reviews/*.json`의 `verified: false`와 pending 문구는 분야별 검토가 끝난 시점의 기록입니다.
그 뒤 수행한 선택기·단위·주석 대응 교정 및 실제 검증 결과는 통합 감사표와 최종 요약이 우선합니다.
원래 검토의 불확실성을 지워서 처음부터 확인한 것처럼 만들지 않았습니다.

모든 임의 코드 변형을 재실행했다고 주장하지 않습니다.
기존 본문에 남은 일부 버전별 macro/StmtFSM/BVI 진단과 Icarus의 race 관측,
최적화에 따른 원시 VCD 별칭 전체를 이번 교열에서 각각 새로 재현한 것은 아닙니다.
새로운 언어 보장이나 확정 출력으로 강화하지 않았으며 구체적 범위는 최종 요약에 남깁니다.
자동 의미 검사는 사람이 양언어 해설과 실제 코드를 대조한 판단을 대신하지 않습니다.
