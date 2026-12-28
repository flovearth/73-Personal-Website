#!/usr/bin/env bash
# Rebuilds assets/vendor/three.min.js (tree-shaken Three.js). Run only when upgrading Three.js.
set -euo pipefail
cd "$(dirname "$0")"
VERSION="${1:-0.188.0}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp three-entry.js "$tmp/"
(cd "$tmp" && npm init -y >/dev/null && npm i --silent "three@$VERSION" esbuild >/dev/null \
  && npx esbuild three-entry.js --bundle --minify --format=esm --legal-comments=eof --outfile=three.min.js)
cp "$tmp/three.min.js" ../assets/vendor/three.min.js
echo "Built three@$VERSION -> assets/vendor/three.min.js"
