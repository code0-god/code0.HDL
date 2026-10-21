# code0.HDL 전수 교열 결과

검토일: 2026-10-21

기준 및 작업 시작 시 확인한 `origin/main`: `b28dfbc98b359ceda495e4db124984899eda0d71`

작업 브랜치: `editorial/full-site-copyedit`

이 문서는 교열 검토 종료 시점의 스냅샷입니다. 아래 HEAD·미커밋·원격 게시 상태는
후속 승인된 커밋과 main 반영 전의 기록이며, 게시 이후 상태는 Git 이력을 따릅니다.

**759개 파일을 실제 문맥으로 검토했습니다. 검토 대상 305개를 수정하고 454개를 유지했습니다.**
기본 자동 수집 대상은 752개이며, 교정 과정에서 대응 overlay와 함께 고친 영어 HDL 주석
원본 7개를 추가했습니다. 미검토 파일은 없습니다. 유지한 파일도 파일별 이유와 대조한 조건을
감사표에 기록했습니다. 본문을 일괄 재작성하거나 정규식 결과로 검토 완료를 채우지 않았습니다.

정적 검사·UI·빌드·전수 브라우저 행렬은 통과했습니다.
최초 전체 `npm test`는 1,800초 상한으로 종료되었습니다. 관측한 Chisel 실패 13건은 분리
재실행에서 통과했고, 후속 lab 두 파일도 14건 통과했습니다. 최초 전체 명령을 정상 종료로
보고하지 않으며, 일시 실패의 확정 원인은 밝혀지지 않았습니다.

## 1. 전체 검토 결과

파일 수는 페이지뿐 아니라 metadata·주석 overlay·화면 문자열·작성 문서를 포함합니다.
공유 UI/metadata의 locale은 `KO/EN`, 개별 원고는 `KO` 또는 `EN`으로 기록했습니다.

| 영역 | 전체 | 실제 검토 | 수정 | 유지 | 미검토 | 확정 미해결 |
|---|---:|---:|---:|---:|---:|---:|
| 공통 기초 | 27 | 27 | 17 | 10 | 0 | 0 |
| BSV 교재·예제 metadata·주석 | 160 | 160 | 56 | 104 | 0 | 0 |
| Verilog 교재·예제 metadata·주석 | 68 | 68 | 33 | 35 | 0 | 0 |
| Chisel 교재·예제 metadata·주석 | 107 | 107 | 31 | 76 | 0 | 0 |
| Practice 본문·metadata·추가 주석 | 286 | 286 | 142 | 144 | 0 | 0 |
| 사이트 안내·작성 문서 | 12 | 12 | 7 | 5 | 0 | 0 |
| UI·지원 소스 | 99 | 99 | 19 | 80 | 0 | 0 |
| **합계** | **759** | **759** | **305** | **454** | **0** | **0** |

확정 미해결은 이번 검토에서 확인한 교정 오류를 셉니다. 추가 실험 범위와 전체 테스트 명령의
시간 제한은 8절에 따로 기록하며, 모든 프로그램 변형을 검증했다는 뜻이 아닙니다.

MDX는 현재 디스크에서 다시 수집한 **320개, 각 locale 160개**입니다.

| MDX 영역 | KO | EN |
|---|---:|---:|
| 공통 기초 8장 | 8 | 8 |
| BSV 24장 | 24 | 24 |
| Verilog 13장 | 13 | 13 |
| Chisel 17장 | 17 | 17 |
| Practice 95문제: BSV 52 / Verilog 13 / Chisel 30 | 95 | 95 |
| 소개·라이선스·개인정보 | 3 | 3 |
| **합계** | **160** | **160** |

`inventory.json`은 기본 752개와 추가 주석 7개를 구분합니다.
`review-results.csv`는 759개 경로를 중복 없이 포함하며 문체·명료성·용어·기술 판단,
실제 조치, 유지 이유, 양언어 대조와 검증 범위를 기록합니다.
최종 `reviewed`와 `verified`는 각각 **759/759**이며, 유지 사유나 검증 범위가 빈 행은 없습니다.
`verified`는 명시한 수정 후 검증 범위를 뜻하며 모든 가능한 코드 변형을 실행했다는 뜻이 아닙니다.
분야별 `reviews/*.json`은 통합 전 checkpoint이므로 당시의 `verified: false`와 pending 기록을
보존했습니다. 최종 CSV와 이 요약의 실제 통합 결과가 우선합니다.

## 2. 대표 문체·명료성 교정

`editorial-cases.md`에 **17건**의 파일·절, 수정 전·후 구절, 이유, 기술 설명 변경 여부를
기록했습니다. 모두 기준 커밋의 원문과 최종 파일을 직접 대조했습니다.
공통 기초 2건, BSV·Verilog·Chisel 각각 3건, Practice 3건, UI 3건입니다.

예를 들어 “세 가지 글”을 요구사항·설계 코드·테스트벤치로 풀어 쓰고,
레지스터 상태 관찰과 value method가 허용하는 계산을 구분했습니다.
무조건 실행·무조건 출력 변화·모든 신호가 x라는 표현에는 실제 성립 조건을 붙였습니다.
시작 코드와 실행·제출 안내를 실제 화면에 맞췄으며, 맞는 문장을 새 형식으로 강제하지 않았습니다.

## 3. 기술 정확성 교정과 보존

상세 이유·규칙·공식 출처·최소 실험은 `technical-issues.md`와 분야별 JSON에 있습니다.

- 논리 모델과 물리 전압, 진리표 등가와 지연·면적·전력의 차이를 구분했습니다.
- BSV 가드·implicit condition·실제 실행, write shadowing·읽기/쓰기 순환·urgency를 분리했습니다.
- 같은 id를 가진 두 width-proviso가 서로 다른 원본과 Practice 배치를 선택하도록 고쳤습니다.
  첫 앵커와 기존 주소를 보존하고 충돌한 후속 앵커와 구주소 매핑을 명확히 했습니다.
- 잘못된 `runtime: language` 한 필드만 `bsv`로 교정했습니다.
- Percent의 실제 10배 단위와 기존 `basisPoints` 이름을 구분했습니다. 산술·폭·출력 표식·채점은
  바꾸지 않았습니다.
- Verilog의 X 마스킹·식 폭·signed 조건·nonblocking 관찰 시점·FIFO 수락 조건을 명시했습니다.
- Chisel 신호와 시뮬레이션 모델, `log2Ceil`과 유효 인덱스, Mux1H의 정확히 한 선택자 조건,
  메모리·handshake·retiming의 관찰 기준을 구분했습니다.

보존 비교는 **변경 MDX 239개, metadata 23개, 주석만 바꾼 실행 소스 7개**에서 통과했습니다.
코드 블록·절 ID·정답 위치와 값·예측 입력·Ref/lab 속성·예제 ID/파일·YAML 동작 필드를 비교했습니다.
의도한 runtime 한 필드를 제외한 기계 계약은 그대로입니다. 진도 저장 코드와 private grader
파일도 변경하지 않았습니다. 영어 주석과 KO overlay 키는 함께 고쳤습니다.

## 4. 용어와 집필 규약

`terminology-audit.md`에 확정 용어·기술 동사·예외·보존한 식별자를 구분했습니다.
합니다체, 학습 지시의 하세요/해 보세요, 독립적인 영어 원고를 유지합니다.
문법 절은 규칙으로, 설계 문제는 동기·관찰로 시작할 수 있도록 `STYLE-ko.md`를 고쳤습니다.
비유를 단어만 보고 금지하지 않고 적용 범위와 실제 동작을 함께 설명하도록 했습니다.

조합 회로·순차 회로·클록 에지·비트 폭·자리올림·테스트벤치·시작 코드 등을 맞췄습니다.
`rule`, `method`, `ActionValue`, `RegNext`, `Wire`, `Bundle`, `Vec`, `valid`, `ready`와
실제 파일·변수·명령은 번역하지 않았습니다.
참조를 확인한 미사용 수업/레퍼런스 copy 키만 제거했으며 legacy URL·진도 마이그레이션은 보존했습니다.
작성 문서의 현재 수치는 2026-10-21 기준으로 고치고 과거 BSV 16장/50문제 기준선은 날짜·목적을
밝힌 역사적 기록으로 구분했습니다. 정책·라이선스의 실제 뜻을 바꾸는 새 조항은 추가하지 않았습니다.
지정한 `STYLE-ko.md`, `AUTHORING.md`, `EXAMPLES.md`, `PRODUCT.md`, `README.md`,
`DESIGN.md` 여섯 파일도 모두 실제 문맥으로 검토했습니다. 각 파일의 수정·유지는 감사표에 구분했습니다.

## 5. KO/EN 교차 검토

62개 장과 95개 문제의 양언어 목표·조건·요구 동작·관찰 시점·힌트·완료 조건을 실제 코드와
대조했습니다. 양언어 활동 **308쌍**의 질문·선택지·정답·해설도 문맥으로 비교했습니다.
정답 판정은 기계 값/선택 위치 보존 검사로 따로 확인했습니다.
문장 수와 순서를 맞추는 직역은 하지 않았습니다.

구조 검사는 **0오류**입니다. 문체·용어·과거 명칭 후보 **1,134건**은 실패 조건이 아닙니다.
규약의 나쁜 표현 인용, 코드 식별자·Reference 파일명·legacy 경로, 짧은 표·주석의 평서형,
통용 구조명과 설명/실수 절의 교육적 반복 등을 문맥으로 판별했습니다.
이 수치를 미해결 문체 오류 수나 자동 의미 증명으로 보고하지 않습니다.

## 6. 회귀 검증

실제 명령과 상태는 `verification-results.json`에 있습니다. 아래 수치는 중복 실행을 포함하므로
합산해 고유 테스트 총수로 사용하지 않습니다.

| 검사 | 결과 |
|---|---|
| `npm run typecheck` | 통과. 최종 생성 경로 복원 후에도 통과 |
| `npm run check` | 통과: Practice 69 / Learn 40 / 관련 정적 검사 138 |
| `npm run test:practice` | 마지막 한국어 rail 보정 뒤에도 69 통과 |
| `npm run test:ui` | 최종 63 통과. 실제 식별자 rect·어절 경계·교체 경고 회귀 포함 |
| `npm run build` | 423/423 정적 페이지 생성, exit 0 |
| `npm run check:editorial` | 구조 오류 0 |
| `node --experimental-strip-types --test tests/learn-editorial.test.mjs` | 5 통과 |
| `node --test tests/lab-comment-overlays.test.mjs` | 최종 주석 반영 후 102 통과 |
| `node --experimental-strip-types reports/editorial/protected-checks.mjs` | 239 MDX / 23 metadata / 7 주석 소스 보존 통과 |
| `node --experimental-strip-types reports/editorial/technical-checks.mjs --piston` | 유한 모델 및 실제 최소 실험 11건 통과 |
| 최초 전체 `npm test` | **1,800초 상한으로 종료, exit 1** |
| 최초 실패 Chisel 예제 분리 재실행 | 1건 + 12건, 합계 13건 통과 |
| `node --test --test-concurrency=1 tests/lab-practice-pages.test.mjs tests/lab-shutdown.test.mjs` | 후속 14건 통과 |
| 전수 브라우저 행렬 | 346경로/locale, 1,384상태, 상단·하단 2,768 PNG |
| 집중·상태별 브라우저 근거 | 중간 예제 16 PNG + 추가 상태 32 PNG |

실제 실행 환경은 로컬 Piston의 등록 runtime 기준 BSV 2026.1.0, Icarus 11.0.0,
Chisel 6.7.0, lab 1.0.0입니다. app은 localhost:3410에서 실행했고 두 실행 역할은 로컬 Piston을
서로 다른 job으로 호출했습니다. 이 검증을 운영 배포나 운영 인프라 역할 분리 검증으로 확대하지 않습니다.

최소 실험은 placeholder 170, 사용자 정의 Literal의 1000/1010·범위 1/0, Verilog x/z와 갱신 뒤
관찰, import-before-export, limit 7의 0~4·종료 5, BDPI 누락 심벌의 127,
shadowing·독립 쓰기·urgency·읽기/쓰기 순환·한 rule의 이중 쓰기를 확인했습니다.
의도한 오류도 정확한 종료 코드와 진단을 검사했으며 단순 nonzero를 성공으로 취급하지 않았습니다.

## 7. 브라우저와 독립 검토

320개 MDX 전체에 홈·과정·실습 목록·검색 무질의/질의·404를 더한 346개 경로/locale를
375px 실제 모바일 에뮬레이션과 1440px 데스크톱, light/dark로 렌더링했습니다.
각 상태의 상단·하단 PNG를 남겼습니다. HTTP 상태, locale, 제목, 페이지 넘침, 보이는 텍스트 잘림,
로컬 리소스 실패, PNG signature와 크기를 검사했습니다. Practice는 CodeMirror의 실제 줄과 폭을
MutationObserver로 확인한 뒤 캡처합니다. 과정 첫 화면은 임시 프로필의 방문 기록을 비워 시작 상태로
확인합니다.
코드·표의 의도적인 내부 가로 스크롤은 페이지 넘침과 구분했습니다.

검색 16상태의 초기 경고는 실제 문구 잘림이 아니라 `sr-only` 접근성 label의 의도한 1×1
클리핑이었습니다. 화면과 computed CSS를 확인한 뒤 검출기만 고치고 그 16상태를 다시 캡처했습니다.
검색 접근성 레이블이나 그 CSS를 제거하지 않았습니다.

초기 독립 시각 검토에서 기존 목차·실습 rail·운영 안내의 한국어 줄바꿈과 편집기 로딩 전 캡처를
발견했습니다. 추가 실제 동작 검증에서는 예제 교체 경고의 고아 글자도 확인했습니다.
필요한 네 컴포넌트의 어절 경계와 중간점 뒤의 줄바꿈 기회만 고쳤습니다. 식별자·표시 textContent,
라우팅·진도·명령 계약은 유지했습니다. 이 보정 뒤 새 빌드에서 행렬과 상태 화면을 다시 캡처했습니다.
두 width-proviso는 양언어·양너비·양테마의 중간 위치 16장을 추가했습니다.
실제 오답 채점, 수정 보존·교체 확인, 실제 방문 후 이어 읽기, 임시 진도 fixture의 모두 정답
문구는 32장으로 보강했습니다. 모두 정답 fixture는 실제 질문 ID와 저장 형식을 사용했으며,
문제 판정 자체의 실제 조작은 별도의 렌더링 테스트가 검사했습니다.

최종 독립 검토에서는 모바일 교체 확인창 네 장이 열기 애니메이션 중 캡처됐음을 발견했습니다.
제품 코드는 바꾸지 않고 그 네 장만 `CSSAnimation.finished` 뒤에 다시 촬영했습니다.
고정 sleep 없이 종료 신호를 기다린 뒤 opacity 1, identity transform,
375×900 화면에서 중앙 정렬된 327×640 창을 검사했습니다. 보정한 기록은 상태 manifest의
`mobileDialogRetakes`와 각 행의 `metric.dialog`에 있습니다.

- 근거: `/tmp/code0-editorial-evidence/browser-results.json`
- 추가 상태 근거: `/tmp/code0-editorial-state-evidence/state-results.json`
- 최종 빌드: `nGSTer9R13rZonjCExyqi`
- 독립 기능 검토: **PASS**. 초기 전체 상태·PNG 무결성과 124개 장/locale 앵커를 대조했습니다.
  이후 어절 경계 보정은 최종 렌더링 테스트와 새 시각 검토에서 확인했습니다.
- 독립 시각 검토: **PASS**, `qa-visual.md`. PNG 2,816개 무결성, 실제 직접 확인 48개 이미지 버전
  (44개 경로, 보정 버전 4개 포함). 모바일 애니메이션 중 프레임 네 장의 근거 차단 사항은 보정 뒤 해소됐습니다.
- 직접 본 이미지 수와 전체 자동 검증 수를 구분합니다. 모든 PNG 픽셀을 사람이 읽었다고 주장하지 않습니다.

## 8. 잔여 및 검증 한계

미검토 대상 파일은 **0개**입니다. 확인한 교정 대상의 확정 오류를 미수정으로 남기지는 않았습니다.
다만 다음 검증 한계는 남습니다.

1. 최초 전체 `npm test`의 exit 0은 얻지 못했습니다. 관측한 실패와 뒤쪽 두 파일의 분리 결과는
   통과했지만, 최초 실패의 확정 원인이나 전체 명령의 성공을 대신하지 않습니다.
2. 기존 inline 변형의 모든 compiler-version 진단을 각각 새로 재현하지 않았습니다.
   BSV macro/StmtFSM/attribute/BVI 및 일부 pattern/loop 변형의 exact 진단,
   Icarus race의 특정 출력 순서와 최적화된 VCD 별칭 전체는 테스트 범위의 한계입니다.
   이를 새로운 언어 보장으로 단정하거나 강화하지 않았습니다.
3. `basisPoints`와 `basis points` 출력은 공개 계약의 기존 이름입니다. 실제 단위는 본문·주석에
   명시했습니다. 이름·산술·폭·채점의 동시 마이그레이션은 수행하지 않았습니다.
4. YAML/JSON language server는 설치되어 있지 않았습니다. 실제 parser·스키마·overlay 검사를
   사용했고 핵심 TypeScript 세 파일의 LSP 진단은 깨끗했습니다. Node의 module-type 경고는 남습니다.
5. 기존 lab 페이지 검사에는 readiness polling, shutdown 검사에는 100ms 종료 race가 있습니다.
   이번 실행은 통과했으나 이 기존 테스트 구조의 결정성을 새로 보장하지 않습니다.
6. 유효한 inventory에서는 나타나지 않는 Example의 누락 파일 안내는 소스 대조로 확인했습니다.
   실제 페이지에 잘못된 파일 참조를 심어 오류 화면을 만들지는 않았습니다.

문체·양언어 의미 판단은 자동 검사 결과로 대체하지 않았으며,
모든 가능한 프로그램·코드 변형의 동작을 증명했다는 의미로 검증 범위를 넓히지 않았습니다.

## 9. 브랜치·커밋·PR·변경 파일

- 브랜치: `editorial/full-site-copyedit`
- 기준/HEAD: `b28dfbc98b359ceda495e4db124984899eda0d71`
- 이번 작업의 새 커밋: 없음. 변경은 작업 트리에 있습니다.
- PR: 생성하지 않았습니다.
- 원격 push·main 병합·운영 배포: 수행하지 않았습니다.
- 전체 수정·추가 파일: **341개**, `changed-files.md`. 검토 대상 305개 외의 검사 도구·테스트·보고서 36개도 포함합니다.

## 10. 산출물

- `inventory.json`: 기본·추가 대상과 최신 파일 목록.
- `review-results.csv`: 759개 파일별 실제 판단과 최종 검증 범위.
- `editorial-cases.md`: 직접 대조한 전후 사례 17건.
- `terminology-audit.md`: 용어·기술 동사·UI·식별자 보존 원칙.
- `technical-issues.md`, `reviews/*.json`: 기술 수정의 이유·규칙·출처·대조 근거.
- `verification-results.json`, `qa-functional.md`, `qa-visual.md`: 명령·상태·독립 검토.
- `changed-files.md`: 저장소 전체 변경 경로.
- `technical-checks.mjs`, `protected-checks.mjs`, `browser-check.mjs`: 재현 가능한 검증 도구.
