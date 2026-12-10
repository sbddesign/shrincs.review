#!/usr/bin/env bash
# Rebuild site/public/js/hero3d-scene.js from hero3d/scene.js (design/spirit-bomb-3d experiment).
# three is pinned here rather than added to the workspace, so the main lockfile is untouched.
set -euo pipefail
cd "$(dirname "$0")"
TMP=$(mktemp -d)
cp scene.js entry-scene.js "$TMP/"
(cd "$TMP" && npm init -y >/dev/null && npm i --silent three@0.181.0 esbuild@0.25.0 \
  && npx esbuild entry-scene.js --bundle --minify --format=iife --target=es2019 --legal-comments=eof --outfile=out.js)
cp "$TMP/out.js" ../public/js/hero3d-scene.js
rm -rf "$TMP"
