# 대표 교정 사례

기준 커밋: `b28dfbc98b359ceda495e4db124984899eda0d71`. 17건 모두 기준 커밋의 수정 전 구절과 실제 최종 파일의 수정 후 구절을 공백 정규화 후 직접 대조했습니다. 의미 변경 표시는 문장의 기술적 일반화를 교정했는지 구분한 것이며, 실행·채점 계약을 바꿨다는 뜻이 아닙니다.

## 1. learn/fundamentals/design-and-verification/ko.mdx

절·항목: `requirement-comes-first-design-implements`

수정 전:

> 하드웨어 작업은 세 가지 글로 이루어집니다.

수정 후:

> 하드웨어 설계와 검증에는 요구사항, 설계 코드, 테스트벤치가 필요합니다.

이유: 번역투 대신 설계·검증 산출물과 역할을 직접 밝힙니다.

기술적 설명 변경: **없음**. 식별자·정답 값·실행 코드는 보존했습니다.

## 2. learn/fundamentals/logic-and-truth-tables/ko.mdx

절·항목: `truth-table-states-whole-rule`

수정 전:

> 같은 진리표를 가진 두 회로는 안에
> 어떤 게이트를 썼든 밖에서 구별할 수 없습니다.

수정 후:

> 같은 진리표를
> 가진 두 회로는 같은 입력에 같은 논리값을 출력하지만, 지연 시간·면적·소비 전력까지 같은
> 것은 아닙니다.

이유: 논리적 등가와 물리적 성능의 동일함을 구분합니다.

기술적 설명 변경: **있음 — 잘못된 조건·일반화를 교정**. 식별자·정답 값·실행 코드는 보존했습니다.

## 3. learn/bsv/a-module-and-its-interface/ko.mdx

절·항목: `## 8. 적용: value method는 상태를 그대로 보고해야 합니다 {#apply-value-method-reports-state}`

수정 전:

> `value method`는 관찰입니다. 그 식은 저장된 상태 자체를 가리켜야 하고, 가공한 값을 가리키면
> 안 됩니다. 표현 가능한 모든 값이 그대로 보고되도록 `value`를 고치고 실행하세요.

수정 후:

> `value method`는 상태를 바꾸지 않고 관찰하며, 상태로부터 계산한 값을 반환할 수도 있습니다.
> 이 문제에서는 저장된 카운트 자체를 반환해야 합니다. 표현 가능한 모든 값이 그대로 보고되도록
> `value`를 고치고 실행하세요.

이유: 언어가 허용하는 계산된 반환값과 이 문제만의 요구사항을 구분합니다.

기술적 설명 변경: **있음 — 잘못된 조건·일반화를 교정**. 식별자·정답 값·실행 코드는 보존했습니다.

## 4. learn/bsv/bool-bit-and-functions/ko.mdx

절·항목: `## 3. 벡터는 중괄호로 조립하고 대괄호로 분해합니다 {#concatenation-selection-reduction}`

수정 전:

> 다음 세 연산자는 계산 없이 비트의 위치만 바꿉니다.

수정 후:

> 연결과 선택은 비트의 위치를 바꾸고, 축약 연산은 여러 비트의 값을 결합합니다.

이유: 단순 배선과 값을 결합하는 축약 연산을 구분합니다.

기술적 설명 변경: **있음 — 잘못된 조건·일반화를 교정**. 식별자·정답 값·실행 코드는 보존했습니다.

## 5. learn/bsv/guards-hold-and-stop/en.mdx

절·항목: `### 1.1 The explicit condition {#explicit-condition}`

수정 전:

> cycle. In a cycle where it is true the rule is ready; in a cycle where it is false the rule does
> nothing, and every register it would have written holds its value.

수정 후:

> cycle. When it is true, the rule may be ready, subject to the method conditions in section 3.
> When it is false, the rule does nothing; a register holds its value unless another rule writes it.

이유: 가드·준비 조건·다른 rule의 쓰기를 분리해 설명합니다.

기술적 설명 변경: **있음 — 잘못된 조건·일반화를 교정**. 식별자·정답 값·실행 코드는 보존했습니다.

## 6. learn/verilog/design-from-a-requirement/en.mdx

절·항목: `contract-to-priority-chain`

수정 전:

> The boundary cases in the table are the ones to carry into the problem: the clear while enabled,
> the hold with both inputs low, and the wrap from 15. Add a reset in the middle of a count if the
> problem's testbench has one.

수정 후:

> Carry the table's clear-while-enabled and hold cases into the problem. Also check the wrap from
> 15 to 0: the short input sequence above never reaches 15, so the table does not test that boundary.

이유: 표에 실제로 없는 순환 경계까지 검사했다고 주장하지 않습니다.

기술적 설명 변경: **있음 — 잘못된 조건·일반화를 교정**. 식별자·정답 값·실행 코드는 보존했습니다.

## 7. learn/verilog/vectors-and-operators/ko.mdx

절·항목: `arithmetic-operators`

수정 전:

> 하드웨어 비용이 드러나는 곳은 나눗셈입니다. `a / 4`와 `a % 4`에는 비용이 없습니다. 4로 나누면

수정 후:

> 하드웨어 비용이 드러나는 곳은 나눗셈입니다. 여기서처럼 `a`가 부호 없는 값이면 `a / 4`와
> `a % 4`는 배선만으로 구현됩니다. 4로 나누면

이유: 나눗셈의 배선 구현 설명에 필요한 unsigned 조건을 명시합니다.

기술적 설명 변경: **있음 — 잘못된 조건·일반화를 교정**. 식별자·정답 값·실행 코드는 보존했습니다.

## 8. learn/verilog/state-machines/ko.mdx

절·항목: `code-follows-the-table`

수정 전:

> 처음에 `x`이고, `case (state)`는 어느 이름 붙은 상태와도 일치하지 않아 `default` 분기로 가며,
> `state`에서 계산되는 모든 신호는 어느 에지가 상태를 확정하기 전까지 `x`입니다. 출력

수정 후:

> 처음에 `x`이고, `case (state)`는 어느 이름 붙은 상태와도 일치하지 않아 `default` 분기에서
> `next`를 `LOW`로 정합니다. 이때도 `level`이 0이면 `x & 0`은 0이므로 `rise`를 확정할 수
> 있습니다. `level`이 1이면 상태가 확정될 때까지 `rise`는 `x`입니다. 출력

이유: 상태가 미정이어도 입력에 따라 확정할 수 있는 출력을 구분합니다.

기술적 설명 변경: **있음 — 잘못된 조건·일반화를 교정**. 식별자·정답 값·실행 코드는 보존했습니다.

## 9. learn/chisel/bool-uint-and-operators/ko.mdx

절·항목: `bool-and-uint`

수정 전:

> 두 타입은 모두 시뮬레이션 중에만 값이 존재하는 하드웨어를 기술합니다.

수정 후:

> 두 타입은 모두 하드웨어 신호를 기술하며, 시뮬레이션에서는 그 신호의 값을 모델링합니다.

이유: 실제 하드웨어 신호와 시뮬레이터 모델을 구분합니다.

기술적 설명 변경: **있음 — 잘못된 조건·일반화를 교정**. 식별자·정답 값·실행 코드는 보존했습니다.

## 10. learn/chisel/bundles-and-vecs/en.mdx

절·항목: `scala-and-hardware-indices`

수정 전:

> A hardware index should be exactly log<sub>2</sub>(n) bits wide. If it is wider, Chisel prints a
> warning and uses only the low bits.

수정 후:

> For `n > 1`, use `log2Ceil(n)` bits for a hardware index: round log<sub>2</sub>(n) up to an
> integer. A wider index produces a warning and is truncated to that width. If `n` is not a power of
> two, some remaining bit patterns still name no element; keep the index below `n`.

이유: 인덱스 폭의 올림과 유효 인덱스 범위를 구분합니다.

기술적 설명 변경: **있음 — 잘못된 조건·일반화를 교정**. 식별자·정답 값·실행 코드는 보존했습니다.

## 11. learn/chisel/selection-utilities/ko.mdx

절·항목: `mux1h-exactly-one-selector-is-true`

수정 전:

> 선택자가 one-hot, 곧 많아야 하나만 1이라고 가정합니다

수정 후:

> 선택자가 one-hot, 곧 정확히 하나만 1이어야 합니다

이유: Mux1H의 정확히 한 선택자 계약을 올바르게 설명합니다.

기술적 설명 변경: **있음 — 잘못된 조건·일반화를 교정**. 식별자·정답 값·실행 코드는 보존했습니다.

## 12. practice/bsv/lexical-elements/literal-value/ko.mdx

절·항목: `4. 단계형 단서`

수정 전:

> 상위 bit를 새로 만들지 않습니다.

수정 후:

> 상위 비트를 복원하지 않습니다.

이유: 비트 용어와 정보 복원의 한계를 명확히 합니다.

기술적 설명 변경: **없음**. 식별자·정답 값·실행 코드는 보존했습니다.

## 13. practice/verilog/basic-syntax/select-op/ko.mdx

절·항목: `## 3. 완료 조건`

수정 전:

> - `a`와 `b`를 고정한 채 `sel`만 바꿔도 `y`가 바뀝니다.

수정 후:

> - `a`와 `b`를 고정한 채 `sel`만 바꾸면 해당 연산이 선택됩니다. 입력에 따라 서로 다른
>   연산의 `y`가 같을 수도 있습니다.

이유: 연산 선택과 출력값 변화가 같은 조건은 아님을 설명합니다.

기술적 설명 변경: **있음 — 잘못된 조건·일반화를 교정**. 식별자·정답 값·실행 코드는 보존했습니다.

## 14. practice/chisel/bundles-and-vecs/byte-swap/ko.mdx

절·항목: `1. 요구 동작`

수정 전:

> Starter는 `asTypeOf(Vec(4, UInt(8.W)))`로 워드를 바이트 네 개로 읽습니다. 그러나 같은
> `Vec`을 그대로 다시 묶으므로 모든 워드가 변하지 않고 출력됩니다.

수정 후:

> 시작 코드는 `asTypeOf(Vec(4, UInt(8.W)))`로 워드를 바이트 네 개로 읽습니다. 그러나 같은
> `Vec`을 그대로 다시 묶으므로 모든 워드가 변하지 않고 출력됩니다.

이유: 학습자에게 익숙한 시작 코드 용어로 맞추고 실제 타입 이름은 보존합니다.

기술적 설명 변경: **없음**. 식별자·정답 값·실행 코드는 보존했습니다.

## 15. components/learn/copy.ts

절·항목: `LEARN_COPY.ko.objectives`

수정 전:

> 이 장을 읽고 나면

수정 후:

> 이 장에서 배울 내용

이유: 능력 약속 문장 대신 학습 내용을 안내하는 표제를 사용합니다.

기술적 설명 변경: **없음**. 식별자·정답 값·실행 코드는 보존했습니다.

## 16. components/lab/copy.ts

절·항목: `LAB_COPY.ko.replaceAndRun`

수정 전:

> 바꾸고 실행

수정 후:

> 예제로 바꾸고 실행

이유: 편집 내용을 교체할 대상이 예제임을 명시합니다.

기술적 설명 변경: **없음**. 식별자·정답 값·실행 코드는 보존했습니다.

## 17. app/not-found.tsx

절·항목: `NotFound Korean recovery paragraph`

수정 전:

> 페이지 주소가 바뀜거나 잘못 입력되었을 수 있습니다.

수정 후:

> 페이지 주소가 바뀌었거나 잘못 입력되었을 수 있습니다.

이유: 주소 복구 안내의 한국어 활용 오타를 고칩니다.

기술적 설명 변경: **없음**. 식별자·정답 값·실행 코드는 보존했습니다.
