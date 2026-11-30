#!/usr/bin/env bash
# Renders brand/*.html to PNGs in public/ with headless Chrome.
set -euo pipefail
cd "$(dirname "$0")/.."

CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
mkdir -p public

render() {
  local src=$1 out=$2 size=$3
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --virtual-time-budget=5000 --window-size="$size" --screenshot="$PWD/$out" "file://$PWD/$src" >/dev/null 2>&1
  echo "rendered $out"
}

render brand/og.html public/og.png 1200,630
render brand/logo.html public/logo.png 512,512
