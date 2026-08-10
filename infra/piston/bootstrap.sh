#!/usr/bin/env bash
#
# Bring a fresh machine to a working lab runtime.
#
#   ./bootstrap.sh
#
# Idempotent: anything already installed is skipped, so it is safe to re-run
# after a partial failure.
#
# Requires docker with the Compose v2 plugin, curl and python3; a JDK as well
# the first time, for the Chisel jar staging. sbt itself is downloaded into
# .cache — see stage-chisel-jars.sh. Everything is checked before the first
# container starts, so a missing tool costs nothing but the message.
#
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
PISTON_URL=${PISTON_URL:-http://localhost:2000}
PISTON_CONTAINER=${PISTON_CONTAINER:-piston_api}
export PISTON_CONTAINER

# Whether the jars are already there decides whether a JDK is needed at all.
JARS="$HERE/.cache/chisel-jars"
staging_needed() { [ ! -d "$JARS" ] || [ -z "$(ls -A "$JARS" 2>/dev/null)" ]; }

. "$HERE/preflight.sh"
. "$HERE/progress.sh"
require docker docker-compose docker-daemon curl python3
# An `a && b` here would take the whole script down under set -e the moment the
# jars turn out to be staged already.
if staging_needed && [ -z "${SBT:-}" ]; then
    require java
fi
preflight_report

# Stock Piston packages. C++ arrives as part of gcc; java only exists to be
# copied into the Chisel package.
STOCK_PACKAGES=(
    "iverilog 11.0.0"
    "gcc 10.2.0"
    "rust 1.68.2"
    "java 15.0.2"
)

log() { printf '\n== %s\n' "$*"; }

mkdir -p "$HERE/.cache"

# Usually instant, and sometimes not: a container that has just had packages
# added restarts and rescans them, which is the ten-minute silence this counter
# exists for. Nothing is printed until the first probe misses, so the calls that
# return immediately stay quiet.
wait_for_api() {
    local counting=0
    for _ in $(seq 1 300); do
        if curl -fsS --max-time 3 "$PISTON_URL/api/v2/runtimes" >/dev/null 2>&1; then
            [ "$counting" -eq 1 ] && progress_done
            return 0
        fi
        if [ "$counting" -eq 0 ]; then
            progress_start "waiting for the Piston API at $PISTON_URL"
            counting=1
        fi
        progress_tick
        sleep 2
    done
    [ "$counting" -eq 1 ] && progress_fail
    echo "piston API did not answer at $PISTON_URL" >&2
    exit 1
}

installed_languages() {
    curl -fsS --max-time 20 "$PISTON_URL/api/v2/runtimes" \
        | python3 -c 'import json,sys; print(" ".join(r["language"] for r in json.load(sys.stdin)))'
}

log "starting the Piston container"
( cd "$HERE" && docker compose up -d )
wait_for_api

log "installing stock packages"
have=$(installed_languages)
for entry in "${STOCK_PACKAGES[@]}"; do
    read -r lang version <<<"$entry"
    # gcc registers itself as c/c++/d/fortran rather than "gcc".
    probe=$lang
    [ "$lang" = gcc ] && probe="c++"

    if grep -qw "$probe" <<<"$have"; then
        echo "  already installed: $lang $version"
        continue
    fi
    progress_run "installing $lang $version (downloads, takes minutes)" \
        "$HERE/.cache/install-$lang.log" \
        curl -fsS --max-time 1800 -X POST "$PISTON_URL/api/v2/packages" \
            -H 'Content-Type: application/json' \
            -d "{\"language\":\"$lang\",\"version\":\"$version\"}"
done

log "staging Chisel jars"
if ! staging_needed; then
    echo "  already staged: $(ls "$JARS" | wc -l | tr -d ' ') jars"
else
    "$HERE/stage-chisel-jars.sh"
fi

# lab is assembled last: it copies from bsv, chisel, rust and gcc.
log "assembling custom packages"
for pkg in bsv chisel lab; do
    if docker exec "$PISTON_CONTAINER" bash -c "test -f /piston/packages/$pkg/*/.ppman-installed" 2>/dev/null; then
        echo "  already assembled: $pkg"
    else
        "$HERE/install-package.sh" "$pkg"
        wait_for_api
    fi
done

wait_for_api

log "runtimes now available"
curl -fsS --max-time 20 "$PISTON_URL/api/v2/runtimes" \
    | python3 -c 'import json,sys; [print("  " + r["language"] + " " + r["version"]) for r in json.load(sys.stdin)]'

cat <<'EOF'

Next: verify the whole set actually executes.
  node --test --test-concurrency=1 tests/lab-*.test.mjs
EOF
