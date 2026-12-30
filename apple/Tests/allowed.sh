#!/bin/bash
# Tools/allowed.sh with a pretend app, a pretend widget, and Apple's real signing tool. Nothing here is ours, and nothing leaves this folder.
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d "${TMPDIR:-/tmp}/office-allowed.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
export OFFICE_ALLOWED="$work/files"
app="$work/Pretend.app"; widget="$app/PlugIns/PretendWidget.appex"
mkdir -p "$OFFICE_ALLOWED" "$widget"

about() {   # <Info.plist> <name> <kind>
    plutil -create xml1 "$1"
    plutil -insert CFBundleExecutable -string "$2" "$1"
    plutil -insert CFBundleIdentifier -string "xyz.example.$2" "$1"
    plutil -insert CFBundlePackageType -string "$3" "$1"
}
fresh() {
    cp /usr/bin/true "$app/Pretend"; cp /usr/bin/true "$widget/PretendWidget"; chmod u+w "$app/Pretend" "$widget/PretendWidget"
    rm -rf "$app/_CodeSignature" "$widget/_CodeSignature"
    codesign --remove-signature "$app/Pretend" 2>/dev/null; codesign --remove-signature "$widget/PretendWidget" 2>/dev/null
}
about "$app/Info.plist" Pretend APPL; about "$widget/Info.plist" PretendWidget XPC!
expect() {  # <what we should hear> <ends well: 0 or 1> <command…>
    local want="$1" how="$2" said result=0; shift 2
    said=$("$@" 2>&1) || result=1
    if [[ "$said" != *"$want"* || "$result" != "$how" ]]; then echo "Wanted \"$want\" and $how from: $*. Got $result:" >&2; echo "$said" >&2; exit 1; fi
}

# Nothing asked for: it's left exactly as it was.
fresh; before=$(shasum "$app/Pretend")
expect "doesn't ask Apple for anything" 0 Tools/allowed.sh put "$app"
[[ "$(shasum "$app/Pretend")" == "$before" ]]
expect "" 1 Tools/allowed.sh asks "$app"

# Asked for: it goes in, and it's found again.
echo '{"com.apple.security.application-groups": ["group.xyz.example"], "com.apple.developer.associated-domains": ["applinks:example.com"], "com.apple.developer.declared-age-range": true}' | plutil -convert xml1 -o "$OFFICE_ALLOWED/Pretend.entitlements" -
echo '{"com.apple.security.application-groups": ["group.xyz.example"]}' | plutil -convert xml1 -o "$OFFICE_ALLOWED/PretendWidget.entitlements" -
expect "" 0 Tools/allowed.sh asks "$app"
expect "has lost" 1 Tools/allowed.sh look "$app"
expect "Pretend.app is allowed: com.apple.developer.associated-domains, com.apple.developer.declared-age-range, com.apple.security.application-groups." 0 Tools/allowed.sh put "$app"
expect "PretendWidget.appex is allowed: com.apple.security.application-groups." 0 Tools/allowed.sh look "$app"
codesign --verify --deep --strict "$app"

# The widget loses it, and then one group of two goes missing from the app.
codesign --force --sign - "$widget" 2>/dev/null; codesign --force --sign - --entitlements "$OFFICE_ALLOWED/Pretend.entitlements" "$app" 2>/dev/null
expect "PretendWidget.appex has lost ['com.apple.security.application-groups']" 1 Tools/allowed.sh look "$app"
Tools/allowed.sh put "$app" >/dev/null
plutil -insert 'com\.apple\.security\.application-groups.1' -string group.xyz.another "$OFFICE_ALLOWED/Pretend.entitlements"
expect "Pretend.app has lost ['com.apple.security.application-groups']" 1 Tools/allowed.sh look "$app"

# Only the app asks: its widget still has to be signed first, or the app's own signature won't go on.
rm "$OFFICE_ALLOWED/PretendWidget.entitlements"; fresh
expect "PretendWidget.appex is allowed: nothing special." 0 Tools/allowed.sh put "$app"

# Signed the way a developer's phone wants it.
plutil -insert get-task-allow -bool YES "$OFFICE_ALLOWED/Pretend.entitlements"
expect "signed for a developer" 1 Tools/allowed.sh put "$app"
echo "What an app's allowed to do gets into its signature, and we notice when it doesn't."
