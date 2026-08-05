#!/usr/bin/env bash
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
PIDFILE="$HERE/.bootstrap-site.pid"

if [ -f "$PIDFILE" ]; then
    pid=$(cat "$PIDFILE")
    if kill -0 "$pid" 2>/dev/null; then
        kill "$pid"
        echo "docs site stopped (pid $pid)"
    else
        echo "docs site already stopped"
    fi
    rm -f "$PIDFILE"
else
    echo "docs site already stopped"
fi

docker compose -f "$HERE/infra/piston/docker-compose.yml" down
