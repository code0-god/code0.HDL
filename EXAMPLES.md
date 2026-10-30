# 실행 예제 규약

교재 장이 실행하는 예제를 어떻게 나누고 어떻게 선언하는지 정한다. 단계형 Learn·Practice
서술은 `AUTHORING.md`, 한국어 산문 규약은 `STYLE-ko.md`가 정한다. 이 문서는 실행
예제의 분할, metadata, MDX 선언을 정한다.

## 1. 원칙

**공식 문서는 다룰 범위를 정하고, 예제는 학습 단위로 따로 만든다.**

BSV 장은 *BSV Language Reference Guide*의 주제 순서를 참고한다. 참고하는 것은
**무엇을 다루는가**이지 **한 번에 얼마나 다루는가**가 아니다. 레퍼런스의 한 절이
개념 여섯 개를 담고 있다고 해서 예제 하나가 여섯 개를 떠맡을 이유는 없다.

- 공식 문서 — 개념의 범위와 참고 순서
- 본문 — 학습 흐름에 맞게 재구성한 설명
- 예제 — 한 번에 동작 하나를 확인하는 작은 단위
- 장 끝 — 필요할 때만 종합 예제

예제 하나는 질문 세 개에 답한다. 답이 흐려지면 예제를 쪼갠다.

1. 이 코드는 어떤 규칙을 보여 주는가
2. 실행하거나 컴파일하면 무엇을 관찰할 수 있는가
3. 한 줄을 바꾸면 결과가 어떻게 달라지는가

성공하는 runnable은 학습 목표에 맞는 **안정적인 관찰점**을 드러낸다. Simulation
예제라면 deterministic marker, 값, state sequence, waveform signal처럼 다시 실행해도
찾을 수 있는 결과가 있어야 한다. Type checking 자체가 주제라면 의도한 compile
성공이 관찰점이 될 수 있다. 우연히 달라지는 시간이나 tool warning만으로 성공을
설명하지 않는다.

**아직 다루지 않은 개념을 예제가 먼저 쓰지 않는다.** 이 규칙은 `types` 장의 예전
예제에서 나왔다. 하나뿐이던 그 예제는 사용자 정의 열거형을 다음 장보다 먼저
선언하고 주석으로 변명하고 있었다.

작은 예제마다 URL을 만들지 않는다. 설명이 충분히 있는 장 안에서 여러 예제를
실행하는 구조를 쓴다.

## 2. 디렉터리

예제는 산문과 떨어져 `examples/` 아래에 한 번만 저장된다. 교재 장과 Practice 문제는
모두 이 사본을 참조한다.

```text
examples/bsv/types/            예제 묶음(set). 예전 장 디렉터리 이름을 그대로 쓴다
├── comments.ko.yaml           묶음 전체의 주석 번역
├── bit-width/
│   ├── example.yaml
│   └── BitWidth.bsv
├── polymorphism/
│   ├── example.yaml
│   └── Polymorphism.bsv
└── summary/
    ├── example.yaml
    └── Types.bsv
```

| 규칙 | 내용 |
|---|---|
| 예제 키 | `<language>/<set>#<id>`. 예: `bsv/types#bit-width` |
| `id` | 예제 디렉터리 이름. 묶음 안에서 유일하다 |
| 파일명 | 예제 안에서만 유일하면 된다. 여러 예제가 각자 `Top.bsv`를 가질 수 있다 |
| 묶음 이름 | 예전 `docs/<language>/<topic>` 이름을 유지해 예제 키와 공유 링크가 바뀌지 않는다 |
| 장과의 연결 | `chapter.yaml`의 `examples:`에 키를 적는다. 과정 순서에서 처음 적은 장이 그 예제의 home이다 |

home 장은 예제의 모든 파일을 `<Example>`로 보여 주어야 하며, `#example-<id>` 앵커가
그 장에 생긴다. 다른 장도 같은 예제를 다시 보여 줄 수 있다. 모든 예제에 home이 있어야
하고, `validateTextbook()`이 이를 검사한다.

## 3. `example.yaml`

```yaml
order: 3                    # 묶음 안의 순서. 없으면 디렉터리 이름 순
runtime: bsv
command: "bsc -verilog -g mkTop BitWidth.bsv && bsc -verilog -e mkTop -vsim iverilog -o sim.out && vvp sim.out"
files:
  - BitWidth.bsv
waveform: true              # VCD를 내보내는 예제만
expect:                     # 기대가 "성공"이 아닐 때만
  code: nonzero
  stderr: "T0060[\\s\\S]*bit-size mismatch"
provenance:                 # 원 자료에서 가져온 예제만
  mode: adapted
  title: BSV Language Reference Guide
  section: "4.2"
  license: BSD-3-Clause
```

`runtime`, `command`, `files`가 필수다. 나머지는 해당할 때만 쓴다.

## 4. 예제의 종류는 필드로 표현한다

`run`, `compile`, `compile-error`, `waveform`을 별도 타입으로 두지 않는다. 실제
축은 두 개다 — **무슨 명령을 돌리는가**와 **무엇을 단언하는가**.

| 보여 주려는 것 | 쓰는 방법 |
|---|---|
| 실행 출력 | `command`가 시뮬레이션까지 간다 |
| 타입 검사만 | `command`가 `bsc` 단계에서 끝난다 |
| 상태 변화 | 위에 더해 `waveform: true` |
| 의도한 컴파일 오류 | `expect.code: nonzero`와 `expect.stderr` |

모든 예제가 파형을 필요로 하지 않는다. 폭 불일치나 잘못된 토큰은 성공하는 실행보다
**실패하는 컴파일**이 직접적이다. 의도한 실패 하나마다 source와 metadata를 분리하고,
그 example이 소유한 `expect.stderr`가 바로 그 diagnostic을 식별하게 한다. 관련 없는
실패 여러 개를 한 source에 모으거나 공통적인 `error` 문자열만 맞추지 않는다. 그런
예제는 본문이 먼저 밝힌다. 실행 버튼을 누른 독자가 고장으로 오해하지 않아야 한다.

> 이 예제는 컴파일에 실패하는 것이 정상이며, 5비트 값을 4비트 값으로 사용할 수
> 없다는 진단을 보여 준다.

**`expect.stderr`는 선택이 아니다.** 종료 코드만 보면 오타로 실패해도, 툴체인이
바뀌어 엉뚱한 곳에서 죽어도 통과한다. 진단 문구를 걸어야 검사가 되고, `bsc`가
올라가면서 진단이 바뀔 때 CI가 잡는다.

## 5. MDX에서 쓰는 법

설명 바로 아래에 해당 예제를 둔다.

```mdx
## 3.1 비트 폭

`Bit#(n)`의 `n`은 값이 아니라 타입 수준의 폭이다.

<Example id="bit-width" file="BitWidth.bsv" />

## 3.2 다형 함수

타입 변수는 호출하는 자리마다 구체적인 타입으로 결정된다.

<Example id="polymorphism" file="Polymorphism.bsv" />
```

예제가 하나뿐인 장은 `id`를 생략한다.

```mdx
<Example file="Intro.bsv" />
```

한 예제의 파일 여러 개를 각각 보여 줄 때는 `id`가 같고 `file`만 다르다.

하나의 장에서 서로 다른 묶음의 같은 `id`를 함께 보여 주면 `set`으로 구분한다.
예제 ID와 기존 home 장의 앵커는 그대로 유지한다.

```mdx
<Example set="bsv/types" id="width-proviso" file="WidthProviso.bsv" />
<Example set="bsv/typeclasses-and-provisos" id="width-proviso" file="WidthProviso.bsv" />
```

묶음을 생략해 예제를 하나로 특정할 수 없으면 콘텐츠 검사에서 오류로 처리한다.

### 출력을 본문에 붙이지 않는다

실행 결과는 패널이 보여 준다. 같은 출력을 본문에도 적으면 사본이 둘이 되고, CI가
실행하는 쪽과 갈라질 수 있다. `실행 결과는 다음과 같다` 같은 도입부와 그 뒤의 코드
블록을 쓰지 않는다.

본문에서는 출력을 옮겨 적는 대신 **실행 결과에서 어떤 내용을 확인해야 하는지**
설명한다.

```
✘  실행 결과는 다음과 같다.

   ```
   pad0101(1100) = 11000101
   pad0101(11)   = 110101
   ```

✔  4비트 인자는 8비트를, 2비트 인자는 6비트를 낸다. 두 폭 모두 함수 안에 적혀
   있지 않다.
```

`tests/lab-doc-inventory.test.mjs`가 도입부 문구를 검사한다.

### 주석은 한 줄로 쓴다

주석은 코드 블록과 패널 편집기에 그대로 실린다. 세 줄짜리 주석은 예제 코드보다
길어 보이고 읽는 흐름을 끊는다. 한 줄에 담기지 않으면 설명을 본문으로 옮긴다.

한국어 번역도 같은 분량으로 맞춘다. 영어 한 줄이 한국어 네 줄이 되면 코드 블록의
모양이 로케일마다 달라진다.

### 강조는 괄호 앞에서 닫는다

CommonMark는 구두점과 글자 사이에 낀 `**`를 닫는 표시로 인정하지 않는다. 한국어는
조사가 붙어 이 상황이 자주 생긴다.

```
✘  **프로비소(proviso)**는     → ** 가 그대로 렌더링된다
✔  **프로비소**(proviso)는
```

`tests/lab-doc-inventory.test.mjs`가 이 패턴을 검사한다.

## 6. 실행 패널

패널은 화면에 하나뿐이다. 본문에서 다른 예제의 Run을 누르면 패널 내용이 교체된다.

패널이 "지금 들고 있는 것"을 판별하는 키는 다음과 같다.

```text
<language>/<set>#<example-id>
```

**파일명은 키에 들어가지 않는다.** 한 예제의 파일들은 패널 안에서 탭으로 열리며,
편집 상태는 예제 단위로 유지된다. 편집 중에 다른 예제가 들어오면 패널이 확인을
받는다. 문서 사이를 이동할 때 쓰는 그 경로와 같다.

예제가 여러 개인 장에서는 Run의 의미가 "이 문서를 실행"에서 **"이 블록이 속한 예제를
실행"**으로 바뀐다. 같은 페이지에서 Run을 두 번 누르면 확인 프롬프트를 만날 수 있고,
이는 의도된 동작이다.

## 7. 주석 번역

`comments.<locale>.yaml`은 예제 묶음 하나에 하나이며, 그 묶음의 **모든 예제**를 함께
덮는다. 키는 영어 주석 텍스트다.

작은 예제로 쪼개면 짧은 주석이 예제 사이에서 겹칠 수 있다. 같은 텍스트는 같은
번역을 받으므로 문제가 아니다. 검사는 묶음 전체를 합집합으로 훑는다.

## 8. 출처 표시

**페이지의 참고 자료와 예제의 출처는 별도로 관리한다.**

- 장 — `chapter.yaml`의 `provenance:`. 장 페이지 하단의 출처 절이 이것을 렌더하고
  라이선스 페이지로 연결한다.
- 예제 — `example.yaml`의 `provenance:`. **예제는 기본적으로 code0.HDL이 독립적으로
  작성한다.** 공식 예제를 실제로 옮기거나 고쳐 쓴 예제에만 붙인다.

`provenance`가 붙은 예제는 원 자료의 저작권과 라이선스를 함께 표시하며, 전문은
반복하지 않고 라이선스 페이지로 연결한다.

**원문 파일을 저장소에 두지 않는다.** 참고용 사본은 저장소 밖에 둔다. `bsc`는
BSD-3-Clause이고, 원문을 그대로 재배포하면 저작권 고지 유지 의무가 따라온다.
`STYLE-ko.md` §8과 같은 규칙이다.

## 9. CI

예제 하나가 실행 하나다. 스위트는 직렬로 돈다.

2026-10-27부터 실행 검증은 실제 브라우저에서 수행합니다. Chisel 작업은 하나씩
실행합니다. 아래 표와 서버 실행 측정값은 이전 환경의 기록이며, 현재 브라우저의
실행 시간이나 동시 실행 설정을 뜻하지 않습니다.

2026-08-06에 BSV 네 장을 쪼갠 뒤 실측한 값이다.

| 예제 | 1건당 |
|---|---|
| Verilog | 약 0.3초 |
| BSV | 약 0.8초 |
| Chisel | 약 7.5초 |

예제는 14개에서 34개가 되었고 스위트 전체는 48초에서 68초가 되었다. 늘어난 20초
가운데 BSV 예제 13건이 약 10초를 차지한다.

**BSV와 Verilog는 분리에 따른 CI 비용이 낮다. Chisel은 건당 비용이 커서 예제를 늘리기 전에
다시 측정한다.**

2026-10-16에 Chisel 트랙을 14장 37개 예제로 다시 쓴 뒤 로컬 Piston에서 잰 값이다. 성공하는 예제는
Scala 컴파일, `elaboration`, treadle 시뮬레이션을 모두 거치므로 단독 실행 기준 약 7~8초가
걸린다. Scala 컴파일 단계에서 의도적으로 실패하는 예제는 약 3.5초다. 8건을 동시에
실행하면 건당 10~14초가 되며 37건 전체는 약 67초다. 단독 실행 시간을 합하면 직렬
스위트에서 Chisel이 차지하는 시간은 약 4분으로 추정된다.

Chisel 예제의 `command`는 모두 같은 한 줄이다. `build.sh`를 예제마다 복사하지 않고,
컴파일 과정은 Chisel 과정의 첫 장(`learn/chisel/module-io-and-connect`)이 한 번 설명한다.

`expect`가 없는 예제는 종료 코드 0을 요구한다. `expect.code: nonzero`인 예제는
`expect.stderr` 없이는 검사가 성립하지 않으므로 테스트가 그 자리에서 실패한다.
`waveform: true`인 예제는 파싱 가능한 VCD를 추가로 요구한다.

## 10. 묶음별 방침

| 묶음 | 방침 |
|---|---|
| `bsv/introduction` | **분리 완료.** 3개 — `cycle-boundary`, `guard-gap`, `overlap-scheduling` |
| `bsv/lexical-elements` | **분리 완료.** 9개 — 키워드 오용(오류), 토큰-주석 분할(오류), 정수·실수·문자열 리터럴, 짧은 팔진·16진 이스케이프(오류), 무관심 값, 지시어 |
| `bsv/packages` | 하나 유지. 여러 파일의 `import`/`export`가 주제 자체다 |
| `bsv/types` | **분리 완료.** 6개 — 폭 불일치(오류), 비트 폭, 부호 해석, 다형성, 크기 프로비소, `SizeOf` |
| `bsv/modules-and-interfaces` | **분리 완료.** 6개 — 값·액션·액션값 메서드, 암묵 조건, 오류 예제, 종합 |
| `bsv/user-defined-types` | **분리 완료.** 7개 — 동의어, 열거, 구조체, 태그 유니온, 패턴 매칭, 폭, 종합 |

Verilog 네 묶음은 묶음당 예제 4~6개, 모두 20개다. 의도한 실패는 `iverilog` 컴파일 오류만
쓴다. Icarus는 `$fatal` 보고를 stdout에 쓰므로 실행 중 실패는 `expect.stderr`로 고정할 수
없다.

Chisel 14개 묶음은 묶음당 예제 1~5개, 모두 38개다. 의도한 실패는 Scala 컴파일 오류나 `elaboration`
예외 하나마다 별도 예제로 두고, `expect.stderr`가 예외 클래스와 메시지를 함께 확인한다.
공식 Chisel 문서와 Apache-2.0 라이선스는 해당 장의 `provenance:`가 밝힌다.

## 11. 장의 순서

장의 순서는 `learn/<course>/course.yaml` 하나가 정한다. 예제 묶음, `example.yaml`,
장 frontmatter는 순서를 정하지 않는다.

```yaml
parts:
  - id: basics
    title: { en: Basics, ko: 기초 }
    chapters:
      - a-module-and-its-interface
      - bool-bit-and-functions
```

장 번호, 이전·다음 장, 과정 개요, 진행 상태, 실습의 관련 장 표시는 모두 이 목록에서
파생한다. URL에는 번호가 아니라 장 id가 들어가므로 순서를 바꿔도 링크와 저장된 진도가
유지된다.

## 12. 홈 화면의 데모

홈은 문서 색인이 아니라 **작동하는 첫 화면**이다. 예제 하나를 세 언어로 쓴 것을
코드·출력·파형과 함께 보여 준다. 자산은 `content/home/`에 있으며 `examples/`의
예제 묶음과 별개다.

```text
content/home/
├── demo.yaml       언어별 command, files, editable
├── preview.json    생성물. 각 언어가 마지막으로 출력한 내용과 VCD
├── bsv/  verilog/  chisel/
```

**첫 화면은 샌드박스를 호출하지 않는다.** `preview.json`에 담긴 결과를 그대로
그린다. 봇과 단순 방문이 실행 슬롯을 쓰지 않고, 백엔드가 잠시 죽어도 홈은 유지된다.
`실행`을 누른 사람만 `/api/lab/execute`에 닿는다.

```sh
node scripts/generate-home-preview.mjs   # preview.json 재생성
```

`tests/lab-home-demo.test.mjs`가 세 언어를 다시 실행해 `preview.json`과 대조한다.
녹화본은 사본이므로 갈라진다. 도구 버전이 바뀌거나 예제를 고치면 이 검사가 실패하며,
그때 위 명령으로 다시 만든다.

세 언어의 `count` 출력이 서로 달라지면 검사가 실패한다. 탭을 바꿔도 같은 회로여야
비교가 성립한다.

홈 데모는 `LabPanel`과 분리된 가벼운 컴포넌트다. 여러 파일 편집과 편집 상태 유지는
`전체 화면에서 열기`가 기존 패널로 넘긴다. 실행 요청과 VCD 분리는 두 화면이
`lib/lab/client.ts`를 함께 쓴다.

## 13. 현재 구현 상태

2026-10-21 디스크 기준 Learn은 Fundamentals 8장, BSV 24장, Verilog 13장,
Chisel 17장이다. Practice는 BSV 52개, Verilog 13개, Chisel 30개다.

| HDL | 예제 묶음 | 예제 |
|---|---:|---:|
| BSV | 16 | 66 |
| Verilog | 4 | 20 |
| Chisel | 14 | 38 |

전체 실행 예제는 124개다. 모든 예제는 교재의 home 장을 하나씩 가진다.

아직 구현하지 않은 것:

- 예제별 `provenance` 표시. 스키마와 로더는 값을 읽지만 화면에 표시하지 않는다.
  원 자료에서 가져온 예제가 실제로 생길 때 만든다.
- 실제 광고 마크업. `AdSlot`은 예제 사이에 놓을 수 있으나 아무것도 렌더링하지 않는다.
