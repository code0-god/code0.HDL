#!/bin/bash
set -euo pipefail
: "${WASM_BUILD_ROOT:?Set WASM_BUILD_ROOT to a fresh task-owned build directory}"
recipe=$(cd "$(dirname "$0")" && pwd)
output=${WASM_OUTPUT_DIR:-"$recipe/../../../public/wasm/iverilog/11.0-84b4ebe-1"}
image=code0-iverilog-wasm-builder:4.0.10-84b4ebe-1
container=code0-iverilog-wasm-build-$$
mkdir -p "$WASM_BUILD_ROOT" "$output"
docker build --platform linux/amd64 -t "$image" "$recipe"
docker run --rm --platform linux/amd64 --name "$container" --cpus=4 --memory=6g \
    -e EMCC_CORES=4 \
    -v "$WASM_BUILD_ROOT:/work" -v "$recipe:/recipe:ro" -v "$output:/output" \
    "$image" bash -c 'bash /recipe/build-in-container.sh && bash /recipe/package-source.sh'
