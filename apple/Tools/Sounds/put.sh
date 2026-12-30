#!/bin/bash
# Makes the sounds again, from their scripts, and puts them where the apps look for them.
#   Tools/Sounds/put.sh              all of them. It takes a few minutes
#   Tools/Sounds/put.sh house        only what's made in that folder: house, museum, television or band
# To change your mind about one of them, change its word in choices.json and run this.
# It needs Python 3 with numpy and scipy. Nothing's played, and nothing's downloaded.
set -euo pipefail
cd "$(dirname "$0")/../.."
phone=Resources/Phone/Sounds
station=Resources/Station/Sounds
python=${PYTHON:-/usr/bin/python3}
work=$(mktemp -d "${TMPDIR:-/tmp}/officenoun-sounds.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
cp -R Tools/Sounds/ "$work/"
folders=("$@")
if [[ $# == 0 ]]; then
    folders=(house museum)
    # The television and the Mac have a folder between them. Without it there's nowhere to put theirs.
    if [[ -d $station ]]; then folders+=(television band); fi
fi
m4a() { nice -n 10 "$python" "$work/m4a.py" "$@"; }

for folder in "${folders[@]}"; do
    # Each of them goes round checking when it's done. If there's anything wrong with even one file, it stops here and nothing's put anywhere.
    (cd "$work/$folder" && nice -n 10 "$python" make.py)
done
for folder in "${folders[@]}"; do
    here="$work/$folder"
    case $folder in
        house)
            m4a "$phone" "$here"/{on,off,step,paper,knock,clink}-?.wav "$here"/{door,behind,hoot,ow,saw,ha,yawn,fold,page,away,stamp,ting,stood}.wav
            # What goes round and round stays a wav. An m4a has a gap where it joins.
            cp "$here/air.wav" "$phone/"
            if [[ -d $station ]]; then m4a "$station" "$here"/{on,off,paper,clink,hoo}-?.wav "$here"/{hoot,huh}.wav; fi
            ;;
        museum)
            # Neither go at "thing" was good enough, the old one or the new one. So it's left out, and the two after it move up. Take this line away, and all three go in.
            "$python" "$here/make.py" without thing
            rm -f "$phone"/{frog,cat,skeleton,dozen,animal,place,thing,present}{,-?}.m4a
            m4a "$phone" "$here"/*.wav
            cp "$here/score.json" "$phone/Score.json"
            ;;
        television)
            # There are eight of these on one kind of ground and twelve on the other.
            rm -f "$station"/{run,fast}-*.m4a
            m4a "$station" "$here"/*.wav
            rm "$station/stand.m4a"
            cp "$here/stand.wav" "$station/"
            ;;
        band)
            m4a "$station" "$here"/*.wav
            cp "$here/feel.json" "$station/Feel.json"
            ;;
    esac
done
du -sh "$phone"
