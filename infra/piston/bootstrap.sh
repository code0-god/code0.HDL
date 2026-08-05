#!/usr/bin/env bash
#
# Bring a fresh machine to a working lab runtime.
#
#   ./bootstrap.sh
#
# Idempotent: anything already installed is skipped, so it is safe to re-run
# after a partial failure.
#
# Requires: docker, curl, and sbt (only for the Chisel jar staging step).
#
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
PISTON_URL=${PISTON_URL:-http://localhost:2000}
CONTAINER=${PISTON_CONTAINER:-piston_api}

# Stock Piston packages. C++ arrives as part of gcc; java only exists to be
# copied into the Chisel package.
STOCK_PACKAGES=(
    "iverilog 11.0.0"
    "gcc 10.2.0"
    "rust 1.68.2"
    "java 15.0.2"
)

log() { printf '\n== %s\n' "$*"; }

wait_for_api() {
    for _ in $(seq 1 90); do
        if curl -fsS --max-time 3 "$PISTON_URL/api/v2/runtimes" >/dev/null 2>&1; then
            return 0
        fi
        sleep 2
    done
    echo "piston API did not come up at $PISTON_URL" >&2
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
    echo "  installing $lang $version (this downloads and can take minutes)"
    curl -fsS --max-time 1800 -X POST "$PISTON_URL/api/v2/packages" \
        -H 'Content-Type: application/json' \
        -d "{\"language\":\"$lang\",\"version\":\"$version\"}" >/dev/null
done

log "staging Chisel jars"
if [ -d "$HERE/.cache/chisel-jars" ] && [ -n "$(ls -A "$HERE/.cache/chisel-jars" 2>/dev/null)" ]; then
    echo "  already staged: $(ls "$HERE/.cache/chisel-jars" | wc -l | tr -d ' ') jars"
else
    "$HERE/stage-chisel-jars.sh"
fi

# lab is assembled last: it copies from bsv, chisel, rust and gcc.
log "assembling custom packages"
for pkg in bsv chisel lab; do
    if docker exec "$CONTAINER" bash -c "test -f /piston/packages/$pkg/*/.ppman-installed" 2>/dev/null; then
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
  node --test tests/lab-*.test.mjs
EOF
