#!/usr/bin/env bash
#
# Something to look at while a bootstrap step takes minutes.
#
# Sourced, not run:
#
#   . "$HERE/progress.sh"
#
#   progress_start "waiting for the API"     # poll loops drive it themselves
#   until ready; do progress_tick; sleep 2; done
#   progress_done
#
#   progress_run "installing rust" "$log" curl -X POST …   # one long command
#
# The silences this fills are real: a container that has to rescan its packages
# can take ten minutes to answer, and a bootstrap that prints nothing for ten
# minutes is indistinguishable from one that has hung.
#
# On a terminal it rewrites one line. Piped — CI, a log file — it prints a line
# every 30 seconds instead, because \r in a log file makes one unreadable line
# and a build log wants a timestamped trail anyway.

_PROGRESS_LABEL=""
_PROGRESS_START=0
_PROGRESS_LAST=0

_progress_elapsed() { echo $(( $(date +%s) - _PROGRESS_START )); }

progress_start() {
    _PROGRESS_LABEL=$1
    _PROGRESS_START=$(date +%s)
    _PROGRESS_LAST=0
    if [ -t 1 ]; then
        printf '  %s… 0s' "$_PROGRESS_LABEL"
    else
        printf '  %s…\n' "$_PROGRESS_LABEL"
    fi
}

progress_tick() {
    local elapsed
    elapsed=$(_progress_elapsed)
    if [ -t 1 ]; then
        printf '\r\033[K  %s… %ss' "$_PROGRESS_LABEL" "$elapsed"
    elif [ $((elapsed - _PROGRESS_LAST)) -ge 30 ]; then
        _PROGRESS_LAST=$elapsed
        printf '  still %s… %ss\n' "$_PROGRESS_LABEL" "$elapsed"
    fi
}

progress_done() {
    local elapsed
    elapsed=$(_progress_elapsed)
    if [ -t 1 ]; then
        printf '\r\033[K  %s… done in %ss\n' "$_PROGRESS_LABEL" "$elapsed"
    else
        printf '  %s… done in %ss\n' "$_PROGRESS_LABEL" "$elapsed"
    fi
}

progress_fail() {
    local elapsed
    elapsed=$(_progress_elapsed)
    if [ -t 1 ]; then
        printf '\r\033[K  %s… failed after %ss\n' "$_PROGRESS_LABEL" "$elapsed" >&2
    else
        printf '  %s… failed after %ss\n' "$_PROGRESS_LABEL" "$elapsed" >&2
    fi
}

# progress_run <label> <logfile> <command…>
#
# Runs the command with its output in the log, ticking meanwhile. On failure the
# last lines of the log go to stderr, since the whole point of hiding output is
# that it is uninteresting until it isn't. Returns the command's exit code.
progress_run() {
    local label=$1 log=$2
    shift 2

    # A sentinel file rather than `kill -0 $pid`: a finished child stays a
    # zombie until it is waited on, and kill -0 succeeds on a zombie, so that
    # loop never ends.
    local sentinel="$log.exit"
    rm -f "$sentinel"

    progress_start "$label"
    ( set +e; "$@" >"$log" 2>&1; echo $? >"$sentinel" ) &

    while [ ! -f "$sentinel" ]; do
        progress_tick
        sleep 1
    done

    local code
    code=$(cat "$sentinel")
    rm -f "$sentinel"

    if [ "$code" -eq 0 ]; then
        progress_done
    else
        progress_fail
        tail -20 "$log" >&2
        echo "  full output: $log" >&2
    fi
    return "$code"
}
