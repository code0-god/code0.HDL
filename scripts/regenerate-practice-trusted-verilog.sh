#!/bin/bash
set -eu

root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
check=false

if [ "${1:-}" = "--check" ]; then
  check=true
elif [ "$#" -ne 0 ]; then
  echo "usage: $0 [--check]" >&2
  exit 2
fi

# bsc comes from PATH where a developer installed it, and otherwise from the
# package bootstrap.sh staged for the sandbox under infra/piston/data: the same
# build the graders run against, with the environment file that package ships.
# A missing compiler is an error here, never a skipped check.
if ! command -v bsc >/dev/null 2>&1; then
  staged=$(ls -d "$root"/infra/piston/data/packages/bsv/*/ 2>/dev/null | sort | tail -1)
  if [ -n "$staged" ] && [ -f "$staged/environment" ] && [ -x "$staged/bin/bsc" ]; then
    # shellcheck disable=SC1091
    ( cd "$staged" && . ./environment && cd "$root" && exec bash "$0" "$@" )
    exit $?
  fi
  echo "$0: bsc is not on PATH and no staged bsv package was found under infra/piston/data/packages/bsv; install bsc or run ./bootstrap.sh first" >&2
  exit 127
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

while IFS= read -r grader; do
  metadata="${grader%/grader}/problem.yaml"
  [ -f "$metadata" ] || continue
  top=$(grep '^graderTop:' "$metadata" | cut -d '"' -f 2)
  adapter=$(grep '^graderAdapter:' "$metadata" | cut -d '"' -f 2 || true)
  target="$grader/TrustedTestbench.v"
  build="$work/$(basename "${grader%/grader}")-$(basename "$(dirname "${grader%/grader}")")"
  mkdir -p "$build"
  cp "$grader/Reference.bsv" "$build/Main.bsv"

  flags="-remove-dollar -no-show-timestamps -no-show-version -verilog -u -bdir $build -vdir $build -info-dir $build"
  if [ -n "$adapter" ]; then
    cp "$grader/$adapter" "$build/$adapter"
    bsc $flags -g "$top" "$build/$adapter"
  else
    bsc $flags -g "$top" "$build/Main.bsv"
  fi
  bsc $flags -g mkTestbench "$grader/Testbench.bsv"

  generated="$build/mkTestbench.v"
  [ "$(grep -Ec '^[[:space:]]*module[[:space:]]+mkTestbench([[:space:](]|$)' "$generated")" -eq 1 ]
  [ "$(grep -Ec "^[[:space:]]*module[[:space:]]+$top([[:space:](]|$)" "$generated")" -eq 0 ]
  grep -Eq "[[:space:]]$top[[:space:]]+[A-Za-z_][A-Za-z0-9_]*[[:space:]]*\(" "$generated"

  normalized="$build/TrustedTestbench.v"
  awk '
    NF { last = NR }
    { lines[NR] = $0 }
    END {
      for (line = 1; line <= last; line++) print lines[line]
    }
  ' "$generated" > "$normalized"
  generated="$normalized"

  if [ "$check" = true ]; then
    cmp -s "$generated" "$target"
  else
    cp "$generated" "$target"
  fi
done < <(find "$root/practice/bsv" -type d -name grader | sort)
