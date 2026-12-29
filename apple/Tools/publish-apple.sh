#!/bin/bash
# Archive Office Noun for release. With --upload, sign the archive and send it to TestFlight.
# Both ways build the same archive, so a practice run covers everything except Apple's signature.
#
# Needs full Xcode. --upload also needs:
#   BUILD_NUMBER                              a whole number higher than the last upload
#   APPLE_TEAM_ID, ASC_KEY_ID, ASC_ISSUER_ID  the account, and an Admin team key for it
#   ASC_KEY_PATH or ASC_KEY_P8                that key, as a file or as its contents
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
if [[ -n "${BUILD_NUMBER:-}" && ! "$BUILD_NUMBER" =~ ^[1-9][0-9]{0,17}$ ]]; then
    echo "BUILD_NUMBER has to be a whole number." >&2
    exit 1
fi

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
echo "Archived $bundle $version ($build)."
if [[ "$upload" -eq 0 ]]; then exit 0; fi

key="${ASC_KEY_PATH:-}"
if [[ -z "$key" ]]; then
    key="$work/AuthKey_$ASC_KEY_ID.p8"
    (umask 077; printf '%s\n' "$ASC_KEY_P8" > "$key")
fi
# An unsigned archive doesn't say whose it is, so the export has to.
cp Release/ExportOptions-AppStore.plist "$work/ExportOptions.plist"
plutil -insert teamID -string "$APPLE_TEAM_ID" "$work/ExportOptions.plist"

echo "Signing and uploading $version ($build)..."
xcodebuild -exportArchive \
    -archivePath "$archive" \
    -exportPath "$work/export" \
    -exportOptionsPlist "$work/ExportOptions.plist" \
    -allowProvisioningUpdates \
    -authenticationKeyPath "$key" \
    -authenticationKeyID "$ASC_KEY_ID" \
    -authenticationKeyIssuerID "$ASC_ISSUER_ID"
echo "Sent $version ($build) to App Store Connect."
