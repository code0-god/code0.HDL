# BSV 브라우저 실행 프로토타입

기존 BSV 소스를 브라우저의 전용 Worker에서 실제 BSC/STP로 Verilog로
컴파일하고, 기존 Icarus 11 WASM 엔진으로 시뮬레이션합니다.
`browser/`의 프로토타입 페이지는 제품 Run과 분리한 로컬 검증 하네스입니다.
제품 Run은 `browser/product-worker.ts`를 사용하며, 자산 패키징과 Worker
재빌드 방법은 [제품 자산 문서](product/README.md)에 정리되어 있습니다.

## 검증한 경로

```text
같은 페이지
  → 새 전용 Worker
  → BSC 2026.07.1 + 실제 STP
  → 생성된 Verilog + 같은 릴리스의 main.v/primitive
  → Icarus 11 WASM
  → stdout / stderr / VCD
  → Worker 종료
```

`browser/verify.mjs`는 원본 cycle-boundary, overlap-scheduling, BSV 프리셋,
새로운 잘못된 BSV 입력을 실행합니다. 기대 출력, 스케줄, 진단과 실제
VCD의 CLK/count 변화가 맞는지 확인합니다. 컴파일 단계의 Stop,
즉시 재실행, 다음 작업에 이전 파일이 없는지도 검사합니다.
페이지와 Worker의 실제 CDP 요청을 모두 관찰하며, 정적 서버에는
컴파일 API가 없습니다.

## 로컬 재실행

검증 환경은 macOS ARM64, Bun CLI 1.4.2와 실제 Chrome입니다.
저장소 루트의 기존 npm 의존성과 이 디렉터리의 고정 의존성을 사용합니다.
이미 패키징된 `dist/assets`는 빌드 scratch 정리 후에도 보존합니다.

```sh
bun install --cwd infra/wasm/bsc --frozen-lockfile
bun infra/wasm/bsc/browser/build.mjs
BSV_REPORT="$(mktemp -d "$PWD/reports/bsv-browser-prototype-2026-10-25/browser-replay.XXXXXXXX")" \
  bun infra/wasm/bsc/browser/verify.mjs
```

성공 시 `BSV_BROWSER_PROTOTYPE_PASS`와 함께 원시 결과 JSON, VCD,
네트워크/Worker 기록, 1440px 및 375px 스크린샷을 지정 디렉터리에 남깁니다.
새 증거 디렉터리를 사용하여 기존 기록을 덮어쓰지 않습니다.

수동 확인용 정적 서버도 실행할 수 있습니다.

```sh
bun infra/wasm/bsc/browser/server.mjs
```

출력된 loopback 주소의 같은 페이지에서 `bsvPrototype.run(request)`와
`bsvPrototype.stop()`을 사용합니다. request는 `entry`, `top`, `files`
필드와 선택적 `showSchedule` 필드를 받습니다. 검증 JSON의 `request`가
완전한 입력 예시이며, 자동 하네스가 이 API를 직접 실행합니다.
사용한 서버는 Ctrl+C로 종료합니다.

## 고정 입력

| 구성 요소 | 고정 버전 |
| --- | --- |
| BSC / vendored STP | `63665af1d123270f508d1af0d775a7d243d7eb4f`, `2026.07.1` |
| BSV Libraries / Verilog | 같은 `2026.07.1` 공식 릴리스 |
| GHC WASM | `9.10.3.20260731` |
| ghc-wasm-meta | `8079eb96bbc63823d99ad8acaff0765532625474` |
| WASI SDK / LLVM | `29.0` / `21.1.8` |
| libc++abi / libunwind | 원본 LLVM `21.1.8`, 실제 WASM 예외 처리 |
| Wasmtime | `49.0.0` |
| zlib 헤더 | 원본 `1.3.1` |
| browser_wasi_shim | `0.4.2`, `bun.lock`으로 고정 |
| 시뮬레이터 | 기존 `public/wasm/iverilog/11.0-84b4ebe-1` |

컴파일러는 54,619,930 bytes이며 SHA-256은
`8264753692095395005feb4e6fd2563f1cedaef7016bd78f718508ffe913b33b`입니다.
`dist/assets/manifest.json`은 실제 컴파일러와 234개 라이브러리/primitive
파일의 해시를 담습니다. `COPYING`과 `LICENSES/`에는 BSC, STP,
LLVM 예외 런타임, GHC 구성 요소 및 비활성 Yices 링크의 고지를 보존합니다.

## 컴파일러 재빌드

이 레시피는 현재 macOS 워크스페이스와 고정 로컬 경로를 대상으로
검증했습니다. `compiler/bsc`의 스크립트에는 아래 ROOT와 저장소 절대
경로가 들어 있으므로, 그대로 재현할 때 같은 경로를 사용합니다.
다른 호스트로의 이식이나 비트 단위 동일성 재빌드는 검증 범위가 아닙니다.

아카이브는 결과 디렉터리의 `retained/sources/`와 해시 목록에 보존합니다.
전체 도구체인 다운로드는 `toolchain/restore.sh`가 고정 메타 아카이브를
검증하고 수행합니다. 전역 설치는 하지 않습니다.

```sh
ROOT=/tmp/code0-bsv-prototype-0N0aX3
EVIDENCE="$PWD/reports/bsv-browser-prototype-2026-10-25"
RUN="$(mktemp -d "$EVIDENCE/rebuild.XXXXXXXX")"
SOURCES="$EVIDENCE/retained/sources"
S=infra/wasm/bsc/compiler/solver

# ROOT가 없는 새 상태에서 시작합니다. 기존 빌드에 stage를 덮어쓰지 않습니다.
mkdir -p "$ROOT/solver-source" "$ROOT/native/dl" "$ROOT/native/rel"
cp "$SOURCES/bsc-pinned.tar.gz" "$SOURCES/yices-pinned.tar.gz" "$ROOT/solver-source/"
tar -xzf "$ROOT/solver-source/bsc-pinned.tar.gz" -C "$ROOT/solver-source"
tar -xzf "$ROOT/solver-source/yices-pinned.tar.gz" -C "$ROOT/solver-source"
cp "$SOURCES/bsc-2026.07.1-macos-26.tar.gz" "$ROOT/native/dl/"
tar -xzf "$ROOT/native/dl/bsc-2026.07.1-macos-26.tar.gz" -C "$ROOT/native/rel"
bash infra/wasm/bsc/toolchain/restore.sh "$ROOT/toolchain" "$RUN/toolchain"

export SOLVER_RAW="$RUN/solver"
bash "$S/build.sh" "$ROOT" stage
bash "$S/build.sh" "$ROOT" dependencies
bash "$S/build.sh" "$ROOT" runtime-dependencies
bash "$S/build.sh" "$ROOT" runtime
bash "$S/build.sh" "$ROOT" build
bash "$S/build.sh" "$ROOT" install
bash "$S/verify.sh" "$ROOT"

SOLVER_RAW="$RUN/bsc-build" python3 "$S/command.py" build \
  bash infra/wasm/bsc/compiler/bsc/build.sh
BSC_RAW="$RUN/bsc-gates" SOLVER_RAW="$RUN/bsc-gate-launch" \
  python3 "$S/command.py" gates python3 infra/wasm/bsc/compiler/bsc/gates.py

bun infra/wasm/bsc/browser/package-assets.mjs \
  "$ROOT/bsc-build/bsc.wasm" \
  "$ROOT/native/rel/bsc-2026.07.1-macos-26/lib" "$ROOT"
```

네이티브 BSC와 Icarus 13은 기준 결과를 만드는 데만 사용합니다.
브라우저 실행은 네이티브 프로그램, Piston 또는 서버 컴파일을 호출하지
않으며, 실제 시뮬레이터는 기존 Icarus 11 WASM입니다.

## 보존한 의미와 한계

- STP의 실제 SAT 엔진, 쿼리 본문, push/pop, 결과·중단 검사는 유지합니다.
  실제 C API 테스트는 SAT=0, UNSAT=1, pop 후 SAT=0을 검증합니다.
- `BSC_STP_UNTIMED_ONLY`는 BSC가 사용하지 않는 유한 타임아웃 API와
  CLI 타이머만 제외합니다. 유한 API는 헤더와 링크에서 거부됩니다.
  매크로가 없는 네이티브 경로는 원본을 유지합니다.
- Yices는 비활성 링크용 원본 stub입니다. 실제 컴파일은 `-sat-stp`를
  명시하며, Yices/default 선택은 기존 S0081로 실패해야 합니다.
- Worker의 전체 작업 제한은 기존 120초입니다. Stop/제한 시간에는
  Worker 전체를 종료합니다. STP의 CPU 시간 타이머를 흉내 내지 않습니다.
- BSV 출력은 네이티브 명령과 같은 Verilog 2005로 시뮬레이션합니다.
  공유 엔진의 새 내부 인수만 사용하며, 기존 제품 Worker는 기본 2012를
  유지합니다. 경고나 stdout을 필터링하지 않습니다.
- `cwd.c`는 실제 libc cwd를 `/work`로 설정하여 BSC 경로 인코딩을
  바로잡습니다. 오류 문자열을 다시 쓰지 않습니다.
- 지원 범위는 합성된 Empty top의 CLK/RST 기반 검증 예제입니다.
  전체 BSV 코퍼스, Bluesim, 외부 명령, FFI 디버그/출력 API, 실제 휴대전화,
  브라우저 전체 RAM/peak는 검증하지 않았습니다.
- 컴파일 직후 관찰한 WASM 선형 메모리는 성공 사례에서
  290.3125–293.125 MiB였습니다. 전체 브라우저 사용량이나 최소 RAM이 아닙니다.

원시 명령·종료 코드·stdout/stderr와 실패 이력은
`reports/bsv-browser-prototype-2026-10-25/`에 있습니다.
