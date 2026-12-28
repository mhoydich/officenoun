#!/bin/bash
# Archive and optionally upload Office Noun to App Store Connect / TestFlight.
# Requires full Xcode, an Apple Developer Team ID, and an App Store Connect API key for --upload.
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

if ! xcodebuild -version >/dev/null 2>&1; then
    echo "Full Xcode is required to archive and upload Apple platforms." >&2
    exit 1
fi

work=$(mktemp -d "${TMPDIR:-/tmp}/office-release.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
archive="$work/$scheme.xcarchive"
export_dir="$work/export"

if [[ "$upload" -eq 1 ]]; then
    for var in APPLE_TEAM_ID ASC_KEY_ID ASC_ISSUER_ID; do
        if [[ -z "${!var:-}" ]]; then
            echo "Missing required environment variable: $var" >&2
            exit 1
        fi
    done
    key_path="${ASC_KEY_PATH:-}"
    if [[ -z "$key_path" ]]; then
        if [[ -z "${ASC_KEY_P8:-}" ]]; then
            echo "Set ASC_KEY_PATH or ASC_KEY_P8 with your App Store Connect API private key." >&2
            exit 1
        fi
        key_path="$work/AuthKey_${ASC_KEY_ID}.p8"
        printf '%s\n' "$ASC_KEY_P8" > "$key_path"
        chmod 600 "$key_path"
    fi

    echo "Archiving signed $scheme ($platform) for App Store Connect..."
    xcodebuild archive \
        -project OfficeNoun.xcodeproj \
        -scheme "$scheme" \
        -configuration Release \
        -sdk "$sdk" \
        -destination "generic/platform=$platform" \
        -archivePath "$archive" \
        -derivedDataPath "$work/derived" \
        -allowProvisioningUpdates \
        -authenticationKeyPath "$key_path" \
        -authenticationKeyID "$ASC_KEY_ID" \
        -authenticationKeyIssuerID "$ASC_ISSUER_ID" \
        DEVELOPMENT_TEAM="$APPLE_TEAM_ID" \
        SWIFT_TREAT_WARNINGS_AS_ERRORS=YES

    echo "Uploading $scheme ($platform) to App Store Connect / TestFlight..."
    xcodebuild -exportArchive \
        -archivePath "$archive" \
        -exportPath "$export_dir" \
        -exportOptionsPlist Release/ExportOptions-AppStore.plist \
        -allowProvisioningUpdates \
        -authenticationKeyPath "$key_path" \
        -authenticationKeyID "$ASC_KEY_ID" \
        -authenticationKeyIssuerID "$ASC_ISSUER_ID"

    echo "Uploaded $scheme ($platform) to App Store Connect."
else
    echo "Running unsigned archive dry-run for $scheme ($platform)..."
    xcodebuild -quiet archive \
        -project OfficeNoun.xcodeproj \
        -scheme "$scheme" \
        -configuration Release \
        -sdk "$sdk" \
        -destination "generic/platform=$platform" \
        -archivePath "$archive" \
        -derivedDataPath "$work/derived" \
        CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO \
        "CODE_SIGN_IDENTITY=" DEVELOPMENT_TEAM= \
        SWIFT_TREAT_WARNINGS_AS_ERRORS=YES
    test -d "$archive/Products/Applications"
    echo "Verified unsigned archive for $scheme ($platform)."
fi
