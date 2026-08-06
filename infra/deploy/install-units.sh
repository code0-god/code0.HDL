#!/usr/bin/env bash
#
# Install the systemd units and the one sudo rule the deploy needs.
#
#   sudo ./infra/deploy/install-units.sh
#
# Re-runnable: it overwrites what it wrote last time. Run it again after editing
# a .service.in, or after moving the checkout.
#
# Everything that varies between machines is filled in here rather than left as
# a value to remember: the user, the checkout path, and the absolute paths to
# docker, npm, ngrok, systemctl and journalctl. systemd does not read a login
# shell's PATH, and a sudoers rule naming a binary that lives somewhere else is
# a rule that never matches — a deploy that then sits waiting for a password
# nobody is there to type.
#
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
UNIT_DIR=/etc/systemd/system
SUDOERS=/etc/sudoers.d/code0-hdl

die() { printf '\n!! %s\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || die "run this with sudo — it writes to $UNIT_DIR"

# SUDO_USER is who called sudo. Running the service as root would be a choice,
# not an accident, so make them say it.
SERVICE_USER=${SERVICE_USER:-${SUDO_USER:-}}
[ -n "$SERVICE_USER" ] || die "cannot tell which user to run as — set SERVICE_USER=someone"
id "$SERVICE_USER" >/dev/null 2>&1 || die "no such user: $SERVICE_USER"

# This script runs under sudo, so its own PATH is root's — and root's node is
# not necessarily the one the service user builds with. A distro `nodejs`
# package and an nvm install happily coexist, and picking the wrong one gives a
# service that dies on syntax the old node cannot parse while everything the
# maintainer types by hand works fine.
#
# A login shell is not enough to see an nvm install: Ubuntu's .bashrc returns on
# its first line for non-interactive shells, and nvm's setup lives below that.
# So nvm gets sourced here explicitly when it is there.
as_user() {
    su - "$SERVICE_USER" -c '
        export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
        [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" >/dev/null 2>&1
        command -v '"$1"'
    ' 2>/dev/null || true
}

find_tool() {
    local tool=$1 var=$2 path
    path=$(as_user "$tool")
    [ -n "$path" ] || path=$(command -v "$tool" 2>/dev/null || true)
    [ -n "$path" ] || die "$tool is not on PATH for $SERVICE_USER or for root — install it, or pass $var=/path/to/$tool"
    echo "$path"
}

DOCKER=${DOCKER:-$(find_tool docker DOCKER)}
NPM=${NPM:-$(find_tool npm NPM)}
NODE=${NODE:-$(find_tool node NODE)}
SYSTEMCTL=${SYSTEMCTL:-$(command -v systemctl)}
JOURNALCTL=${JOURNALCTL:-$(command -v journalctl)}
# The tunnel is optional: the site and the backend are useful without it.
NGROK=${NGROK:-$(as_user ngrok)}
[ -n "$NGROK" ] || NGROK=$(command -v ngrok 2>/dev/null || true)

# npm's shebang is `env node`, so the unit's PATH decides which node actually
# runs — not the path to npm. This directory goes in front of it.
NODE_BIN=$(dirname "$NODE")

NODE_MAJOR=$("$NODE" --version | sed 's/^v\([0-9]*\).*/\1/')
[ "${NODE_MAJOR:-0}" -ge 20 ] 2>/dev/null || die "$NODE is $("$NODE" --version) — Next.js needs 20 or newer.
   The service would start, fail on syntax this node cannot parse, and restart forever.
   Install a current Node for $SERVICE_USER, or pass NODE=/path/to/node NPM=/path/to/npm."

printf 'user        %s\n' "$SERVICE_USER"
printf 'checkout    %s\n' "$ROOT"
printf 'docker      %s\n' "$DOCKER"
printf 'npm         %s\n' "$NPM"
printf 'node        %s (%s)\n' "$NODE" "$("$NODE" --version)"
printf 'ngrok       %s\n' "${NGROK:-(not installed — skipping the tunnel unit)}"

case "$NODE" in
    */.nvm/*)
        printf '\n!! %s is an nvm install. The unit holds this exact path, so the next\n' "$NODE" >&2
        printf '   `nvm install` moves node out from under the running service and it stops\n' >&2
        printf '   starting. For a machine that serves, a packaged node is steadier:\n' >&2
        printf '     curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -\n' >&2
        printf '     sudo apt-get install -y nodejs\n' >&2
        printf '   then run this installer again.\n\n' >&2
        ;;
esac

id -nG "$SERVICE_USER" | tr ' ' '\n' | grep -qx docker \
    || printf '\n!! %s is not in the docker group; Piston needs it:\n   sudo usermod -aG docker %s\n' \
       "$SERVICE_USER" "$SERVICE_USER" >&2

render() {
    local name=$1
    sed -e "s|@USER@|$SERVICE_USER|g" \
        -e "s|@ROOT@|$ROOT|g" \
        -e "s|@DOCKER@|$DOCKER|g" \
        -e "s|@NPM@|$NPM|g" \
        -e "s|@NODE_BIN@|$NODE_BIN|g" \
        -e "s|@NGROK@|${NGROK:-/usr/local/bin/ngrok}|g" \
        "$ROOT/infra/deploy/$name.in" > "$UNIT_DIR/$name"
    chmod 0644 "$UNIT_DIR/$name"
    echo "  wrote $UNIT_DIR/$name"
}

echo
render code0-hdl-piston.service
render code0-hdl.service
[ -n "$NGROK" ] && render code0-hdl-tunnel.service

# deploy.sh restarts the service and reads its journal. That is the whole list;
# anything wider would make the deploy a way to become root.
cat > "$SUDOERS" <<EOF
# Written by infra/deploy/install-units.sh. Do not edit by hand.
$SERVICE_USER ALL=(root) NOPASSWD: $SYSTEMCTL restart code0-hdl, $JOURNALCTL -u code0-hdl *
EOF
chmod 0440 "$SUDOERS"
visudo -cf "$SUDOERS" >/dev/null || { rm -f "$SUDOERS"; die "the generated sudoers rule did not validate"; }
echo "  wrote $SUDOERS"

"$SYSTEMCTL" daemon-reload
echo "  reloaded systemd"

cat <<EOF

Next:

  1. Write /etc/code0-hdl.env — see infra/deploy/README.md. Without
     NEXT_PUBLIC_SITE_URL and TRUSTED_PROXY_HOPS the deploy refuses to run.

  2. sudo systemctl enable --now code0-hdl-piston
     sudo systemctl enable --now code0-hdl
     curl -fsS http://127.0.0.1:3000 >/dev/null && echo up
EOF
