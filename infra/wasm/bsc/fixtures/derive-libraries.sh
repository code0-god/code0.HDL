#!/usr/bin/env bash
# Derive version-matched BSC 2026.07.1 lib/Libraries (.bo) and lib/Verilog from the official release.
# usage: derive-libraries.sh <empty-output-dir> [archive.tar.gz]
# The release .bo files are the exact ones produced by the compiler commit 63665af1d123270f508d1af0d775a7d243d7eb4f.
set -euo pipefail
out=${1:?output dir}; ar=${2:-}
want=436069cf840af487ff52a9f166da3138441401e1c4fc7f7ae9e14a2b284b583f
url=https://github.com/B-Lang-org/bsc/releases/download/2026.07.1/bsc-2026.07.1-macos-26.tar.gz
[ -z "$(ls -A "$out" 2>/dev/null || true)" ] || { echo "output dir not empty" >&2; exit 2; }
mkdir -p "$out"
if [ -z "$ar" ]; then ar="$out/.archive.tar.gz"; curl -fsSL -o "$ar" "$url"; fi
got=$(shasum -a 256 "$ar" | cut -d' ' -f1)
[ "$got" = "$want" ] || { echo "archive sha256 mismatch: $got" >&2; exit 1; }
tar -xzf "$ar" -C "$out" --strip-components=1 --exclude='*/bin/*' --exclude='*/lib/SAT/*' --exclude='*/doc/*.pdf' \
  bsc-2026.07.1-macos-26/COPYING bsc-2026.07.1-macos-26/LICENSES bsc-2026.07.1-macos-26/README bsc-2026.07.1-macos-26/lib/Libraries bsc-2026.07.1-macos-26/lib/Verilog
echo "derived into $out"
