#!/usr/bin/env bash
# Restore the pinned GHC WASM toolchain + BSC dependency closure into an
# isolated scratch root. Usage: restore.sh <empty-or-new SCRATCH dir> <RAW log dir>
# Does not build BSC or solvers. No global installation; HOME/TMPDIR/npm/cabal
# caches all live under SCRATCH.
set -uo pipefail

SCRATCH=${1:?scratch root}
RAW=${2:?raw log dir}
HERE=$(cd "$(dirname "$0")" && pwd)

META_COMMIT=8079eb96bbc63823d99ad8acaff0765532625474
META_SHA256=4a1d62b2bea9f7c811cfad3d6e0e3ff6d000dfc53b2ea43dfcb3ae7c51345220
META_URL=https://gitlab.haskell.org/haskell-wasm/ghc-wasm-meta/-/archive/$META_COMMIT/ghc-wasm-meta-$META_COMMIT.tar.gz

mkdir -p "$SCRATCH"/{tmp,home,npm-cache,dl} "$RAW"
SCRATCH=$(cd "$SCRATCH" && pwd)
RAW=$(cd "$RAW" && pwd)
export PREFIX="$SCRATCH/prefix-910" FLAVOUR=9.10 TMPDIR="$SCRATCH/tmp" \
  HOME="$SCRATCH/home" npm_config_cache="$SCRATCH/npm-cache"

# gate NAME CMD...: run, keep real stdout/stderr/exit
gate() {
  local n=$1; shift
  printf '%q ' "$@" > "$RAW/$n.command"; echo >> "$RAW/$n.command"
  "$@" > "$RAW/$n.stdout" 2> "$RAW/$n.stderr"
  local e=$?
  echo "$e" > "$RAW/$n.exit"
  echo "gate $n exit $e"
  return $e
}

test ! -e "$PREFIX" || { echo "PREFIX exists: $PREFIX" >&2; exit 2; }

gate download-meta curl -fL --retry 5 "$META_URL" -o "$SCRATCH/dl/meta.tar.gz" || exit 1
gate meta-sha256 bash -c "[ \"\$(shasum -a 256 '$SCRATCH/dl/meta.tar.gz' | cut -d' ' -f1)\" = $META_SHA256 ] && echo $META_SHA256 ok" || exit 1
mkdir -p "$SCRATCH/meta"
gate extract-meta tar xzf "$SCRATCH/dl/meta.tar.gz" -C "$SCRATCH/meta" --strip-components=1 || exit 1

# Scratch-local fix only: macOS mktemp -d ignored TMPDIR in the old run.
gate setup-patch patch -d "$SCRATCH/meta" -p1 -i "$HERE/isolated-tmpdir.patch" || exit 1
gate setup-diff bash -c "diff -u <(tar xzOf '$SCRATCH/dl/meta.tar.gz' --strip-components=1 ghc-wasm-meta-$META_COMMIT/setup.sh) '$SCRATCH/meta/setup.sh'; rc=\$?; test \"\$rc\" -eq 1" || exit 1

gate install bash "$SCRATCH/meta/setup.sh" || exit 1

gate compiler-version bash -c ". '$PREFIX/env'; wasm32-wasi-ghc --version" || exit 1
gate cabal-update-state bash -c ". '$PREFIX/env'; ls '$PREFIX/.cabal'"

gate dependencies bash -c ". '$PREFIX/env'; wasm32-wasi-cabal v1-install --jobs=2 \
  regex-compat-0.95.2.2 regex-posix-0.96.0.2 regex-base-0.94.0.3 syb-0.7.4 \
  old-time-1.1.1.0 old-locale-1.0.0.7 split-0.2.5.1 strict-concurrency-0.2.4.3" || exit 1

gate package-list bash -c ". '$PREFIX/env'; wasm32-wasi-ghc-pkg list --global; wasm32-wasi-ghc-pkg list --user; ls '$PREFIX/.cabal/packages' 2>&1 | head; ls -R '$PREFIX/.cabal/store' 2>/dev/null | head -40"

mkdir -p "$SCRATCH/smoke"
gate smoke-compile bash -c ". '$PREFIX/env'; wasm32-wasi-ghc -O0 '$HERE/Hello.hs' -outputdir '$SCRATCH/smoke' -o '$SCRATCH/smoke/hello.wasm'" || exit 1
gate smoke-run bash -c ". '$PREFIX/env'; wasmtime run '$SCRATCH/smoke/hello.wasm'" || exit 1
grep -qx 'BSC WASM toolchain hello' "$RAW/smoke-run.stdout" && echo marker-ok || { echo marker-missing >&2; exit 1; }
echo "restore complete: $PREFIX"
