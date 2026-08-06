#!/usr/bin/env bash
#
# Stop what bootstrap.sh started.
#
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
PIDFILE="$HERE/.bootstrap-site.pid"
PORT=${PORT:-3000}

# lsof is not installed everywhere — Ubuntu server does not ship it — and the
# first version of this swallowed "command not found" along with everything
# else, so a held port read as a free one and shutdown reported success while
# the old server kept serving. Whichever of the three is present will do.
port_holder() {
    local holder
    if command -v lsof >/dev/null 2>&1; then
        holder=$(lsof -ti "tcp:$PORT" 2>/dev/null || true)
        if [ -n "$holder" ]; then
            printf '%s\n' "$holder"
            return
        fi
    fi
    if command -v ss >/dev/null 2>&1; then
        # || true: pipefail is on, and grep exits 1 when the port is free.
        holder=$({ ss -ltnp "sport = :$PORT" 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u; } || true)
        if [ -n "$holder" ]; then
            printf '%s\n' "$holder"
            return
        fi
    fi
    if command -v fuser >/dev/null 2>&1; then
        fuser "$PORT/tcp" 2>/dev/null | tr -s ' ' '\n' | grep -E '^[0-9]+$' || true
    fi
}

if [ -f "$PIDFILE" ]; then
    pid=$(cat "$PIDFILE")
    if kill -0 "$pid" 2>/dev/null; then
        kill "$pid" 2>/dev/null || true
        echo "docs site stopped (pid $pid)"
    else
        echo "docs site already stopped"
    fi
    rm -f "$PIDFILE"
else
    echo "docs site already stopped"
fi

# The pidfile holds the npm wrapper, and npm's next-server child does not go
# with it — it keeps the port, so the next bootstrap builds a new bundle and
# then finds the port taken and serves the old one out of the old process's
# memory. That is not a hypothetical: it cost an afternoon of wondering why an
# edit would not appear. Whoever holds the port is who has to go.
for _ in $(seq 1 10); do
    [ -z "$(port_holder)" ] && break
    sleep 1
done

holder=$(port_holder)
if [ -n "$holder" ]; then
    echo "port $PORT still held by pid(s) $holder — stopping them too"
    # shellcheck disable=SC2086
    kill $holder 2>/dev/null || true
    sleep 2
    holder=$(port_holder)
    if [ -n "$holder" ]; then
        # shellcheck disable=SC2086
        kill -9 $holder 2>/dev/null || true
    fi
fi

docker compose -f "$HERE/infra/piston/docker-compose.yml" down
