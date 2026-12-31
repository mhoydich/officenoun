# The office is open

Weekdays from nine to eleven in El Segundo, on our own channel. Twenty-five minutes of work, five of a horse race, four times over.
Nothing here runs while the show's on. It makes the files the show is put together from, and `live-lib/open/live.js` puts them together.

| File | What it makes |
|---|---|
| `art.py` | the room and everybody in it. 320 squares by 180, four pixels each |
| `script.py` | what happens, and when. the film and the sound both read it, so the kettle clicks when it clicks |
| `film.py` | `python3 film.py stills 60,330 look.png` to look, `python3 film.py run room.264` for all 45,000 pictures |
| `sound.py` | thirty minutes: a quiet room for the work, and hooves for the race. it's all made from numbers, nobody's recording |
| `cutsound.mjs` | the sound in 300 pieces, `s-000.aac` to `s-299.aac` |
| `pack.mjs` | the film in 250 pieces, `r-000.bin` to `r-249.bin`, with a hole at the top right for the desks |
| `play.mjs` | the show itself on a pretend server, so you can watch any minute of it |
| `copysite.py` | brings the site's word filter over, because names go through the same one |

The top right corner, 640 by 336, gets drawn while it's on air: who's at which desk, and what the horses are called. For that to
work nothing else in the picture may be predicted from it, so the film's encoded with `x264.patch` on top of x264. Point `X264` at
your build, `FONTS` at a folder with Jost in it and `TRAITS` at `public/bots/build/traits.json` from the main branch.

The race is the track's own film, in `public/live/race/`. Everything's CC0.
