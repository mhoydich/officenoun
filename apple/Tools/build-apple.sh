#!/bin/bash
# Build unsigned products in a disposable directory. Uses only installed SDKs.
set -euo pipefail
cd "$(dirname "$0")/.."
case "${1:-}" in
    ios)   scheme=OfficeNoun;   platform=iOS;  sdk=iphoneos;  sim=iphonesimulator; family=iPhone ;;
    tvos)  scheme=OfficeNounTV; platform=tvOS; sdk=appletvos; sim=appletvsimulator; family='Apple TV' ;;
    macos) scheme=OfficeNounMac; platform=macOS; sdk=macosx; sim='' ;;
    *) echo "Usage: Tools/build-apple.sh ios|tvos|macos [--test]" >&2; exit 2 ;;
esac
if [[ $# -gt 2 || ( $# -eq 2 && ( "$2" != --test || -z "$sim" ) ) ]]; then
    echo "Use --test only with ios or tvos." >&2
    exit 2
fi
if ! xcodebuild -version; then
    echo "Select full Xcode with this platform installed. For a local Mac build, use Tools/build-mac.sh." >&2
    exit 1
fi
work=$(mktemp -d "${TMPDIR:-/tmp}/office-build.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
project=(-project OfficeNoun.xcodeproj -scheme "$scheme")
flags=(-derivedDataPath "$work/derived" CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO
       "CODE_SIGN_IDENTITY=" DEVELOPMENT_TEAM= SWIFT_TREAT_WARNINGS_AS_ERRORS=YES)
build_product() {
    local platformName="$1" sdkName="$2" config="$3" folder app resources binary
    echo "Building $scheme for $platformName ($config)"
    xcodebuild -quiet "${project[@]}" -configuration "$config" -sdk "$sdkName" \
        -destination "generic/platform=$platformName" "${flags[@]}" build
    folder="$config-$sdkName"
    if [[ "$sdkName" == macosx ]]; then folder="$config"; fi
    app="$work/derived/Build/Products/$folder/$scheme.app"
    resources="$app"
    binary="$app/$scheme"
    if [[ "$sdkName" == macosx ]]; then
        resources="$app/Contents/Resources"
        binary="$app/Contents/MacOS/$scheme"
        test -s "$resources/OfficeNoun.icns"
    else
        test -s "$app/Assets.car"
        test "$(plutil -extract DTPlatformName raw "$app/Info.plist")" = "$sdkName"
    fi
    test -x "$binary"
    test -s "$resources/PrivacyInfo.xcprivacy"
    for file in Resources/Station/*.json Resources/Station/*.png Resources/Station/cards/*.webp; do
        cmp "$file" "$resources/${file#Resources/}"
    done
    if [[ "$scheme" == OfficeNoun ]]; then
        # The museum's owl, lettering and sounds, and the widget that travels inside the app.
        for file in Resources/Phone/*.* Resources/Phone/Sounds/*; do
            cmp "$file" "$resources/${file#Resources/}"
        done
        local widget="$app/PlugIns/OfficeNounWidget.appex"
        test -x "$widget/OfficeNounWidget"
        cmp Resources/Station/Roster.json "$widget/Roster.json"
        test "$(plutil -extract CFBundleIdentifier raw "$widget/Info.plist")" = "$(plutil -extract CFBundleIdentifier raw "$app/Info.plist").widget"
        for key in CFBundleVersion CFBundleShortVersionString; do
            test "$(plutil -extract "$key" raw "$widget/Info.plist")" = "$(plutil -extract "$key" raw "$app/Info.plist")"
        done
    fi
    file "$binary"
    echo "Verified $sdkName app executable, privacy manifest and all bundled files."
}
build_product "$platform" "$sdk" Release
if [[ -n "$sim" ]]; then
    build_product "$platform Simulator" "$sim" Debug
fi
if [[ "${2:-}" == --test ]]; then
    # Use the installed simulator destinations reported by this scheme.
    xcodebuild "${project[@]}" -showdestinations > "$work/destinations"
    find_destination() {
        awk -v platform="$platform Simulator" -v family="$1" '
            index($0, "platform:" platform ",") && index($0, "name:" family) && !/error:/ {
                if (match($0, /id:[A-Fa-f0-9-]+/)) {
                    print substr($0, RSTART+3, RLENGTH-3)
                    exit
                }
            }' "$work/destinations"
    }
    id=$(find_destination "$family")
    if [[ -z "$id" ]]; then
        echo "Install a $platform Simulator runtime in Xcode to run the hosted tests." >&2
        cat "$work/destinations" >&2
        exit 1
    fi
    grep -F "id:$id" "$work/destinations"
    # Say what happened to each test whether or not they all passed.
    result=0
    xcodebuild -quiet "${project[@]}" -configuration Debug -destination "id=$id" \
        -resultBundlePath "$work/Station.xcresult" -parallel-testing-enabled NO "${flags[@]}" test || result=$?
    xcrun xcresulttool get test-results summary --path "$work/Station.xcresult" > "$work/summary.json"
    cat "$work/summary.json"
    if [[ "$result" -ne 0 ]]; then exit "$result"; fi
    expected=7
    if [[ "$sdk" == iphoneos ]]; then expected=12; fi
    test "$(plutil -extract devicesAndConfigurations.0.passedTests raw "$work/summary.json")" -ge "$expected"
    test "$(plutil -extract devicesAndConfigurations.0.failedTests raw "$work/summary.json")" = 0
    test "$(plutil -extract devicesAndConfigurations.0.skippedTests raw "$work/summary.json")" = 0
    echo "Hosted tests passed on $platform Simulator."
fi
