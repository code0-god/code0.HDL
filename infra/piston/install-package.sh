#!/usr/bin/env bash
#
# Assemble a custom Piston package inside the running container.
#
# Piston's own build pipeline is not used. A package is just a directory laid
# out the way ppman expects, and this script produces that layout from the
# scripts kept in packages/<name>/ plus toolchains fetched from upstream.
#
# Usage:  ./install-package.sh bsv
#         ./install-package.sh chisel
#
# Three details are load-bearing and each one was learned by breaking it:
#   * the version directory must be valid semver — "2026.01" makes the API
#     throw "Cannot read property 'raw' of null"
#   * pkg-info.json must exist alongside metadata.json or the container
#     crash-loops on boot
#   * .env must exist with absolute paths; Piston reads it instead of sourcing
#     the environment script, and its absence is a 500 at execute time
#
set -euo pipefail

CONTAINER=${PISTON_CONTAINER:-piston_api}
HERE=$(cd "$(dirname "$0")" && pwd)
CACHE="$HERE/.cache"
mkdir -p "$CACHE"
. "$HERE/verified-download.sh"

BSC_URL=https://github.com/B-Lang-org/bsc/releases/download/2026.01/bsc-2026.01-centos-7.9.2009.tar.gz
# Upstream checksum discussion: https://github.com/B-Lang-org/bsc/discussions/946
BSC_SHA256=6ca042bfb7b536ee23e9cffca2d3b8fbe72b851c6628c0b97f6ac9558291bc3e
FIRTOOL_URL=https://github.com/llvm/circt/releases/download/firtool-1.154.0/firrtl-bin-linux-x64.tar.gz
# Upstream checksum asset: https://github.com/llvm/circt/releases/download/firtool-1.154.0/firrtl-bin-linux-x64.tar.gz.sha256
FIRTOOL_SHA256=11eed2d6487bd547fc024905d9f92b205e5f69d4967668f5eb0ce1a91a91da8b

die() { echo "error: $*" >&2; exit 1; }

fetch() {
    local url=$1 filename=$2 expected=$3
    local out="$CACHE/$filename"
    if verified_cache_valid "$out" "$expected"; then
        echo "  cached: $filename" >&2
        printf '%s\n' "$out"
        return
    fi
    if [ -e "$out" ]; then
        echo "  cached checksum mismatch: $filename; replacing" >&2
    fi
    echo "  downloading: $filename" >&2
    download_url() { curl -fsSL --max-time 1800 -o "$1" "$url"; }
    if ! verified_download "$out" "$expected" download_url; then
        die "download or checksum failed: $filename"
    fi
    printf '%s\n' "$out"
}

in_container() { docker exec "$CONTAINER" bash -c "$1"; }

require_container() {
    docker ps --filter "name=$CONTAINER" --format '{{.Names}}' | grep -qx "$CONTAINER" \
        || die "container '$CONTAINER' is not running — start it with docker compose up -d"
}

# Copies a host file into the container. /tmp inside the container is a tmpfs
# that docker cp does not reach, so everything lands at the root instead.
copy_in() { docker cp "$1" "$CONTAINER:/$2"; }

# finalize_package <lang> <version> <extra-env-lines> [path]
#
# Piston reads .env and never sources `environment`, so the PATH written here
# is the one a sandbox actually gets. Passing a narrow path is what makes the
# lab package's command list real rather than decorative.
finalize_package() {
    local lang=$1 version=$2 extra=${3:-}
    local pkg="/piston/packages/$lang/$version"
    local src="$HERE/packages/$lang"
    local path=${4:-"$pkg/bin:/usr/local/bin:/usr/local/sbin:/usr/bin:/usr/sbin:/bin:/sbin:."}

    for f in metadata.json environment compile run; do
        [ -f "$src/$f" ] || die "missing $src/$f"
        copy_in "$src/$f" "stage_$f"
        in_container "mv /stage_$f $pkg/$f"
    done

    in_container "
        set -e
        cd $pkg
        sed 's/\"version\": *\"[^\"]*\"/\"version\": \"$version\"/' metadata.json > pkg-info.json
        {
            echo 'PATH=$path'
            $extra
        } > .env
        chmod +x environment compile run
        touch .ppman-installed
    "
    echo "  package ready: $pkg"
}

# iverilog has to be bundled into every HDL package: Piston mounts only the
# executing language's package, so a sandbox cannot borrow it from its own.
bundle_iverilog() {  # bundle_iverilog <pkg-path>
    local pkg=$1
    in_container "
        set -e
        ivl=\$(ls -d /piston/packages/iverilog/*/ 2>/dev/null | head -1)
        [ -n \"\$ivl\" ] || { echo 'iverilog package not installed — install it via the Piston packages API first' >&2; exit 1; }
        cp \$ivl/bin/* $pkg/bin/ 2>/dev/null || true
        cp -r \$ivl/lib/* $pkg/lib/ 2>/dev/null || true
        cp -r \$ivl/include $pkg/ 2>/dev/null || true
    "
}

install_bsv() {
    local version=2026.1.0 pkg="/piston/packages/bsv/2026.1.0"
    echo "installing bsv $version"

    local tarball
    tarball=$(fetch "$BSC_URL" bsc.tar.gz "$BSC_SHA256")

    in_container "rm -rf $pkg && mkdir -p $pkg/bin $pkg/lib"
    copy_in "$tarball" bsc.tar.gz
    # Some bsc files differ only by case (bsc_build_vsim_VCSi vs _vcsi). On a
    # case-insensitive host volume they collide; they drive commercial
    # simulators we do not use, so losing them is harmless.
    in_container "mkdir -p /bsc_stage && tar xzf /bsc.tar.gz -C /bsc_stage --strip-components=1"
    in_container "cp -r /bsc_stage/bin/* $pkg/bin/ 2>/dev/null || true; cp -r /bsc_stage/lib/* $pkg/lib/ 2>/dev/null || true; rm -rf /bsc_stage /bsc.tar.gz"

    bundle_iverilog "$pkg"
    finalize_package bsv "$version" "echo 'BLUESPECDIR=$pkg/lib'"
}

install_chisel() {
    local version=6.7.0 pkg="/piston/packages/chisel/6.7.0"
    echo "installing chisel $version"

    local jars="$HERE/.cache/chisel-jars"
    [ -d "$jars" ] || die "chisel jars not staged — run ./stage-chisel-jars.sh first"

    local firtool
    firtool=$(fetch "$FIRTOOL_URL" firtool.tar.gz "$FIRTOOL_SHA256")

    in_container "rm -rf $pkg && mkdir -p $pkg/bin $pkg/lib $pkg/jars"

    # JVM, taken from the stock java package.
    in_container "
        set -e
        jdk=\$(ls -d /piston/packages/java/*/ 2>/dev/null | head -1)
        [ -n \"\$jdk\" ] || { echo 'java package not installed' >&2; exit 1; }
        cp -r \$jdk/bin/* $pkg/bin/ 2>/dev/null || true
        cp -r \$jdk/lib/* $pkg/lib/ 2>/dev/null || true
        for d in conf include jmods release; do cp -r \$jdk/\$d $pkg/ 2>/dev/null || true; done
    "

    copy_in "$firtool" firtool.tar.gz
    in_container "mkdir -p /firtool_stage && tar xzf /firtool.tar.gz -C /firtool_stage --strip-components=1 && cp /firtool_stage/bin/firtool $pkg/bin/ && rm -rf /firtool_stage /firtool.tar.gz"

    docker cp "$jars/." "$CONTAINER:$pkg/jars/"

    bundle_iverilog "$pkg"
    finalize_package chisel "$version" "echo 'CHISEL_JARS=$pkg/jars'; echo 'JAVA_HOME=$pkg'"
}

# The multi-toolchain shell package.
#
# Each toolchain keeps its own prefix under toolchains/<name>/ instead of being
# flattened into one bin/. Compilers resolve their internals relative to their
# own location — g++ looks for ../libexec and the assembler, rustc for
# ../lib/rustlib — so merging several prefixes into a single directory breaks
# them. PATH lists each bin explicitly, which keeps the command list narrow
# while leaving every toolchain's layout intact.
install_lab() {
    local version=1.0.0 pkg="/piston/packages/lab/1.0.0"
    echo "installing lab $version"

    for dep in bsv chisel rust gcc; do
        docker exec "$CONTAINER" bash -c "ls -d /piston/packages/$dep/*/ >/dev/null 2>&1" \
            || die "package '$dep' is missing — run bootstrap.sh first"
    done

    in_container "rm -rf $pkg && mkdir -p $pkg/bin $pkg/toolchains $pkg/jars"

    in_container "
        set -e
        t=$pkg/toolchains
        bsv=\$(ls -d /piston/packages/bsv/*/ | head -1)
        chisel=\$(ls -d /piston/packages/chisel/*/ | head -1)
        rust=\$(ls -d /piston/packages/rust/*/ | head -1)
        gcc=\$(ls -d /piston/packages/gcc/*/ | head -1)
        rustroot=\$(ls -d \$rust/rust-*/ | head -1)

        mkdir -p \$t/gcc \$t/rust \$t/bsv \$t/hdl \$t/jvm

        cp -r \$gcc/bin \$gcc/lib \$gcc/lib64 \$gcc/include \$gcc/libexec \$t/gcc/ 2>/dev/null || true
        # rustc invokes the linker as "cc", which gcc's own bin does not provide.
        ln -sf gcc \$t/gcc/bin/cc 2>/dev/null || true
        cp -r \$rustroot/rustc/bin \$rustroot/rustc/lib \$t/rust/ 2>/dev/null || true
        cp \$rustroot/cargo/bin/* \$t/rust/bin/ 2>/dev/null || true
        # Piston ships the standard library as a separate component; its own
        # compile script passes it with -L. Merging it into the sysroot instead
        # means plain rustc works, which is what a shell user will type.
        cp -r \$rustroot/rust-std-*/lib/rustlib/* \$t/rust/lib/rustlib/ 2>/dev/null || true

        # bsc ships bin/ and lib/ as a matched pair; BLUESPECDIR points at lib.
        cp -r \$bsv/bin \$bsv/lib \$t/bsv/ 2>/dev/null || true
        # iverilog and firtool have no such coupling, so they share one prefix.
        mkdir -p \$t/hdl/bin
        cp \$chisel/bin/firtool \$t/hdl/bin/ 2>/dev/null || true
        cp -r \$chisel/bin \$chisel/lib \$chisel/conf \$chisel/release \$t/jvm/ 2>/dev/null || true
        cp -r \$chisel/jars/* $pkg/jars/ 2>/dev/null || true

        # The assembler and linker g++ shells out to. Without these a C++
        # compile dies with \"cannot execute as\".
        mkdir -p \$t/binutils/bin
        for b in as ld ar ranlib nm objdump strip objcopy readelf size strings; do
            src=\$(command -v \$b 2>/dev/null) && cp \$src \$t/binutils/bin/ 2>/dev/null || true
        done

        # Coreutils the shell is unusable without, kept in the package's own bin.
        for u in bash ls cat echo pwd mkdir rmdir rm mv cp ln touch head tail grep sed awk cut tr wc sort uniq find xargs sleep base64 env printf date diff file which uname; do
            src=\$(command -v \$u 2>/dev/null) && cp \$src $pkg/bin/ 2>/dev/null || true
        done
    "

    local t="$pkg/toolchains"
    finalize_package lab "$version" \
        "echo 'BLUESPECDIR=$t/bsv/lib'; \
         echo 'CHISEL_JARS=$pkg/jars'; \
         echo 'JAVA_HOME=$t/jvm'; \
         echo 'LD_LIBRARY_PATH=$t/gcc/lib:$t/gcc/lib64'" \
        "$pkg/bin:$t/gcc/bin:$t/rust/bin:$t/bsv/bin:$t/hdl/bin:$t/jvm/bin:$t/binutils/bin"

    in_container "du -sh $pkg; echo 'commands:'; ls $pkg/bin \$($pkg/../../../dev/null 2>/dev/null; echo) 2>/dev/null | head -0; for d in $pkg/bin $t/*/bin; do ls \$d 2>/dev/null; done | sort -u | tr '\n' ' '"
}

require_container

case "${1:-}" in
    bsv)    install_bsv ;;
    chisel) install_chisel ;;
    lab)    install_lab ;;
    *)      die "usage: $0 {bsv|chisel|lab}" ;;
esac

echo "restarting $CONTAINER so ppman rescans packages"
docker restart "$CONTAINER" >/dev/null
echo "done — check this executor's /api/v2/runtimes endpoint"
