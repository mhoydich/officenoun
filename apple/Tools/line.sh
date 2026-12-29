#!/bin/bash
# Only for finding out what a line from here to here does in a simulator.
set -uo pipefail
cd "$(dirname "$0")/.."
source Tools/xcode.sh
arch=$(uname -m)
work=$(mktemp -d "${TMPDIR:-/tmp}/office-line.XXXXXXXX")
if [[ "${OFFICE_DEVICE:-}" == 'Apple TV' ]]; then sdk=appletvsimulator; os=tvos; name='Apple TV'; else sdk=iphonesimulator; os=ios; name=iPhone; fi
make() { # <sdk> <target> <out>
    xcrun --sdk "$1" swiftc -O -swift-version 6 -DDEBUG -target "$2" -parse-as-library -o "$work/$3-raw" Line/raw.swift &
    xcrun --sdk "$1" swiftc -O -swift-version 6 -DDEBUG -target "$2" -parse-as-library -o "$work/$3-room" Core/*.swift App/PartyRoom.swift Line/room.swift &
}
id=''
for _ in {1..20}; do
    id=$(xcrun simctl list devices available | grep -E "^ +$name" | head -1 | grep -oE '[0-9A-F]{8}-[0-9A-F-]{27}')
    if [[ -n "$id" ]]; then break; fi
    sleep 8
done
xcrun simctl list devices available | grep "$id"
xcrun simctl boot "$id" &
make macosx "$arch-apple-macos14.0" mac
make "$sdk" "$arch-apple-${os}17.0-simulator" sim
wait
xcrun simctl bootstatus "$id" -b > /dev/null
echo "Ready after ${SECONDS}s."
for what in raw room; do
    echo "######## $what, on the Mac"
    "$work/mac-$what"
    echo "######## $what, in the simulator"
    xcrun simctl spawn "$id" "$work/sim-$what"
done
