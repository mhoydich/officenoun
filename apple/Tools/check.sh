#!/bin/bash
# The default checks use bundled files and a synthetic XMLTV fixture, entirely offline.
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d "${TMPDIR:-/tmp}/officenoun-check.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
swift=(swiftc -j 4 -parse-as-library -swift-version 6 -warnings-as-errors
       -module-cache-path "${OFFICE_MODULE_CACHE:-$work/modules}")
station="$PWD/Resources/Station"
# What the television and the Mac have got from the phone.
shared=(Phone/{Look,Strike,Cast,Horse,Nameplate,Band}.swift)
case "${1:-offline}" in
    offline)
        "${swift[@]}" Core/*.swift Tests/{Core,FairPlay,Gallery,Walls,Nap,Puck,NewHere,LookUp,Pocket,Rooms,Front,Door,Leaf,LeavesFront,LeavesBack}Checks.swift Tests/PuckPlayers.swift Tests/LookUpNights.swift Tests/DoorMoments.swift -o "$work/core"
        # The page for phones without the app has the same rules in JavaScript, so this writes down what ours say.
        if command -v node >/dev/null; then export OFFICE_MOMENTS="$work/moments"; fi
        if [[ -n "${OFFICE_GUIDE:-}" ]]; then
            "$work/core" "$station" "$OFFICE_GUIDE"
        else
            "$work/core" "$station"
        fi
        plutil -lint Configuration/*.plist Configuration/*.entitlements Release/*.plist Resources/PrivacyInfo.xcprivacy \
            OfficeNoun.xcodeproj/project.pbxproj
        xmllint --noout --nonet OfficeNoun.xcodeproj/xcshareddata/xcschemes/*.xcscheme
        bash Tests/allowed.sh
        if command -v node >/dev/null; then
            node --test Tests/connect.test.mjs Tests/listing.test.mjs Tests/outside.test.mjs Tests/door.test.mjs
        else
            echo "Skipped the App Store Connect and side door checks: they need Node."
        fi
        ;;
    live)
        "${swift[@]}" Core/*.swift App/Playback.swift Tests/LiveChecks.swift -o "$work/live"
        "$work/live"
        ;;
    track)
        "${swift[@]}" Core/Track.swift Tests/TrackDump.swift -o "$work/track"
        "$work/track" | node Tests/track.mjs
        ;;
    parity)
        "${swift[@]}" Core/*.swift Tests/RosterDump.swift -o "$work/dump"
        "$work/dump" "$station" | node Tests/parity.mjs "${2:-..}"
        ;;
    render)
        sources=("${shared[@]}")
        for file in App/*.swift; do
            if [[ "$file" != App/OfficeNounApp.swift ]]; then sources+=("$file"); fi
        done
        "${swift[@]}" -D STATION_RENDER Core/*.swift "${sources[@]}" Tests/Render.swift -o "$work/render"
        if [[ -n "${OFFICE_GUIDE:-}" ]]; then
            "$work/render" "$station" "${2:-Local/Previews}" "$OFFICE_GUIDE"
        else
            "$work/render" "$station" "${2:-Local/Previews}"
        fi
        ;;
    screenshots)
        sources=("${shared[@]}")
        for file in App/*.swift; do
            if [[ "$file" != App/OfficeNounApp.swift ]]; then sources+=("$file"); fi
        done
        "${swift[@]}" -D STATION_RENDER Core/*.swift "${sources[@]}" Tests/Render.swift -o "$work/render"
        "$work/render" "$station" "${2:-Local/AppStore-Screenshots}" --screenshots
        ;;
    *) echo "Usage: Tools/check.sh [offline|live|track|parity [repository]|render [output]|screenshots [output]]" >&2; exit 2 ;;
esac
