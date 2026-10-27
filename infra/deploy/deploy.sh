#!/usr/bin/env bash
#
# Put the checked-out commit into production, or leave production alone.
#
#   ./infra/deploy/deploy.sh
#
# Run by .github/workflows/deploy.yml on the self-hosted runner, and by hand
# when something needs doing without a push. Settings come from the environment
# file the systemd unit reads — see infra/deploy/README.md.
#
# The shape is: everything that can fail happens while the old version is still
# serving, and the only irreversible step is a directory rename. If the new
# version does not answer, the old directory goes back and the service restarts
# on it. A deploy either replaces production or does not touch it.
#
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT"

. "$ROOT/infra/piston/progress.sh"

SERVICE=${DEPLOY_SERVICE:-code0-hdl}
ENV_FILE=${DEPLOY_ENV_FILE:-/etc/code0-hdl.env}
PORT=${PORT:-3000}
CANDIDATE_PORT=${DEPLOY_CANDIDATE_PORT:-$((PORT + 1000))}
PISTON_PUBLIC_URL=${PISTON_PUBLIC_URL:-}
PISTON_GRADING_URL=${PISTON_GRADING_URL:-}
HEALTH_URL="http://127.0.0.1:$PORT"
CANDIDATE_URL="http://127.0.0.1:$CANDIDATE_PORT"
HEALTH_TIMEOUT=${DEPLOY_HEALTH_TIMEOUT:-90}
LOG_DIR=${DEPLOY_LOG_DIR:-$ROOT/.deploy-logs}

STAGING="$ROOT/.next.staging"
LIVE="$ROOT/.next"
PREVIOUS="$ROOT/.next.previous"
TEST_DIST_NAME=".next.test.$$"
TEST_DIST="$ROOT/$TEST_DIST_NAME"
NEXT_ENV_BACKUP="$ROOT/$TEST_DIST_NAME.next-env.d.ts"
TSCONFIG_BACKUP="$ROOT/$TEST_DIST_NAME.tsconfig.json"
CANDIDATE_PID=""
# Written into every build before it goes live, so a later deploy knows which
# commit the running build and its content tree belong to.
DEPLOYED_SHA_FILE="DEPLOYED_SHA"
SWAPPED=0

mkdir -p "$LOG_DIR"
cp "$ROOT/next-env.d.ts" "$NEXT_ENV_BACKUP"
cp "$ROOT/tsconfig.json" "$TSCONFIG_BACKUP"

log() { printf '\n== %s\n' "$*"; }
die() { printf '\n!! %s\n' "$*" >&2; exit 1; }
cleanup_test_build() {
    cp "$NEXT_ENV_BACKUP" "$ROOT/next-env.d.ts"
    cp "$TSCONFIG_BACKUP" "$ROOT/tsconfig.json"
    rm -rf "$TEST_DIST"
    rm -f "$NEXT_ENV_BACKUP" "$TSCONFIG_BACKUP"
}
stop_candidate() {
    if [ -n "$CANDIDATE_PID" ]; then
        kill "$CANDIDATE_PID" 2>/dev/null || true
        wait "$CANDIDATE_PID" 2>/dev/null || true
        CANDIDATE_PID=""
    fi
}
# The server reads learn/, examples/, practice/, and content/ off this checkout at request
# time, so the checkout is part of what is deployed. deploy.yml resets it to
# the new commit before this script runs; if the deploy then stops before the
# swap, the old build keeps serving against the new commit's files. Put the
# checkout back on the commit the live build came from, so the two agree again.
restore_live_checkout() {
    local previous
    previous=$(cat "$LIVE/$DEPLOYED_SHA_FILE" 2>/dev/null || git rev-parse -q --verify ORIG_HEAD 2>/dev/null || true)
    [ -n "$previous" ] || return 0
    [ "$previous" != "$(git rev-parse HEAD)" ] || return 0
    if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
        printf '\n!! the checkout has local changes, so it was left on %s while %s keeps serving %s. Make them agree before the next request that reads content.\n' \
            "$(git rev-parse --short HEAD)" "$SERVICE" "$(git rev-parse --short "$previous")" >&2
        return 0
    fi
    git reset -q --hard "$previous"
    printf '\n== checkout restored to %s, the commit the running build was made from\n' "$(git rev-parse --short HEAD)"
}
cleanup_deploy() {
    local status=$?
    stop_candidate
    cleanup_test_build
    if [ "$status" -ne 0 ] && [ "$SWAPPED" -eq 0 ]; then
        restore_live_checkout
    fi
}
trap cleanup_deploy EXIT

. "$ROOT/infra/deploy/executor-topology.sh"

retired_local_piston() {
    local reason
    if systemctl is-active --quiet code0-hdl-piston.service 2>/dev/null; then
        reason="service is active"
    elif systemctl is-enabled --quiet code0-hdl-piston.service 2>/dev/null; then
        reason="service is enabled"
    elif command -v docker >/dev/null 2>&1 \
        && docker inspect --format '{{.Id}}' piston_api >/dev/null 2>&1; then
        reason="legacy piston_api container exists"
    elif curl -fsS --max-time 3 http://127.0.0.1:2000/api/v2/runtimes >/dev/null 2>&1; then
        reason="API answers on http://127.0.0.1:2000"
    else
        return 0
    fi

    die "retired local Piston $reason. Disable and remove it manually before deploying:
   sudo systemctl disable --now code0-hdl-piston.service
   sudo rm -f /etc/systemd/system/code0-hdl-piston.service
   sudo systemctl daemon-reload
   docker rm -f piston_api
This deploy does not remove services, containers, or data automatically."
}

# ---------------------------------------------------------------- preconditions

[ -f "$ENV_FILE" ] || die "$ENV_FILE is missing — see infra/deploy/README.md"

# The build bakes NEXT_PUBLIC_* into the bundle, so it has to be right *here*,
# not only in the unit that starts the server afterwards.
set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a

[ -n "${NEXT_PUBLIC_SITE_URL:-}" ] || die "NEXT_PUBLIC_SITE_URL is not set in $ENV_FILE — canonical URLs and the sitemap would ship pointing at localhost"

case "$CANDIDATE_PORT" in
    ''|0|*[!0-9]*) die "DEPLOY_CANDIDATE_PORT must be a positive integer" ;;
esac
[ "$CANDIDATE_PORT" -le 65535 ] || die "DEPLOY_CANDIDATE_PORT must not exceed 65535"
[ "$CANDIDATE_PORT" != "$PORT" ] || die "DEPLOY_CANDIDATE_PORT must differ from production PORT"

case "${NEXT_PUBLIC_SITE_URL}" in
    http://localhost*|http://127.0.0.1*)
        die "NEXT_PUBLIC_SITE_URL is $NEXT_PUBLIC_SITE_URL — that is not a public origin" ;;
esac

[ -n "${TRUSTED_PROXY_HOPS:-}" ] || die "TRUSTED_PROXY_HOPS is not set in $ENV_FILE — without it every caller shares one rate-limit budget; with the wrong value the limit is bypassable. See lib/lab/rateLimit.ts"

case "$TRUSTED_PROXY_HOPS" in
    ''|0|0[0-9]*|*[!0-9]*) die "TRUSTED_PROXY_HOPS must be a positive integer in $ENV_FILE" ;;
    [1-9]|[1-9][0-9]*) ;;
esac

executor_topology=$(validate_executor_topology) || exit 1
case "$executor_topology" in
    *$'\n'*$'\n'*)
        die "executor topology validation returned more than two executor origins"
        ;;
    *$'\n'*)
        PISTON_PUBLIC_ORIGIN=${executor_topology%%$'\n'*}
        PISTON_GRADING_ORIGIN=${executor_topology#*$'\n'}
        ;;
    *)
        die "executor topology validation did not return both executor origins"
        ;;
esac
[ -n "$PISTON_PUBLIC_ORIGIN" ] && [ -n "$PISTON_GRADING_ORIGIN" ] \
    || die "executor topology validation returned an empty executor origin"

retired_local_piston

curl -fsS --max-time 5 "$PISTON_PUBLIC_ORIGIN/api/v2/runtimes" >/dev/null 2>&1 \
    || die "the public execution backend is not answering at $PISTON_PUBLIC_ORIGIN"
curl -fsS --max-time 5 "$PISTON_GRADING_ORIGIN/api/v2/runtimes" >/dev/null 2>&1 \
    || die "the grading execution backend is not answering at $PISTON_GRADING_ORIGIN"

# Anything on the port that is not the service will make the restart fail with
# EADDRINUSE while the port keeps answering, so say so now rather than after the
# swap. A leftover `npm start` from bootstrap.sh is the usual one.
if ! systemctl is-active --quiet "$SERVICE" 2>/dev/null && curl -fsS --max-time 3 "$HEALTH_URL" >/dev/null 2>&1; then
    die "something is serving $HEALTH_URL but $SERVICE is not running — the restart would fail with EADDRINUSE.
   Find it:  sudo ss -ltnp | grep ':${PORT}'
   Then:     ./shutdown.sh   (it clears the port), and start $SERVICE"
fi

log "deploying $(git rev-parse --short HEAD) to $NEXT_PUBLIC_SITE_URL"

# --------------------------------------------------------------- verify, build

progress_run "installing dependencies" "$LOG_DIR/npm-ci.log" npm ci --include=dev
progress_run "fetching and verifying browser Chisel runtime" "$LOG_DIR/chisel-runtime.log" \
    npm run prepare:chisel

# tsconfig includes the route types Next.js generates under .next/types and
# .next.staging/types. Those describe whatever was built last, not this commit:
# after a route rename the live build's validator.ts still imports the old page
# paths and tsc fails before anything is built. Drop a staging tree a failed
# deploy left behind and regenerate the live types from the checked-out source.
# The server never reads types/, so rewriting them under the live .next is safe.
rm -rf "$STAGING"
progress_run "generating route types" "$LOG_DIR/typegen.log" \
    node node_modules/next/dist/bin/next typegen
progress_run "typecheck" "$LOG_DIR/typecheck.log" npm run typecheck

progress_run "building into $(basename "$STAGING")" "$LOG_DIR/build.log" \
    env NEXT_DIST_DIR=".next.staging" npm run build

[ -d "$STAGING" ] || die "the build produced no $STAGING"

start_candidate() {
    if curl -fsS --max-time 2 "$CANDIDATE_URL" >/dev/null 2>&1; then
        die "candidate test port $CANDIDATE_PORT is already in use"
    fi

    env NEXT_DIST_DIR=".next.staging" \
        node node_modules/next/dist/bin/next start \
        --hostname 127.0.0.1 --port "$CANDIDATE_PORT" \
        >"$LOG_DIR/candidate.log" 2>&1 &
    CANDIDATE_PID=$!

    progress_start "starting candidate"
    local waited=0
    while [ "$waited" -lt "$HEALTH_TIMEOUT" ]; do
        if curl -fsS --max-time 3 "$CANDIDATE_URL" >/dev/null 2>&1; then
            progress_done
            return 0
        fi
        if ! kill -0 "$CANDIDATE_PID" 2>/dev/null; then
            progress_fail
            tail -20 "$LOG_DIR/candidate.log" >&2
            die "candidate server exited before becoming healthy"
        fi
        progress_tick
        sleep 1
        waited=$((waited + 1))
    done

    progress_fail
    tail -20 "$LOG_DIR/candidate.log" >&2
    die "candidate server did not answer at $CANDIDATE_URL after ${HEALTH_TIMEOUT}s"
}

# Recorded before the candidate starts, so /api/version on the candidate already
# names the commit the smoke below compares against.
git rev-parse HEAD > "$STAGING/$DEPLOYED_SHA_FILE"

# Test the candidate bundle against the real remote executors. Test suites that
# build their own Next.js app use a separate disposable directory. `npm test`
# mixes mock-Piston contract suites with live ones; the smoke that follows is
# only live: it sends one real example per HDL and one reference solution plus
# one wrong answer per HDL through the candidate's own API and keeps the
# evidence under $LOG_DIR.
start_candidate
rm -rf "$TEST_DIST"
progress_run "tests" "$LOG_DIR/test.log" \
    env LAB_BASE_URL="$CANDIDATE_URL" NEXT_DIST_DIR="$TEST_DIST_NAME" npm test
progress_run "live smoke against the candidate" "$LOG_DIR/smoke-candidate.log" \
    node scripts/smoke-live.mjs --origin "$CANDIDATE_URL" --sha "$(git rev-parse HEAD)" --grade \
    --out "$LOG_DIR/smoke-candidate.json"
stop_candidate

# ----------------------------------------------------------------------- swap

log "swapping in the new build"
rm -rf "$PREVIOUS"
if [ -d "$LIVE" ]; then
    mv "$LIVE" "$PREVIOUS"
fi
mv "$STAGING" "$LIVE"
SWAPPED=1

restart_service() {
    sudo systemctl restart "$SERVICE"
}

# Both, and in this order. A stray process on the port answers exactly like a
# healthy deploy — and one did: the site replied 200 for seventeen minutes while
# the unit sat failed behind it, having lost the port to an older process it did
# not start. Asking systemd first is what tells those two apart.
wait_healthy() {
    local counting=0 waited=0
    while [ "$waited" -lt "$HEALTH_TIMEOUT" ]; do
        if systemctl is-active --quiet "$SERVICE" 2>/dev/null \
           && curl -fsS --max-time 3 "$HEALTH_URL" >/dev/null 2>&1; then
            [ "$counting" -eq 1 ] && progress_done
            return 0
        fi
        if [ "$counting" -eq 0 ]; then
            progress_start "waiting for $SERVICE to answer on $HEALTH_URL"
            counting=1
        fi
        progress_tick
        sleep 2
        waited=$((waited + 2))
    done
    [ "$counting" -eq 1 ] && progress_fail
    return 1
}

restart_service

if wait_healthy; then
    # Serving is not the same as working. The smoke sends real executions and
    # gradings through the live build's own API and checks that /api/version
    # reports this commit; its evidence file names what was checked.
    log "live smoke against the new build"
    if node scripts/smoke-live.mjs --origin "$HEALTH_URL" --sha "$(git rev-parse HEAD)" --grade \
        --out "$LOG_DIR/smoke-live.json" >"$LOG_DIR/post-deploy.log" 2>&1; then
        log "deployed $(git rev-parse --short HEAD)"
        rm -rf "$PREVIOUS"
        exit 0
    fi
    printf '\n!! the new build serves but the live smoke failed\n' >&2
    tail -20 "$LOG_DIR/post-deploy.log" >&2
else
    printf '\n!! the new build did not answer within %ss\n' "$HEALTH_TIMEOUT" >&2
    sudo journalctl -u "$SERVICE" -n 30 --no-pager >&2 2>/dev/null || true
fi

# ------------------------------------------------------------------- rollback

if [ ! -d "$PREVIOUS" ]; then
    die "rolling back is not possible — there was no previous build. $SERVICE is down."
fi

log "rolling back"
rm -rf "$LIVE"
mv "$PREVIOUS" "$LIVE"
restore_live_checkout
restart_service

if wait_healthy; then
    die "rolled back to the previous build, which is serving again. The new commit was not deployed."
fi
die "rollback restarted $SERVICE and it is still not answering. Production is down — check: sudo journalctl -u $SERVICE -n 100"
