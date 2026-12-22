# the show's renderer

Draws the six-minute reel that `/live/office.m3u8` plays round and round.

    count.txt      how many holders there are, so how many windows are lit
    followers.txt  one handle a line, oldest first, for the credits. not checked in: anyone who
                   asks to be left out comes off this list and is gone at the next render.

Needs python3 (numpy, opencv, playwright with chromium), node and ffmpeg. From this folder:

    node staff.mjs                 # the staff who walk down the hallway
    python3 audio.py               # the building plays its song
    python3 plates.py              # the still parts of each scene
    mkdir -p v seg && python3 scenes.py nap lights hall thirteen credits late
    ffmpeg -f concat -safe 0 -i list.txt -i loop.aac -map 0:v -map 1:a -c copy \
      -bsf:v h264_mp4toannexb -f hls -hls_time 6 -hls_list_size 0 \
      -hls_flags independent_segments -hls_segment_filename seg/%03d.ts seg/all.m3u8
    python3 pack.py 2              # the next reel number; also writes ../live-lib/reel.js

Then copy `seg/*.ts` to `../public/live/r2/`, run `node --test test/channel.test.mjs`, and push.
Always use a new reel number, so nobody gets half an old reel out of a cache.

`clip.py` cuts the 45 seconds of the long nap for a post.
