#!/bin/bash
set -euo pipefail
ROOT=${1:-/tmp/code0-bsv-prototype-0N0aX3}
REPO=$(cd "$(dirname "$0")/../../../../.." && pwd)
HERE="$REPO/infra/wasm/bsc/compiler/solver"
export SOLVER_RAW=${SOLVER_RAW:-"$REPO/reports/bsv-browser-prototype-2026-10-25/solver"}
export HOME="$ROOT/toolchain/home" TMPDIR="$ROOT/toolchain/tmp"
export PREFIX="$ROOT/toolchain/prefix-910" FLAVOUR=9.10
. "$PREFIX/env"
unset STP_STUB
run() { python3 "$HERE/command.py" "$@"; }
PORT="$ROOT/port/B-Lang-org-bsc-63665af"
BUILD="$ROOT/solver-build"
INSTALL="$ROOT/solver-install"
FLAGS="-DBSC_STP_UNTIMED_ONLY -D_WASI_EMULATED_SIGNAL -D_WASI_EMULATED_PROCESS_CLOCKS -I$BUILD/zlib-1.3.1"
LOGCC="python3 $HERE/command.py @ $CC $FLAGS"
LOGCXX="python3 $HERE/command.py @ $CXX -fwasm-exceptions -mllvm -wasm-use-legacy-eh=false $FLAGS"
LOGAR="python3 $HERE/command.py @ $AR"
case "${2:-build}" in
stage)
  test ! -e "$PORT"
  run create-directories mkdir -p "$ROOT/port" "$BUILD" "$INSTALL"
  run copy-source cp -R "$ROOT/solver-source/B-Lang-org-bsc-63665af" "$PORT"
  run apply-source-patch patch --batch -p1 -d "$PORT" -i "$HERE/untimed-library.patch"
  ;;
dependencies)
  run zlib-download curl -fL https://zlib.net/fossils/zlib-1.3.1.tar.gz -o "$BUILD/zlib-1.3.1.tar.gz"
  run zlib-checksum bash -c 'printf "%s  %s\n" 9a93b2b7dfdac77ceba5a558a580e74667dd6fede4585b91eefb60f03b72df23 "$1" | shasum -a 256 -c -' _ "$BUILD/zlib-1.3.1.tar.gz"
  run zlib-extract tar -xzf "$BUILD/zlib-1.3.1.tar.gz" -C "$BUILD"
  ;;
runtime-dependencies)
  for component in libcxxabi libunwind libcxx; do
    run "$component-download" curl -fL \
      "https://github.com/llvm/llvm-project/releases/download/llvmorg-21.1.8/$component-21.1.8.src.tar.xz" \
      -o "$BUILD/$component-21.1.8.src.tar.xz"
    run "$component-checksum" shasum -a 256 "$BUILD/$component-21.1.8.src.tar.xz"
    run "$component-extract" tar -xf "$BUILD/$component-21.1.8.src.tar.xz" -C "$BUILD"
  done
  ;;
runtime)
  run build-exception-runtime python3 "$HERE/runtime.py" "$ROOT"
  ;;
build)
  run ast-kinds make -C "$PORT/src/vendor/stp/src/AST" -j1 ASTKind.h ASTKind.cpp \
    OSTYPE=WASI MACHTYPE=arm64 "CC=$LOGCC" "CXX=$LOGCXX"
  run stp-build make -C "$PORT/src/vendor/stp/src" -j8 \
    OSTYPE=WASI MACHTYPE=arm64 "CC=$LOGCC" "CXX=$LOGCXX" "AR=$LOGAR" \
    AST/libast.a c_interface/c_interface.o extlib-constbv/libconstantbv.a \
    extlib-abc/libabc.a to-sat/libtosat.a STPManager/libstpmgr.a \
    simplifier/libsimplifier.a absrefine_counterexample/libabstractionrefinement.a \
    printer/libprinter.a sat/libminisat.a cpp_interface/libcppinterface.a parser/libparser.a
  run globals make -C "$PORT/src/vendor/stp/src/main" Globals.o \
    OSTYPE=WASI MACHTYPE=arm64 "CC=$LOGCC" "CXX=$LOGCXX" "AR=$LOGAR"
  ;;
clean)
  run clean-generated-stp make -C "$PORT/src/vendor/stp/src" clean OSTYPE=WASI MACHTYPE=arm64
  ;;
install)
  run install python3 "$HERE/install.py" "$ROOT"
  ;;
*)
  printf 'Unknown action: %s\n' "$2" >&2
  exit 2
  ;;
esac
