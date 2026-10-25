#!/bin/bash
set -euo pipefail
ROOT=/tmp/code0-bsv-prototype-0N0aX3
REPO=/Users/zerogod/Projects/code0.HDL
export PREFIX="$ROOT/toolchain/prefix-910"
export HOME="$ROOT/toolchain/home"
export TMPDIR="$ROOT/bsc-build/tmp"
export SOLVER_RAW="${SOLVER_RAW:-$REPO/reports/bsv-browser-prototype-2026-10-25/compiler/build}"
mkdir -p "$TMPDIR" "$ROOT/bsc-build/objects" "$SOLVER_RAW"
. "$PREFIX/env"
. "$REPO/infra/wasm/bsc/compiler/solver/linkage.sh"
REC="$REPO/infra/wasm/bsc/compiler/solver/command.py"
cd "$ROOT/port/B-Lang-org-bsc-63665af/src/comp"
python3 "$REC" make make bsc \
  OSTYPE=WASI MACHTYPE=arm64 WANT_TCL= \
  "GHC=bash $REPO/infra/wasm/bsc/compiler/bsc/ghc.sh -v" GHCJOBS=4 BSC_BUILD=NOOPT FVIA=-fasm \
  "BUILDDIR=$ROOT/bsc-build/objects" "TMPDIR=$TMPDIR" \
  "GHCMAKEFLAGS=--make bsc $REPO/infra/wasm/bsc/compiler/bsc/cwd.c -j4 -o $ROOT/bsc-build/bsc.wasm" \
  "STP_HS=$STP_HS" "STP_INC_FLAGS=$STP_INC_FLAGS" \
  "STP_LIB_FLAGS=$STP_LIB_FLAGS" \
  "YICES_HS=$YICES_HS" "YICES_INC_FLAGS=$YICES_INC_FLAGS" \
  "YICES_LIB_FLAGS=$YICES_LIB_FLAGS"
