#!/bin/bash
# Archive Office Noun for release. With --upload, sign the archive and send it to TestFlight.
# Both ways build the same archive, so a practice run covers everything except Apple's signature.
#
# Needs full Xcode. --upload also needs:
#   BUILD_NUMBER                              a whole number higher than the last upload
#   APPLE_TEAM_ID, ASC_KEY_ID, ASC_ISSUER_ID  the account, and an Admin team key for it
#   ASC_KEY_PATH or ASC_KEY_P8                that key, as a file or as its contents
#
# OFFICE_COIN=1 puts the office's own coin in the iPhone's gift shop, its own collection on the walls, and a television
# in the room. Apple is told that build is for internal testing only, so it can't go to outside testers or the store.
set -euo pipefail
cd "$(dirname "$0")/.."

case "${1:-}" in
    ios)   scheme=OfficeNoun;    platform="iOS";   sdk=iphoneos ;;
    tvos)  scheme=OfficeNounTV;  platform="tvOS";  sdk=appletvos ;;
    macos) scheme=OfficeNounMac; platform="macOS"; sdk=macosx ;;
    *) echo "Usage: Tools/publish-apple.sh ios|tvos|macos [--upload]" >&2; exit 2 ;;
esac

upload=0
if [[ "${2:-}" == "--upload" ]]; then
    upload=1
elif [[ $# -gt 1 ]]; then
    echo "Unknown flag: ${2:-}" >&2
    exit 2
fi

if [[ "$upload" -eq 1 ]]; then
    for var in BUILD_NUMBER APPLE_TEAM_ID ASC_KEY_ID ASC_ISSUER_ID; do
        if [[ -z "${!var:-}" ]]; then
            echo "Missing required environment variable: $var" >&2
            exit 1
        fi
    done
    if [[ -z "${ASC_KEY_PATH:-}" && -z "${ASC_KEY_P8:-}" ]]; then
        echo "Set ASC_KEY_PATH or ASC_KEY_P8 with your App Store Connect API private key." >&2
        exit 1
    fi
    # Keep the key in this shell. The build has no use for it.
    export -n ASC_KEY_P8
fi
coin="${OFFICE_COIN:-}"
if [[ -n "$coin" && "$scheme" != OfficeNoun ]]; then
    echo "Only the iPhone app has a gift shop." >&2
    exit 1
fi
if [[ -n "${BUILD_NUMBER:-}" && ! "$BUILD_NUMBER" =~ ^[1-9][0-9]{0,17}$ ]]; then
    echo "BUILD_NUMBER has to be a whole number." >&2
    exit 1
fi

source Tools/xcode.sh
if ! xcodebuild -version >/dev/null 2>&1; then
    echo "Full Xcode is required to archive and upload Apple platforms." >&2
    exit 1
fi

work=$(mktemp -d "${TMPDIR:-/tmp}/office-release.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
archive="$work/$scheme.xcarchive"

# The archive isn't signed. Signing it here would need a development profile, and Apple only makes
# one for a team with a registered device. The export below signs the finished app instead.
if [[ "$sdk" == macosx ]]; then
    # Signed to run locally, so the sandbox entitlements are there for the export to read.
    settings=(CODE_SIGN_STYLE=Manual "CODE_SIGN_IDENTITY=-" DEVELOPMENT_TEAM=)
else
    settings=(CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO "CODE_SIGN_IDENTITY=" DEVELOPMENT_TEAM=)
fi
if [[ -n "${BUILD_NUMBER:-}" ]]; then settings+=("CURRENT_PROJECT_VERSION=$BUILD_NUMBER"); fi
if [[ -n "$coin" ]]; then settings+=(SWIFT_ACTIVE_COMPILATION_CONDITIONS=OFFICE_COIN); fi

echo "Archiving $scheme for $platform..."
xcodebuild -quiet archive \
    -project OfficeNoun.xcodeproj \
    -scheme "$scheme" \
    -configuration Release \
    -sdk "$sdk" \
    -destination "generic/platform=$platform" \
    -archivePath "$archive" \
    -derivedDataPath "$work/derived" \
    "${settings[@]}" \
    SWIFT_TREAT_WARNINGS_AS_ERRORS=YES

app="$archive/Products/Applications/$scheme.app"
info="$app/Info.plist"
if [[ "$sdk" == macosx ]]; then info="$app/Contents/Info.plist"; fi
bundle=$(plutil -extract CFBundleIdentifier raw -o - "$info")
version=$(plutil -extract CFBundleShortVersionString raw -o - "$info")
build=$(plutil -extract CFBundleVersion raw -o - "$info")
if [[ -n "${BUILD_NUMBER:-}" && "$build" != "$BUILD_NUMBER" ]]; then
    echo "The archive says build $build, not $BUILD_NUMBER." >&2
    exit 1
fi
if [[ "$scheme" == OfficeNoun ]]; then
    # Look for the coin's address in the finished app. It's in one kind of build and never in the other.
    address=$(sed -n 's/.*private static let ours = "\([A-Za-z0-9]*\)".*/\1/p' Phone/Shop.swift)
    found=''
    if grep -aqF "${address:?The gift shop has no address to look for.}" "$app/$scheme"; then found=1; fi
    if [[ -n "$coin" && -z "$found" ]]; then echo "Our coin didn't make it into the gift shop." >&2; exit 1; fi
    if [[ -z "$coin" && -n "$found" ]]; then echo "Our coin has got into the version for the store." >&2; exit 1; fi
    # The game on the television goes where the coin goes. Apple doesn't want anything in an app that nobody can get to, so there's to be no trace of it in the store's.
    found=''
    if LC_ALL=C grep -aqE 'LookUp|_officenoun\._tcp' "$app/$scheme"; then found=1; fi
    if [[ -n "$coin" && -z "$found" ]]; then echo "The game on the television didn't make it into ours." >&2; exit 1; fi
    if [[ -z "$coin" && -n "$found" ]]; then echo "The game on the television has got into the version for the store." >&2; exit 1; fi
    # Linked the ordinary way, this one would keep the app from opening on an iPhone from before iOS 26.
    if [[ "$(otool -l "$app/$scheme" 2>/dev/null | awk '$1 == "cmd" { how = $2 } /DeclaredAgeRange/ { print how }')" == LC_LOAD_DYLIB ]]; then
        echo "DeclaredAgeRange isn't linked weakly, so the app wouldn't open on an iPhone from before iOS 26." >&2
        exit 1
    fi
    # Only the games on the television look round the Wi-Fi, and the store's version hasn't got those. So it doesn't say it might.
    if [[ -z "$coin" ]]; then
        for key in NSLocalNetworkUsageDescription NSBonjourServices; do
            if plutil -type "$key" "$info" >/dev/null 2>&1; then plutil -remove "$key" "$info"; fi
        done
    fi
fi
# The Mac app's signed already. The others get what they're allowed to do put in here, for Apple's signing to copy.
if [[ "$sdk" != macosx ]]; then Tools/allowed.sh put "$app"; fi
echo "Archived $bundle $version ($build)${coin:+, with our own coin in the gift shop}."
if [[ "$upload" -eq 0 ]]; then exit 0; fi

key="${ASC_KEY_PATH:-}"
if [[ -z "$key" ]]; then
    key="$work/AuthKey_$ASC_KEY_ID.p8"
    (umask 077; printf '%s\n' "$ASC_KEY_P8" > "$key")
fi
# An unsigned archive doesn't say whose it is, so the export has to.
cp Release/ExportOptions-AppStore.plist "$work/ExportOptions.plist"
plutil -insert teamID -string "$APPLE_TEAM_ID" "$work/ExportOptions.plist"
if [[ -n "$coin" ]]; then plutil -insert testFlightInternalTestingOnly -bool YES "$work/ExportOptions.plist"; fi

# These logs are public, so nobody's name, address or token goes into them.
private() {
    LC_ALL=C sed -l -E \
        -e 's/eyJ[A-Za-z0-9_.-]+/(token)/g' \
        -e 's/[^[:space:]"<>]+@[^[:space:]"<>]+/(email)/g' \
        -e 's/(Distribution|Development|Developer|Installer|Application): [^("]+\(/\1: (name) (/g' \
        -e 's/("[A-Za-z]*[Nn]ame"[[:space:]]*:[[:space:]]*)"[^"]*"/\1"(name)"/g'
}

sign() {    # <options> <folder>
    local status=0
    xcodebuild -exportArchive \
        -archivePath "$archive" \
        -exportPath "$2" \
        -exportOptionsPlist "$1" \
        -allowProvisioningUpdates \
        -authenticationKeyPath "$key" \
        -authenticationKeyID "$ASC_KEY_ID" \
        -authenticationKeyIssuerID "$ASC_ISSUER_ID" 2>&1 | private || status=$?
    if [[ "$status" -eq 0 ]]; then return; fi
    # That can be one vague line. Apple's own reason is in the log Xcode leaves behind.
    echo "From Xcode's own log:" >&2
    { find "${TMPDIR:-/tmp}" -maxdepth 2 -path '*.xcdistributionlogs/*' -name '*.log' -exec \
        grep -hiE 'error domain|error:|denied|forbidden|permission|agreement|missingApp|ITMS-' {} + \
        | private | cut -c1-400 | awk '!seen[$0]++' | tail -n 40; } >&2 || true
    return "$status"
}
# A key can't switch this one on, and what Xcode says about it doesn't help anybody.
untold() {
    echo "Nothing's been sent. The app asks Apple for a permission called Declared Age Range, and only a person can switch that on. If nobody has yet, that's why this stopped: sign in at developer.apple.com, go to Certificates, Identifiers & Profiles, then Identifiers, then $bundle, tick Declared Age Range and press Save. Then run this again." >&2
}

if [[ "$sdk" != macosx ]] && Tools/allowed.sh asks "$app"; then
    # A permission that gets lost on the way doesn't say so. So one's signed to keep here first, and looked at.
    cp "$work/ExportOptions.plist" "$work/Keep.plist"
    plutil -replace destination -string export "$work/Keep.plist"
    echo "Signing one to look at..."
    { sign "$work/Keep.plist" "$work/look" \
        && unzip -q "$work"/look/*.ipa -d "$work/look" \
        && Tools/allowed.sh look "$work/look/Payload/$scheme.app"; } || { untold; exit 1; }
fi

echo "Signing and uploading $version ($build)..."
sign "$work/ExportOptions.plist" "$work/export"
echo "Sent $version ($build) to App Store Connect."
