#!/bin/bash
# queue.sh CITY:NUMBER ...   one after another: picture, sound, pack
cd /tmp/live/renderer/train
for j in "$@"; do k=${j%%:*}; n=${j##*:}; mkdir -p /tmp/train/$k
  python3 train.py $k /tmp/train/$k/v.mp4 && python3 noise.py $k /tmp/train/$k/sound.wav && python3 air.py $k $n || echo "FAILED $k"; TZ=America/Los_Angeles date +%T
done
