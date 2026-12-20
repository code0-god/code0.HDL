#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
DEPLOYED_SHA=$(git rev-parse HEAD)
export DEPLOYED_SHA
npm run build:pages

tmp=$(mktemp -d)
cleanup() {
  git worktree remove --force "$tmp/pages" || true
  rmdir "$tmp"
}
trap cleanup EXIT
git worktree add --detach --no-checkout "$tmp/pages" HEAD
cp -R out/. "$tmp/pages/"
git -C "$tmp/pages" add --force --all
tree=$(git -C "$tmp/pages" write-tree)
snapshot=$(git commit-tree "$tree" -m "Publish Pages from $DEPLOYED_SHA")
git push --force origin "$snapshot:refs/heads/gh-pages"
