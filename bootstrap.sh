#!/usr/bin/env bash
# Prepare the browser runtime and serve the site locally. Ctrl-C stops it.
set -euo pipefail
cd "$(dirname "$0")"
for tool in node npm java javac; do
  command -v "$tool" >/dev/null || { echo "Missing required build tool: $tool" >&2; exit 1; }
done
node -e 'if (Number(process.versions.node.split(".")[0]) < 22) throw new Error("Use Node 22 or newer")'
[ -d node_modules ] || npm ci
npm run prepare:chisel
npm run build
exec npm start -- -H 127.0.0.1
