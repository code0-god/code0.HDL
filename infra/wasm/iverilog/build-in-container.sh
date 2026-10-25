#!/bin/bash
set -euo pipefail
export LC_ALL=C TZ=UTC SOURCE_DATE_EPOCH=1767225600
export TMPDIR=/work/tmp EM_CACHE=/work/emscripten-cache
mkdir -p "$TMPDIR" "$EM_CACHE" /output
source_sha=1e1ef976e3e4faa505477eec9fb06185848a5eca29cee3fe1f2d1e6a5d900c79
source_commit=84b4ebee0cfcda28a242d89a07020cd70b1d3e7f
cd /work
if [[ ! -f source.tar.gz ]]; then
    curl -fL --retry 2 "https://codeload.github.com/steveicarus/iverilog/tar.gz/$source_commit" -o source.tar.gz
fi
printf '%s  source.tar.gz\n' "$source_sha" | sha256sum --check
mkdir source
tar -xzf source.tar.gz --strip-components=1 -C source
cd source
patch --batch --fuzz=0 -p1 < /recipe/port.patch
cp /recipe/static-vpi.h .
sh autoconf.sh
cp /usr/share/misc/config.sub /usr/share/misc/config.guess .
emconfigure ./configure --host=wasm32-unknown-emscripten --build=x86_64-pc-linux-gnu \
    --prefix=/usr/local CC_FOR_BUILD=gcc CPP_FOR_BUILD="gcc -E" CFLAGS=-O2 CXXFLAGS=-O2 \
    ac_cv_lib_readline_readline=no ac_cv_lib_readline_add_history=no \
    ac_cv_lib_history_add_history=no ac_cv_lib_termcap_tputs=no \
    ac_cv_lib_z_gzwrite=no ac_cv_lib_bz2_main=no ac_cv_lib_bz2_BZ2_bzdopen=no \
    ac_cv_lib_pthread_pthread_create=no
make -j4 version_tag.h
export WASM_FLAGS="-O2 -sMODULARIZE=1 -sEXPORT_ES6=1 -sENVIRONMENT=web,worker,node -sINVOKE_RUN=0 -sEXPORTED_RUNTIME_METHODS=FS,callMain -sALLOW_MEMORY_GROWTH=1 -sMAXIMUM_MEMORY=268435456 -sINITIAL_MEMORY=33554432 -sSTACK_SIZE=4194304 -sEXIT_RUNTIME=1 -sFILESYSTEM=1"
make -j4 -C ivlpp -f Makefile -f /recipe/preprocessor.mk wasm
make -j4 -C tgt-vvp -f Makefile -f /recipe/target.mk wasm-target.a
make -j4 -C vpi -f Makefile -f /recipe/vpi.mk wasm-vpi.a
make -j4 -f Makefile -f /recipe/compiler.mk wasm
make -j4 -C vvp -f Makefile -f /recipe/runtime.mk wasm
cp COPYING /output/COPYING
emcc --version > /output/toolchain-version.txt
autoconf --version >> /output/toolchain-version.txt
dpkg-query -W autoconf autotools-dev bison flex gperf >> /output/toolchain-version.txt
cd /output
sha256sum ivlpp.mjs ivlpp.wasm ivl.mjs ivl.wasm vvp.mjs vvp.wasm COPYING toolchain-version.txt > SHA256SUMS
printf 'BUILD_COMPLETE\n'
