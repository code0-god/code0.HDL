#!/bin/bash
set -euo pipefail
ROOT=${1:-/tmp/code0-bsv-prototype-0N0aX3}
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HERE/../../../../.." && pwd)
export SOLVER_RAW=${SOLVER_RAW:-"$REPO/reports/bsv-browser-prototype-2026-10-25/solver"}
export HOME="$ROOT/toolchain/home" TMPDIR="$ROOT/toolchain/tmp"
. "$ROOT/toolchain/prefix-910/env"
unset STP_STUB
run() { python3 "$HERE/command.py" "$@"; }
BUILD="$ROOT/solver-build"
INSTALL="$ROOT/solver-install"
if [[ "${2:-}" != smoke ]]; then
  run archive-members "$AR" t "$INSTALL/stp/lib/libstp.a"
  run archive-symbols "$NM" -A -C "$INSTALL/stp/lib/libstp.a"
fi
run smoke-compile "$CC" -DBSC_STP_UNTIMED_ONLY -std=c11 -Wall -Wextra -Werror \
  -I"$INSTALL/stp/include" -c "$HERE/real-stp-smoke.c" -o "$BUILD/real-stp-smoke.o"
run smoke-link "$CXX" -fwasm-exceptions -mllvm -wasm-use-legacy-eh=false "$BUILD/real-stp-smoke.o" \
  -Wl,--whole-archive "$INSTALL/stp/lib/libstp.a" -Wl,--no-whole-archive \
  -L"$INSTALL/runtime/lib" -lc++ -lc++abi -lunwind \
  -lwasi-emulated-process-clocks -lwasi-emulated-signal \
  -Wl,-Map,"$BUILD/real-stp-smoke.map" -Wl,-z,stack-size=8388608 \
  -o "$BUILD/real-stp-smoke.wasm"
run smoke-run wasmtime run "$BUILD/real-stp-smoke.wasm"
run header-untimed "$CC" -E -P -DBSC_STP_UNTIMED_ONLY -x c \
  "$INSTALL/stp/include/stp_c_interface.h" -o "$BUILD/header.untimed.h"
run header-native "$CC" -E -P -x c \
  "$INSTALL/stp/include/stp_c_interface.h" -o "$BUILD/header.native.h"
for name in STP STPFFI; do
  run "$name-cpp" wasm32-wasi-ghc -E -cpp -optP-DBSC_STP_UNTIMED_ONLY \
    "$INSTALL/stp/HaskellIfc/$name.hs" -o "$BUILD/$name.untimed.hs"
done
if run finite-header "$CC" -DBSC_STP_UNTIMED_ONLY -std=c11 -Wall -Wextra -Werror \
  -I"$INSTALL/stp/include" -c "$HERE/finite-timeout.c" -o "$BUILD/finite-timeout.o"; then
  printf 'ERROR: finite timeout header unexpectedly accepted\n' >&2
  exit 1
fi
run finite-declaration "$CC" -c "$HERE/finite-timeout-link.c" -o "$BUILD/finite-timeout-link.o"
if run finite-link "$CXX" -fwasm-exceptions "$BUILD/finite-timeout-link.o" \
  "$INSTALL/stp/lib/libstp.a" -L"$INSTALL/runtime/lib" -lc++abi -lunwind \
  -lwasi-emulated-process-clocks -lwasi-emulated-signal -o "$BUILD/finite-timeout.wasm"; then
  printf 'ERROR: finite timeout symbol unexpectedly linked\n' >&2
  exit 1
fi
run final-audit python3 "$HERE/audit.py" "$ROOT"
