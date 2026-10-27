#!/usr/bin/env bash
#
# Bring a clone of code0.HDL to a serving instance: docs site and execution
# backend, one command.
#
#   ./bootstrap.sh
#
# Idempotent. Everything it needs is checked before anything is started, and
# what it cannot check it installs: see infra/piston/preflight.sh for the first
# and infra/piston/stage-chisel-jars.sh for the second.
#
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
PORT=${PORT:-3000}
SITE_URL="http://localhost:$PORT"
PISTON_PUBLIC_URL=${PISTON_PUBLIC_URL:-http://localhost:2000}
PISTON_GRADING_URL=${PISTON_GRADING_URL:-"$PISTON_PUBLIC_URL"}

log() { printf '\n== %s\n' "$*"; }

# Named so a failure can say which step it died in rather than leaving the last
# line of some tool's output as the whole explanation.
STAGE="starting up"

up() { curl -fsS --max-time 3 "$1" >/dev/null 2>&1; }

on_error() {
    local code=$?
    {
        printf '\n!! bootstrap failed while: %s\n\n' "$STAGE"
        printf 'where things stand:\n'
        if up "$PISTON_PUBLIC_URL/api/v2/runtimes"; then
            printf '  running      execution backend  %s\n' "$PISTON_PUBLIC_URL"
        else
            printf '  NOT running  execution backend  %s\n' "$PISTON_PUBLIC_URL"
        fi
        if up "$SITE_URL"; then
            printf '  running      docs site          %s\n' "$SITE_URL"
        else
            printf '  NOT running  docs site          %s\n' "$SITE_URL"
        fi
        printf '\nFix the error above and re-run ./bootstrap.sh — it resumes from here.\n'
    } >&2
    exit "$code"
}
trap on_error ERR

# Piston's own bootstrap checks what it needs; these are the site's half. Both
# report before either starts anything, so one run names every missing tool.
. "$HERE/infra/piston/preflight.sh"
. "$HERE/infra/piston/progress.sh"
require node npm curl
preflight_report

STAGE="starting the execution backend"
log "execution backend"
"$HERE/infra/piston/bootstrap.sh"

STAGE="installing site dependencies"
log "site dependencies"
if [ -d "$HERE/node_modules" ]; then
    echo "  already installed"
else
    ( cd "$HERE" && npm ci )
fi

STAGE="preparing the browser Chisel runtime"
log "browser Chisel runtime"
( cd "$HERE" && npm run prepare:chisel )

STAGE="building the docs site"
log "building the docs site"
( cd "$HERE" && PISTON_PUBLIC_URL="$PISTON_PUBLIC_URL" PISTON_GRADING_URL="$PISTON_GRADING_URL" npm run build )

# The site is started in the background so one invocation can leave both halves
# answering. The pidfile is what a second run uses to notice it is already up.
STAGE="starting the docs site"
PIDFILE="$HERE/.bootstrap-site.pid"
if [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
    echo "  site already running (pid $(cat "$PIDFILE"))"
else
    log "starting the docs site"
    # One hop, because this instance is bound to loopback and the only thing
    # sending x-forwarded-for at it is the test harness, which sends exactly one
    # entry. A deployment behind a tunnel or a proxy sets its own value; see the
    # note on clientIp in lib/lab/rateLimit.ts.
    ( cd "$HERE" && PORT="$PORT" TRUSTED_PROXY_HOPS="${TRUSTED_PROXY_HOPS:-1}" PISTON_PUBLIC_URL="$PISTON_PUBLIC_URL" PISTON_GRADING_URL="$PISTON_GRADING_URL" \
        nohup npm start -- -H 127.0.0.1 >"$HERE/.bootstrap-site.log" 2>&1 & echo $! >"$PIDFILE" )
fi

counting=0
for _ in $(seq 1 60); do
    if up "$SITE_URL"; then
        [ "$counting" -eq 1 ] && progress_done
        break
    fi
    if [ "$counting" -eq 0 ]; then
        progress_start "waiting for the docs site at $SITE_URL"
        counting=1
    fi
    progress_tick
    sleep 1
done

if ! up "$SITE_URL"; then
    [ "$counting" -eq 1 ] && progress_fail
    echo "site did not answer at $SITE_URL within 60s; last lines of .bootstrap-site.log:" >&2
    tail -20 "$HERE/.bootstrap-site.log" >&2 2>/dev/null || true
    exit 1
fi

cat <<EOF

Ready.
  docs      $SITE_URL/docs/verilog/basic-syntax
  execute   $SITE_URL/api/lab/execute
  stop      ./shutdown.sh

Verify the toolchains actually execute:
  node --test --test-concurrency=1 tests/lab-*.test.mjs
EOF
