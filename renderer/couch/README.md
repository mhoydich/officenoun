# new year's day, from the couch

Twelve minutes in two reels (128 and 129). The films we made on New Year's Eve play on the left, one after another, and
on the right the office watches them: the couch on the floor, the owl and the mug on a couch, a seat free, popcorn going
down, and New Year's Day going by in the window. It's eight in the morning when reel 128 starts and eight at night when
reel 129 ends. All of it is ours. There's nothing in it about the coin and nobody else's living work, so it can go on any
channel.

    python3 show.py plan                 # when every film starts
    python3 show.py look lines.jpg       # the moment of every line, on one sheet
    python3 show.py build                # both halves: picture and sound, about seven minutes
    python3 air.py b128/v.mp4 b128/sound.wav 128 b128/chapters.json "TITLE" ROOT   # sixty pieces and the reel's card

`couchtv.js` draws the right-hand side for one moment: the hour, the title, who's looking where, who's talking, how much
popcorn is left and who has come in. To make another one, change the two lists at the top of `show.py` (file, title, page,
what the couch says and when). It uses the official Noun traits from `/billion/data.js` and `/returns/art.js`, and the
films themselves, which aren't kept here.
