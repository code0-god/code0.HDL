#!/usr/bin/env bash
#
# Bring a clone of code0.HDL to a serving instance: docs site and execution
# backend, one command.
#
#   ./bootstrap.sh
#
# Idempotent. Requires docker, node and npm; infra/piston/bootstrap.sh adds
# curl and sbt to that list for its own steps.
#
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
PORT=${PORT:-3000}
SITE_URL="http://localhost:$PORT"

log() { printf '\n== %s\n' "$*"; }

log "execution backend"
"$HERE/infra/piston/bootstrap.sh"

log "site dependencies"
if [ -d "$HERE/node_modules" ]; then
    echo "  already installed"
else
    ( cd "$HERE" && npm ci )
fi

log "building the docs site"
( cd "$HERE" && npm run build )

# The site is started in the background so one invocation can leave both halves
# answering. The pidfile is what a second run uses to notice it is already up.
PIDFILE="$HERE/.bootstrap-site.pid"
if [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
    echo "  site already running (pid $(cat "$PIDFILE"))"
else
    log "starting the docs site"
    ( cd "$HERE" && PORT="$PORT" nohup npm start >"$HERE/.bootstrap-site.log" 2>&1 & echo $! >"$PIDFILE" )
fi

for _ in $(seq 1 60); do
    if curl -fsS --max-time 3 "$SITE_URL" >/dev/null 2>&1; then
        break
    fi
    sleep 1
done

if ! curl -fsS --max-time 3 "$SITE_URL" >/dev/null 2>&1; then
    echo "site did not come up at $SITE_URL; see .bootstrap-site.log" >&2
    exit 1
fi

cat <<EOF

Ready.
  docs      $SITE_URL/docs/verilog/basic-syntax
  execute   $SITE_URL/api/lab/execute
  stop      kill \$(cat $PIDFILE)

Verify the toolchains actually execute:
  node --test tests/lab-*.test.mjs
EOF
