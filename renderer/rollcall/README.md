# roll call

Six minutes: every office day's Noun from August 24 to December 31, 2026, one at a time, each walking to its own
square on the org chart. Fifteen seconds of title, 130 Nouns at two and a half seconds each, twenty seconds of everybody.
Nothing about the coin is in it and nobody else's art, so it can go on any channel. Reel 126.

    node data.mjs SRC nouns.json           # SRC holds public/office-noun.js, office-traits.js and the ten canon svgs
    python3 sound.py sound.wav             # the music box and the desk bell, made from sine waves
    python3 film.py nouns.json at 9 100 350 look.png   # a few frames to look at
    python3 film.py nouns.json film v.mp4  # the whole film, about four minutes
    python3 air.py v.mp4 sound.wav 126     # sixty pieces into public/live/r126, and its card in live-lib/reels

Needs python3 with numpy and Pillow, node, and an ffmpeg with libx264 (set `FFMPEG` if it isn't on the path). The
lettering is American Typewriter and Menlo as they come with a Mac. Titles are the org chart's as they stand on day 130.
