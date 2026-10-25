#!/bin/bash
# Runs inside the pinned builder after a successful build.
set -euo pipefail
export LC_ALL=C TZ=UTC SOURCE_DATE_EPOCH=1767225600
cd /work/source
cp /work/source.tar.gz /output/upstream-source.tar.gz
cp COPYING /output/COPYING
mkdir -p /output/licenses
cp tgt-vvp/COPYING.lesser /output/licenses/LGPL-2.1.txt
cp vpi/mt19937int.c /output/licenses/mt19937int.c
sdk=/emsdk/upstream/emscripten
cp "$sdk/LICENSE" /output/licenses/emscripten.txt
cp "$sdk/system/lib/libc/musl/COPYRIGHT" /output/licenses/musl.txt
cp "$sdk/system/lib/libcxx/LICENSE.TXT" /output/licenses/libcxx.txt
cp "$sdk/system/lib/libcxxabi/LICENSE.TXT" /output/licenses/libcxxabi.txt
cp "$sdk/system/lib/compiler-rt/LICENSE.TXT" /output/licenses/compiler-rt.txt
cp "$sdk/system/lib/dlmalloc.c" /output/licenses/dlmalloc.c
tar --sort=name --mtime="@$SOURCE_DATE_EPOCH" --owner=0 --group=0 --numeric-owner \
    -C /recipe -cf - Dockerfile ubuntu.sources.list build.sh build-in-container.sh \
    package-source.sh port.patch static-vpi.h compiler.mk target.mk vpi.mk \
    runtime.mk preprocessor.mk smoke.mjs README.md | gzip -n > /output/build-recipe.tar.gz
cd /output
sha256sum *.mjs *.wasm COPYING toolchain-version.txt upstream-source.tar.gz \
    build-recipe.tar.gz licenses/* > SHA256SUMS
