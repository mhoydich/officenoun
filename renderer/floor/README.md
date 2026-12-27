# everything we've made, live

Six minutes, round and round, with the real price, the clock and the last trades written on it as it goes out.

    python3 now.py && python3 page.py     # tonight's numbers, and every still in the show
    python3 glyphs.py && python3 panel.py # the letters and the two blank panels the server writes on
    python3 sound.py && python3 film2.py  # the music, and the film with a hole where the panel goes
    node splice.mjs && ./cut.sh           # plain pixels into the hole, twice over, and into sixty pieces
    python3 spots.py && node base.mjs     # where the panel's bytes are in each piece, and tonight's numbers on all of them

The panel is always the same number of bytes, so nothing is encoded when somebody watches: `live-lib/floor/paint.js`
writes the letters, `live-lib/floor/state.js` asks the chain, and `live-lib/floor.js` puts the one on the other.
Nothing that has to stay apart from the coin goes in here: no other people's art, no prayer room.

The street with five doors (reel 125) is two minutes by the launch desk, then the last four minutes of the list:

    python3 lantern.py && node splice2.mjs && python3 loopaac.py sound2.wav && ./cut.sh
    REEL=125 FROM=20 python3 spots.py && REEL=125 node base.mjs
