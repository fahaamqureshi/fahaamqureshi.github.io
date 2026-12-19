#!/usr/bin/env bash
# Rebuilds ../effects.js from canvasui (MIT + Commons Clause: used here as part of this website).
set -euo pipefail
cd "$(dirname "$0")"
[ -d canvas-ui ] || git clone --depth 1 https://github.com/DavidHDev/canvas-ui.git canvas-ui
[ -d node_modules ] || npm install --no-save esbuild three@0.185.1
NODE_PATH="$PWD/node_modules" npx esbuild effects-entry.ts --bundle --minify --format=iife \
  --target=es2020 --outfile=../effects.js --log-level=warning '--define:import.meta.url="https://localhost/x/y.js"'
