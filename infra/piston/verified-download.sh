#!/usr/bin/env bash

sha256_file() {
    if command -v sha256sum >/dev/null 2>&1; then
        sha256sum "$1" | awk '{print $1}'
    elif command -v shasum >/dev/null 2>&1; then
        shasum -a 256 "$1" | awk '{print $1}'
    else
        echo "need sha256sum or shasum to verify downloads" >&2
        return 1
    fi
}

verify_sha256() { [ "$(sha256_file "$1")" = "$2" ]; }

verified_cache_valid() { [ -s "$1" ] && verify_sha256 "$1" "$2"; }

verified_download() {
    local out=$1 expected=$2 tmp
    shift 2
    if verified_cache_valid "$out" "$expected"; then
        return
    fi
    rm -f "$out"
    tmp="$out.tmp.$$"
    rm -f "$tmp"
    if ! "$@" "$tmp"; then
        rm -f "$tmp"
        return 1
    fi
    if ! verify_sha256 "$tmp" "$expected"; then
        rm -f "$tmp"
        return 1
    fi
    mv "$tmp" "$out"
}
