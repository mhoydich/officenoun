#!/bin/sh
# One stretch of one race film, encoded so the card's box can be written over while it's on air.
#   sh scripts/open-race-encode.sh race-3.mp4 114 186 3.264      from second 114, for 186 seconds
# It needs an x264 with scripts/open-race-x264.patch in it, because an ordinary one will happily copy a bit of sky or track out
# of the box, and then the card smudges across the picture. To make one, about twenty seconds:
#   git clone --depth 1 https://github.com/mirror/x264 && cd x264 && git apply ../scripts/open-race-x264.patch && ./configure --disable-opencl && make
# Then point X264 at it.
set -e
ffmpeg -v error -ss "$2" -i "$1" -frames:v $(($3 * 30)) -pix_fmt yuv420p -strict -1 -f yuv4mpegpipe - | "${X264:-x264}" --quiet --no-progress --demuxer y4m \
  --profile high --level 4.0 --preset faster --crf 21 --vbv-maxrate 4000 --vbv-bufsize 8000 --colorprim bt709 --transfer bt709 --colormatrix bt709 --range tv \
  --no-cabac --slice-max-mbs 40 --bframes 0 --ref 1 --weightp 0 --keyint 90 --min-keyint 90 --no-scenecut --aud --no-deblock -o "$4" -
