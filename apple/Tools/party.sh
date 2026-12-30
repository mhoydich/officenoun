#!/bin/bash
# A television and two phones, all on this Mac, playing together. The phones do everything, and the television only opens its door.
#   Tools/party.sh [folder to keep the pictures in]
# OFFICE_MINUTES=<number> stops it that long after it started and says how far they got.
# It needs full Xcode with an iOS and a tvOS simulator, and it takes about a quarter of an hour.
set -euo pipefail
cd "$(dirname "$0")/.."
source Tools/xcode.sh
xcodebuild -version
keep=${1:-}
work=$(mktemp -d "${TMPDIR:-/tmp}/office-party.XXXXXXXX")
table="$work/table"
mkdir "$table"
trap 'rm -rf "$work"' EXIT

# The newest television there is, and two phones that aren't the same size.
who() {
    xcrun simctl list devices available --json | python3 -c '
import json, re, sys
found = {"tvOS": [], "iOS": []}
for runtime, devices in json.load(sys.stdin)["devices"].items():
    match = re.search(r"\.(tvOS|iOS)-(\d+)-(\d+)", runtime)
    if not match: continue
    for device in devices:
        if match[1] == "iOS" and not device["name"].startswith("iPhone"): continue
        found[match[1]].append(((int(match[2]), int(match[3])), device["name"], device["udid"]))
newest = {kind: [d for d in all if d[0] == max(all)[0]] for kind, all in found.items() if all}
phones = newest.get("iOS", [])
small = [d for d in phones if not re.search("Pro|Max|Plus|Air", d[1])] or phones
large = [d for d in phones if "Max" in d[1] and d not in small[:1]] or [d for d in phones if d not in small[:1]]
if newest.get("tvOS") and small and large:
    for device in (newest["tvOS"][0], small[0], large[0]): print(device[2], device[1])'
}
# A machine that's just been switched on can take a minute or two to find its simulators.
for _ in {1..20}; do
    who > "$work/who" 2>/dev/null || true
    if [[ $(wc -l < "$work/who") -eq 3 ]]; then break; fi
    sleep 8
done
cat "$work/who"
{ read -r television _; read -r one _; read -r two _; } < "$work/who"
# What's gone on so far, and when. If somebody pulls the plug there's still something to read.
say() { printf '%3d:%02d  %s\n' $((SECONDS / 60)) $((SECONDS % 60)) "$*"; }
if [[ -n "$keep" ]]; then mkdir -p "$keep"; exec > >(tee "$keep/so-far.txt") 2>&1; fi

flags=(CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO "CODE_SIGN_IDENTITY=" DEVELOPMENT_TEAM= SWIFT_TREAT_WARNINGS_AS_ERRORS=YES)
build() { xcodebuild -quiet -project OfficeNoun.xcodeproj -scheme "$1" -configuration Debug -destination "id=$2" -derivedDataPath "$work/$1" "${flags[@]}" build-for-testing; }
build OfficeNounTVParty "$television"
say "Built the television."
build OfficeNounParty "$one"
say "Built the phones."
# One after another, because three at once are slower than that on a small machine. Now and then one never wakes up, and it's quicker to start it again than to wait for it.
wake() { perl -e 'alarm shift; exec @ARGV' "$1" xcrun simctl bootstatus "$2" -b >/dev/null 2>&1; }
for id in "$television" "$one" "$two"; do
    if ! wake 480 "$id"; then
        say "One hadn't woken up, so it's been switched off and on again."
        xcrun simctl shutdown "$id" 2>/dev/null || true
        wake 480 "$id" || say "And it still hasn't."
    fi
done
say "Everybody's awake."

# Each of them has a copy of its own to work from, so nobody has to wait for anybody else's paperwork.
come() {
    local plan
    plan=$(find "$work/$1/Build/Products" -maxdepth 1 -name '*.xctestrun' | head -n 1)
    export TEST_RUNNER_OFFICE_TABLE="$table" TEST_RUNNER_OFFICE_SEAT="$3"
    # A script's background jobs don't hear it when they're asked to stop, so this gives them their ears back.
    exec perl -e '$SIG{INT} = "DEFAULT"; exec @ARGV' xcodebuild -quiet test-without-building -xctestrun "$plan" -destination "id=$2" \
        -derivedDataPath "$work/$3" -resultBundlePath "$work/$3.xcresult" -parallel-testing-enabled NO \
        -test-timeouts-enabled YES -default-test-execution-time-allowance 3000 -maximum-test-execution-time-allowance 3000 > "$work/$3.log" 2>&1
}
come OfficeNounTVParty "$television" tv & a=$!
come OfficeNounParty "$one" one & b=$!
come OfficeNounParty "$two" two & c=$!

# Every note they leave each other says how far they've got, and the pictures are kept as they're taken. The number on the door is nobody's business.
look() {
    local told name
    for told in "$table"/*; do
        name=$(basename "$told")
        if [[ "$name" == *.jpg ]]; then
            if [[ -n "$keep" && ! -e "$keep/$name" ]]; then cp "$told" "$keep/"; fi
        elif [[ "$name" != '*' ]] && ! grep -qxF "$name" "$work/told"; then
            echo "$name" >> "$work/told"
            case "$name" in door*) say "$name" ;; *) say "$name  $(head -c 120 "$told")" ;; esac
        fi
    done
}
touch "$work/told"
limit=$((${OFFICE_MINUTES:-600} * 60))
result=0
while kill -0 "$a" 2>/dev/null || kill -0 "$b" 2>/dev/null || kill -0 "$c" 2>/dev/null; do
    look
    if [[ "$SECONDS" -ge "$limit" ]]; then
        say "That's all the time there is."
        result=1
        # Asked to stop, Xcode still writes down what it knows.
        kill -INT "$a" "$b" "$c" 2>/dev/null || true
        for _ in {1..18}; do
            if ! kill -0 "$a" 2>/dev/null && ! kill -0 "$b" 2>/dev/null && ! kill -0 "$c" 2>/dev/null; then break; fi
            sleep 5
        done
        kill -KILL "$a" "$b" "$c" 2>/dev/null || true
        break
    fi
    sleep 5
done
look
for guest in $a $b $c; do wait "$guest" || result=1; done
say "Everybody's gone home."

for guest in tv one two; do
    echo "== $guest"
    xcrun xcresulttool get test-results summary --path "$work/$guest.xcresult" > "$work/$guest.json" || { tail -n 40 "$work/$guest.log"; result=1; continue; }
    python3 - "$work/$guest.json" <<'PY' || result=1
import json, sys
told = json.load(open(sys.argv[1]))
print("passed", told.get("passedTests"), "failed", told.get("failedTests"), "skipped", told.get("skippedTests"))
for failure in told.get("testFailures", []): print("  ", failure.get("failureText"))
sys.exit(0 if told.get("passedTests") == 1 else 1)
PY
done
# What each of them said goes with the pictures, because GitHub sometimes loses a log.
if [[ -n "$keep" ]]; then
    for guest in tv one two; do cp "$work/$guest.json" "$keep"/ 2>/dev/null || true; tail -n 400 "$work/$guest.log" > "$keep/$guest.txt" 2>/dev/null || true; done
fi
if [[ "$result" -ne 0 ]]; then exit 1; fi
echo "A television and two phones played all four games together."
