#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SOURCE="$ROOT/icons/icon.svg"
ASSET_DIR="$ROOT/store/assets"

if ! command -v rsvg-convert >/dev/null 2>&1; then
  echo "rsvg-convert is required to rebuild the icon PNG files." >&2
  exit 1
fi

for size in 16 32 48 128; do
  rsvg-convert --width "$size" --height "$size" "$SOURCE" \
    --output "$ROOT/icons/icon${size}.png"
done

mkdir -p "$ASSET_DIR"
rsvg-convert --width 300 --height 300 "$SOURCE" \
  --output "$ASSET_DIR/edge-icon-300.png"
cp "$ROOT/icons/icon128.png" "$ASSET_DIR/chrome-icon-128.png"

echo "Rebuilt icons: 16, 32, 48, 128 px and store icons"
