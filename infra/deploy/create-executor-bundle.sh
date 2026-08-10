#!/usr/bin/env bash
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)

die() { printf 'error: %s\n' "$*" >&2; exit 1; }

[ "$#" -eq 1 ] || die "usage: $0 OUTPUT.tar.gz"

OUTPUT=$1
case "$OUTPUT" in
    /*) ;;
    *) OUTPUT="$ROOT/$OUTPUT" ;;
esac

PARENT=$(cd "$(dirname "$OUTPUT")" 2>/dev/null && pwd) \
    || die "output parent does not exist: $(dirname "$OUTPUT")"
OUTPUT="$PARENT/$(basename "$OUTPUT")"

[ -w "$PARENT" ] || die "output parent is not writable: $PARENT"
[ ! -e "$OUTPUT" ] && [ ! -L "$OUTPUT" ] || die "refusing to overwrite: $OUTPUT"

cd "$ROOT"
tar -czf "$OUTPUT" \
    --exclude='infra/piston/data' \
    --exclude='infra/piston/.cache' \
    infra/piston
