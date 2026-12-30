#!/bin/bash
# Build unsigned products in a disposable directory. Uses only installed SDKs.
#   --test       build for the device and the simulator, then run the tests
#   --only-test  just run the tests, for a machine that leaves the builds to another one
# OFFICE_DEVICE=iPad runs the iPhone app's tests on an iPad, where Apple's reviewers like to try it.
# OFFICE_HANDS=1 with tvos goes round the television's games with a remote instead.
# OFFICE_PICTURES=<folder> keeps the pictures that test took.
# OFFICE_ONLY=<test or tests> runs just those, by the names Xcode knows them by, such as OfficeNounHands/PhoneHands/testSomebodyGetsTheOwl.
# OFFICE_MINUTES=<number> stops the tests that long after this started and says how far they got. GitHub throws away the log of a job that runs out of time.
set -euo pipefail
cd "$(dirname "$0")/.."
case "${1:-}" in
    ios)   scheme=OfficeNoun;   platform=iOS;  sdk=iphoneos;  sim=iphonesimulator; family="${OFFICE_DEVICE:-iPhone}" ;;
    tvos)  scheme=OfficeNounTV; platform=tvOS; sdk=appletvos; sim=appletvsimulator; family='Apple TV' ;;
    macos) scheme=OfficeNounMac; platform=macOS; sdk=macosx; sim='' ;;
    *) echo "Usage: Tools/build-apple.sh ios|tvos|macos [--test|--only-test]" >&2; exit 2 ;;
esac
if [[ $# -gt 2 || ( $# -eq 2 && ( ( "$2" != --test && "$2" != --only-test ) || -z "$sim" ) ) ]]; then
    echo "Use --test or --only-test, and only with ios or tvos." >&2
    exit 2
fi
source Tools/xcode.sh
if ! xcodebuild -version; then
    echo "Select full Xcode with this platform installed. For a local Mac build, use Tools/build-mac.sh." >&2
    exit 1
fi
work=$(mktemp -d "${TMPDIR:-/tmp}/office-build.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
tests="$scheme"
expected=9
if [[ "$sdk" == iphoneos ]]; then expected=88; fi
if [[ "$sdk" == appletvos && -n "${OFFICE_HANDS:-}" ]]; then tests=OfficeNounTVHands; expected=5; fi
only=()
for name in ${OFFICE_ONLY:-}; do only+=("-only-testing:$name"); expected=${#only[@]}; done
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
        # The museum's owl, lettering and sounds, the old pictures, and the widget that travels inside the app.
        for file in Resources/Phone/*.* Resources/Phone/Sounds/* Resources/Walls/*; do
            cmp "$file" "$resources/${file#Resources/}"
        done
        # The coin in the store's gift shop has the owl on it. Ours is only for our own phones.
        local address
        address=$(sed -n 's/.*private static let ours = "\([A-Za-z0-9]*\)".*/\1/p' Phone/Shop.swift)
        if [[ "$config" == Release ]] && grep -aqF "${address:?The gift shop has no address to look for.}" "$binary"; then
            echo "Our coin has got into the version for the store." >&2
            exit 1
        fi
        local widget="$app/PlugIns/OfficeNounWidget.appex"
        test -x "$widget/OfficeNounWidget"
        cmp Resources/Station/Roster.json "$widget/Roster.json"
        test "$(plutil -extract CFBundleIdentifier raw "$widget/Info.plist")" = "$(plutil -extract CFBundleIdentifier raw "$app/Info.plist").widget"
        for key in CFBundleVersion CFBundleShortVersionString; do
            test "$(plutil -extract "$key" raw "$widget/Info.plist")" = "$(plutil -extract "$key" raw "$app/Info.plist")"
        done
    else
        # The side door's page, and the lettering it gives out with it.
        for file in Resources/Door/* Resources/Phone/Jost-*.ttf; do
            cmp "$file" "$resources/${file#Resources/}"
        done
    fi
    file "$binary"
    echo "Verified $sdkName app executable, privacy manifest and all bundled files."
}
if [[ "${2:-}" != --only-test ]]; then
    build_product "$platform" "$sdk" Release
    if [[ -n "$sim" ]]; then
        build_product "$platform Simulator" "$sim" Debug
    fi
fi
if [[ -n "${2:-}" ]]; then
    project=(-project OfficeNoun.xcodeproj -scheme "$tests")
    find_destination() {
        awk -v platform="$platform Simulator" -v family="$1" '
            index($0, "platform:" platform ",") && index($0, "name:" family) && !/error:/ {
                if (match($0, /id:[A-Fa-f0-9-]+/)) {
                    print substr($0, RSTART+3, RLENGTH-3)
                    exit
                }
            }' "$work/destinations"
    }
    # A machine that's just been switched on can take a minute or two to find its simulators.
    id=''
    for _ in {1..20}; do
        xcrun simctl list devices available > "$work/simulators" 2>&1 || true
        xcodebuild "${project[@]}" -showdestinations > "$work/destinations" 2>&1 || true
        id=$(find_destination "$family")
        if [[ -n "$id" ]]; then break; fi
        sleep 8
    done
    if [[ -z "$id" ]]; then
        echo "Install a $platform Simulator runtime in Xcode to run the hosted tests." >&2
        cat "$work/destinations" "$work/simulators" >&2
        xcrun simctl list runtimes >&2 || true
        exit 1
    fi
    grep -F "id:$id" "$work/destinations"
    # Building the tests and waking the simulator don't need each other.
    wake() { perl -e 'alarm shift; exec @ARGV' "$1" xcrun simctl bootstatus "$id" -b >/dev/null 2>&1; }
    wake 900 &
    waking=$!
    xcodebuild -quiet "${project[@]}" -configuration Debug -destination "id=$id" "${flags[@]}" build-for-testing
    echo "Built the tests in ${SECONDS}s."
    # Now and then one never wakes up. It's quicker to start it again than to wait for it.
    if ! wait "$waking"; then
        echo "The simulator hadn't woken up after ${SECONDS}s, so it's been switched off and on again."
        xcrun simctl shutdown "$id" 2>/dev/null || true
        wake 600 || echo "And it still hasn't, after ${SECONDS}s."
    fi
    echo "Woke the simulator in ${SECONDS}s."
    # How each kind of picture opens on this Mac, and on the phone it's pretending to be.
    swiftc -O Tools/probe/main.swift -o "$work/probe-mac" && echo "note: ON THE MAC" && perl -e 'alarm 240; exec @ARGV' "$work/probe-mac" Tools/probe/files/* || true
    xcrun -sdk iphonesimulator swiftc -O -target arm64-apple-ios17.0-simulator Tools/probe/main.swift -o "$work/probe-phone" && echo "note: ON THE PHONE" && perl -e 'alarm 400; exec @ARGV' xcrun simctl spawn "$id" "$work/probe-phone" "$PWD"/Tools/probe/files/* || true
    (for _ in 1 2 3 4 5 6; do sleep 45; pid=$(pgrep -x OfficeNoun | head -1); if [[ -n "$pid" ]]; then echo "note: SAMPLE of $pid"; sudo sample "$pid" 2 -mayDie -file "$work/said.txt" >/dev/null 2>&1; head -260 "$work/said.txt" | cut -c1-200; fi; done) &
    # Say what happened to each test whether or not they all passed. One that gets stuck fails by name after four minutes, or ten if it's got a whole game to play or an Intel Mac to do it on, where a finger takes five times as long.
    result=0
    longest=240
    if [[ "$tests" == OfficeNounTVHands || "$(uname -m)" == x86_64 ]]; then longest=600; fi
    if [[ -n "${OFFICE_MINUTES:-}" ]]; then
        # Asked to stop, Xcode still writes down what it knows.
        (sleep $((OFFICE_MINUTES * 60 > SECONDS ? OFFICE_MINUTES * 60 - SECONDS : 1)); pkill -INT -P $$ xcodebuild) >/dev/null 2>&1 &
    fi
    # One line for each test as it starts and as it ends, so if somebody pulls the plug there's still something to read.
    set +e
    xcodebuild "${project[@]}" -configuration Debug -destination "id=$id" \
        -resultBundlePath "$work/Station.xcresult" -parallel-testing-enabled NO \
        -test-timeouts-enabled YES -default-test-execution-time-allowance "$longest" -maximum-test-execution-time-allowance "$longest" \
        ${only[@]+"${only[@]}"} "${flags[@]}" test-without-building 2>&1 | grep --line-buffered -E "^Test [Cc]ase .*(started|passed|failed|skipped)|^note: |error:|Testing failed|TEST (EXECUTE )?(SUCCEEDED|FAILED|INTERRUPTED)|Restarting after"
    result=${PIPESTATUS[0]}
    set -e
    xcrun xcresulttool get test-results tests --path "$work/Station.xcresult" | python3 -c '
import json, sys
def walk(node):
    if node.get("nodeType") == "Test Case": print(node.get("result"), node.get("duration", ""), node.get("name"))
    for child in node.get("children", []): walk(child)
for node in json.load(sys.stdin).get("testNodes", []): walk(node)' || true
    if [[ -n "${OFFICE_PICTURES:-}" ]]; then
        # Only the ones a test took on purpose. Xcode takes its own when something goes wrong, and there could be anything in those.
        xcrun xcresulttool export attachments --path "$work/Station.xcresult" --output-path "$work/pictures" >/dev/null || true
        python3 -c '
import json, os, shutil, sys
source, out = sys.argv[1:]
os.makedirs(out, exist_ok=True)
for test in json.load(open(os.path.join(source, "manifest.json"))):
    for taken in test["attachments"]:
        name = taken.get("suggestedHumanReadableName", "")
        if name.startswith("tv-"): shutil.copy(os.path.join(source, taken["exportedFileName"]), os.path.join(out, name.split("_")[0] + os.path.splitext(name)[1]))
' "$work/pictures" "$OFFICE_PICTURES" || true
    fi
    xcrun xcresulttool get test-results summary --path "$work/Station.xcresult" > "$work/summary.json"
    cat "$work/summary.json"
    if [[ "$result" -ne 0 ]]; then exit "$result"; fi
    test "$(plutil -extract devicesAndConfigurations.0.passedTests raw "$work/summary.json")" -ge "$expected"
    test "$(plutil -extract devicesAndConfigurations.0.failedTests raw "$work/summary.json")" = 0
    test "$(plutil -extract devicesAndConfigurations.0.skippedTests raw "$work/summary.json")" = 0
    echo "Hosted tests passed on $platform Simulator."
fi
