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
PISTON_PUBLIC_URL=${PISTON_PUBLIC_URL:-}
PISTON_GRADING_URL=${PISTON_GRADING_URL:-}
HEALTH_URL="http://127.0.0.1:$PORT"
HEALTH_TIMEOUT=${DEPLOY_HEALTH_TIMEOUT:-90}
LOG_DIR=${DEPLOY_LOG_DIR:-$ROOT/.deploy-logs}

STAGING="$ROOT/.next.staging"
LIVE="$ROOT/.next"
PREVIOUS="$ROOT/.next.previous"

mkdir -p "$LOG_DIR"

log() { printf '\n== %s\n' "$*"; }
die() { printf '\n!! %s\n' "$*" >&2; exit 1; }

executor_origin() {
    node - "$1" <<'NODE'
const [value] = process.argv.slice(2)

try {
  const url = new URL(value)
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "")
  const localName = hostname === "localhost" || hostname === "localhost." ||
    hostname === "local" || hostname === "localdomain" ||
    hostname === "host.docker.internal" || hostname === "gateway.docker.internal" ||
    hostname.endsWith(".localhost") || hostname.endsWith(".localhost.") ||
    hostname.endsWith(".local") || hostname.endsWith(".local.") ||
    hostname.endsWith(".localdomain") || hostname.endsWith(".localdomain.")
  const localIp = hostname === "0.0.0.0" || hostname === "::" ||
    hostname === "::1" || hostname.startsWith("127.") ||
    hostname.startsWith("169.254.") || hostname.startsWith("::ffff:")
  const remoteName = hostname.includes(".") || hostname.includes(":")

  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash || value.includes("?") ||
      value.includes("#") || value !== value.trim() || !remoteName || localName || localIp) {
    process.exit(1)
  }

  process.stdout.write(url.origin)
} catch {
  process.exit(1)
}

NODE
}

retired_local_piston() {
    local reason
    if systemctl is-active --quiet code0-hdl-piston.service; then
        reason="service is active"
    elif systemctl is-enabled --quiet code0-hdl-piston.service; then
        reason="service is enabled"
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

case "${NEXT_PUBLIC_SITE_URL}" in
    http://localhost*|http://127.0.0.1*)
        die "NEXT_PUBLIC_SITE_URL is $NEXT_PUBLIC_SITE_URL — that is not a public origin" ;;
esac

[ -n "${TRUSTED_PROXY_HOPS:-}" ] || die "TRUSTED_PROXY_HOPS is not set in $ENV_FILE — without it every caller shares one rate-limit budget; with the wrong value the limit is bypassable. See lib/lab/rateLimit.ts"

case "$TRUSTED_PROXY_HOPS" in
    ''|0|0[0-9]*|*[!0-9]*) die "TRUSTED_PROXY_HOPS must be a positive integer in $ENV_FILE" ;;
    [1-9]|[1-9][0-9]*) ;;
esac

[ -z "${PISTON_ALLOW_INSECURE_LOCAL:-}" ] \
    || die "PISTON_ALLOW_INSECURE_LOCAL is not permitted in production"

PISTON_PUBLIC_ORIGIN=$(executor_origin "$PISTON_PUBLIC_URL") \
    || die "PISTON_PUBLIC_URL must be a remote HTTP(S) origin without credentials, path, query, fragment, or local address"
PISTON_GRADING_ORIGIN=$(executor_origin "$PISTON_GRADING_URL") \
    || die "PISTON_GRADING_URL must be a remote HTTP(S) origin without credentials, path, query, fragment, or local address"

[ "$PISTON_PUBLIC_ORIGIN" != "$PISTON_GRADING_ORIGIN" ] \
    || die "PISTON_PUBLIC_URL and PISTON_GRADING_URL must be distinct remote origins"

retired_local_piston

curl -fsS --max-time 5 "$PISTON_PUBLIC_ORIGIN/api/v2/runtimes" >/dev/null 2>&1 \
    || die "the public execution backend is not answering at $PISTON_PUBLIC_ORIGIN"
curl -fsS --max-time 5 "$PISTON_GRADING_ORIGIN/api/v2/runtimes" >/dev/null 2>&1 \
    || die "the grading execution backend is not answering at $PISTON_GRADING_ORIGIN"

# Anything on the port that is not the service will make the restart fail with
# EADDRINUSE while the port keeps answering, so say so now rather than after the
# swap. A leftover `npm start` from bootstrap.sh is the usual one.
if ! systemctl is-active --quiet "$SERVICE" && curl -fsS --max-time 3 "$HEALTH_URL" >/dev/null 2>&1; then
    die "something is serving $HEALTH_URL but $SERVICE is not running — the restart would fail with EADDRINUSE.
   Find it:  sudo ss -ltnp | grep ':${PORT}'
   Then:     ./shutdown.sh   (it clears the port), and start $SERVICE"
fi

log "deploying $(git rev-parse --short HEAD) to $NEXT_PUBLIC_SITE_URL"

# --------------------------------------------------------------- verify, build

progress_run "installing dependencies" "$LOG_DIR/npm-ci.log" npm ci --include=dev
progress_run "typecheck" "$LOG_DIR/typecheck.log" npm run typecheck

# Against the *running* production instance, deliberately. These tests execute
# real toolchains through the real backend; running them here is what makes a
# green deploy mean the sandbox still works on this machine.
progress_run "tests" "$LOG_DIR/test.log" npm test

rm -rf "$STAGING"
progress_run "building into $(basename "$STAGING")" "$LOG_DIR/build.log" \
    env NEXT_DIST_DIR=".next.staging" npm run build

[ -d "$STAGING" ] || die "the build produced no $STAGING"

# ----------------------------------------------------------------------- swap

log "swapping in the new build"
rm -rf "$PREVIOUS"
if [ -d "$LIVE" ]; then
    mv "$LIVE" "$PREVIOUS"
fi
mv "$STAGING" "$LIVE"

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
        if systemctl is-active --quiet "$SERVICE" \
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
    # Serving is not the same as working. One real execution through the new
    # build is what says the whole path is intact.
    log "checking that an example still executes"
    if node --test tests/lab-execute-api.test.mjs >"$LOG_DIR/post-deploy.log" 2>&1; then
        log "deployed $(git rev-parse --short HEAD)"
        rm -rf "$PREVIOUS"
        exit 0
    fi
    printf '\n!! the new build serves but its execution API failed its checks\n' >&2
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
restart_service

if wait_healthy; then
    die "rolled back to the previous build, which is serving again. The new commit was not deployed."
fi
die "rollback restarted $SERVICE and it is still not answering. Production is down — check: sudo journalctl -u $SERVICE -n 100"
