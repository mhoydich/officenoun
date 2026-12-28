#!/bin/bash
# Build a compressed drag-to-Applications DMG for the local Mac app.
set -euo pipefail
cd "$(dirname "$0")/.."
app="${1:-Local/Office Noun.app}"
version=$(plutil -extract CFBundleShortVersionString raw "$app/Contents/Info.plist")
arch=$(uname -m)
out="${2:-Local/Office-Noun-${version}-macOS-${arch}.dmg}"
if [[ ! -d "$app" ]]; then
    echo "Build the Mac app first with Tools/build-mac.sh." >&2
    exit 1
fi
work=$(mktemp -d "${TMPDIR:-/tmp}/officenoun-dmg.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
stage="$work/stage"
mkdir -p "$stage"
cp -R "$app" "$stage/Office Noun.app"
ln -s /Applications "$stage/Applications"
mkdir -p "$(dirname "$out")"
rm -f "$out"
hdiutil create -volname "Office Noun ${version}" -srcfolder "$stage" -ov -format UDZO -imagekey zlib-level=9 "$out" >/dev/null
hdiutil verify "$out" >/dev/null
printf 'Built %s (%s bytes)\n' "$out" "$(stat -f%z "$out")"
