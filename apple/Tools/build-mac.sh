#!/bin/bash
# Local development build with the macOS Command Line Tools. No developer identity required.
set -euo pipefail
cd "$(dirname "$0")/.."
out="${1:-Local/Office Noun.app}"
work=$(mktemp -d "${TMPDIR:-/tmp}/officenoun-mac.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
app="$work/Office Noun.app"
contents="$app/Contents"
mkdir -p "$contents/MacOS" "$contents/Resources"
swiftc -swift-version 6 -parse-as-library -warnings-as-errors -target "$(uname -m)-apple-macosx14.0" \
    -O -whole-module-optimization -module-name OfficeNoun \
    -module-cache-path "${OFFICE_MODULE_CACHE:-$work/cache}" \
    -framework AVKit Core/*.swift App/*.swift Phone/{Look,Strike,Cast,Horse,Nameplate,Band}.swift -o "$contents/MacOS/OfficeNoun"
cp -R Resources/Station Resources/Phone Resources/Door Resources/PrivacyInfo.xcprivacy Resources/OfficeNoun.icns "$contents/Resources/"
info="$contents/Info.plist"
cp Configuration/macOS.plist "$info"
plutil -replace CFBundleDevelopmentRegion -string en "$info"
plutil -replace CFBundleIdentifier -string xyz.officenoun.tv "$info"
plutil -replace CFBundleExecutable -string OfficeNoun "$info"
plutil -replace CFBundleName -string "Office Noun" "$info"
plutil -replace CFBundleShortVersionString -string 1.1.0 "$info"
plutil -replace CFBundleVersion -string 4 "$info"
plutil -replace ITSAppUsesNonExemptEncryption -bool NO "$info"
plutil -replace LSMinimumSystemVersion -string 14.0 "$info"
plutil -lint "$info"
codesign --force --sign - --entitlements Configuration/Mac.entitlements --options runtime "$app"
codesign --verify --strict --verbose=2 "$app"
mkdir -p "$(dirname "$out")"
if [[ -e "$out" || -L "$out" ]]; then
    if [[ "$out" != "Local/Office Noun.app" || -L "$out" ]] ||
       [[ "$(plutil -extract CFBundleIdentifier raw "$out/Contents/Info.plist" 2>/dev/null)" != "xyz.officenoun.tv" ]]; then
        echo "Choose a fresh output directory for this build." >&2
        exit 1
    fi
    rm -rf "$out"
fi
mv "$app" "$out"
printf 'Built %s\n' "$out"
