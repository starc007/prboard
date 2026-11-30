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

# Round favicon: transparent 512px PNG, then a 16/32/48 .ico built from PNG frames.
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --default-background-color=00000000 --window-size=512,512 \
  --screenshot="$PWD/public/icon.png" "file://$PWD/brand/icon.html" >/dev/null 2>&1
echo "rendered public/icon.png"

tmp=$(mktemp -d)
for s in 16 32 48; do sips -z $s $s public/icon.png --out "$tmp/$s.png" >/dev/null; done
python3 -I - "$tmp" public/favicon.ico <<'EOF'
import struct, sys
src, out = sys.argv[1], sys.argv[2]
sizes = [16, 32, 48]
pngs = [open(f"{src}/{s}.png", "rb").read() for s in sizes]
offset, entries, data = 6 + 16 * len(pngs), b"", b""
for s, png in zip(sizes, pngs):
    entries += struct.pack("<BBBBHHII", s, s, 0, 0, 1, 32, len(png), offset + len(data))
    data += png
open(out, "wb").write(struct.pack("<HHH", 0, 1, len(pngs)) + entries + data)
EOF
rm -rf "$tmp"
echo "built public/favicon.ico"
