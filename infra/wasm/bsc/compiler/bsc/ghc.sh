#!/bin/bash
set -euo pipefail
exec python3 /Users/zerogod/Projects/code0.HDL/infra/wasm/bsc/compiler/solver/command.py \
  @ /tmp/code0-bsv-prototype-0N0aX3/toolchain/prefix-910/wasm32-wasi-ghc/bin/wasm32-wasi-ghc "$@"
