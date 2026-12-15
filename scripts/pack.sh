#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="$(node -p "require('$ROOT/manifest.json').version")"
DIST="$ROOT/dist"
NAME="clash-proxy-extension-${VERSION}"
CHROME_DIR="$DIST/chrome"
EDGE_DIR="$DIST/edge"
CRX_DIR="$DIST/crx"

mkdir -p "$DIST" "$CHROME_DIR" "$EDGE_DIR" "$CRX_DIR"
STAGE="$(mktemp -d "$DIST/stage.XXXXXX")"

cleanup() {
  rm -rf "$STAGE"
}
trap cleanup EXIT

rm -f "$CHROME_DIR/$NAME.zip" "$EDGE_DIR/$NAME.zip" "$CRX_DIR/$NAME.crx"

cd "$STAGE"
mkdir -p icons
cp "$ROOT/manifest.json" \
  "$ROOT/background.js" \
  "$ROOT/shared.js" \
  "$ROOT/popup.html" \
  "$ROOT/popup.css" \
  "$ROOT/popup.js" \
  .
cp "$ROOT/icons/icon16.png" \
  "$ROOT/icons/icon32.png" \
  "$ROOT/icons/icon48.png" \
  "$ROOT/icons/icon128.png" \
  icons/

zip -q -X "$CHROME_DIR/$NAME.zip" \
  manifest.json \
  background.js \
  shared.js \
  popup.html \
  popup.css \
  popup.js \
  icons/icon16.png \
  icons/icon32.png \
  icons/icon48.png \
  icons/icon128.png

cp "$CHROME_DIR/$NAME.zip" "$EDGE_DIR/$NAME.zip"
node "$ROOT/scripts/build-crx.mjs" "$CHROME_DIR/$NAME.zip" "$CRX_DIR/$NAME.crx"
node "$ROOT/scripts/verify-crx.mjs" "$CRX_DIR/$NAME.crx"

cd "$DIST"
if command -v shasum >/dev/null 2>&1; then
  shasum -a 256 \
    "chrome/$NAME.zip" \
    "edge/$NAME.zip" \
    "crx/$NAME.crx" > SHA256SUMS
else
  sha256sum \
    "chrome/$NAME.zip" \
    "edge/$NAME.zip" \
    "crx/$NAME.crx" > SHA256SUMS
fi

echo "Chrome ZIP: $CHROME_DIR/$NAME.zip"
echo "Edge ZIP:   $EDGE_DIR/$NAME.zip"
echo "CRX:        $CRX_DIR/$NAME.crx"
echo "Checksums:  $DIST/SHA256SUMS"
