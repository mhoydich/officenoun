# The walls, as a film

An owl works nights at Office Noun. He walks past everything we've collected, puts a lamp on for each piece and says who
made it. A part is six minutes and sixteen pictures. There are nine of them, so it takes him 54 minutes to get round, and
then he starts again.

This branch is one small station and nothing else. It isn't the website (`main`) and it isn't the office channel (`live`).

- watch: https://walls-tv.officenoun.pages.dev
- for any player: https://walls-tv.officenoun.pages.dev/walls.m3u8
- what's on this second, who made it, and links: https://walls-tv.officenoun.pages.dev/now
- what's on over the next day, and who's in it: https://walls-tv.officenoun.pages.dev/guide.json
- the owl tidies up, 37 seconds, made on December 27, 2026: https://walls-tv.officenoun.pages.dev/tidy.mp4 (`renderer/tidy/`)
- the same film with a cloth over every picture, for places where the people who made them haven't said yes yet: https://walls-tv.officenoun.pages.dev/cloth.mp4 (`CLOTH=1`)

When somebody says yes, from their own account, they go in `renderer/tidy/yes.json` with a link to the post. Then the cloth comes off
theirs in that film, and `reveal.py <name>` makes them a short one of their own. It won't make one for anybody who isn't in there.

`lib/show.js` is the running order. Names, X names and links are the ones checked on December 27, 2026
(`data/art-notes.json` on main). The lines are `data/art-lines.json` on the `art-lines` branch.

`worker/` could hand the film to YouTube, a minute at a time. It isn't switched on. The walls stay on our own pages until
the people who made the pictures have said yes to more than that.

House rules: the pictures belong to the artists, so they're shown whole, with the name on, and never next to a coin.
There are no prices in the film. If an artist would rather not be on, their piece comes out the same day. Two pieces were
left out for YouTube: Froggo #279 (his sweater swears) and one John Karel (there's a political slogan on the cups).

The code, the owl and the music are CC0. The pictures aren't ours to give away.

    node --test test/walls.test.mjs

## Making it longer

New pictures wait in `lib/extra.js`, each with twenty seconds of its own. When there are sixteen of them:

1. add a row to `renderer/order.py` and two lines to `OPENERS` in `renderer/film.py`, draw the part, make its music and pack it
   (`film.py`, `sound.py`, `pack.py`). The other parts stay as they are: nothing they say depends on how many there are.
2. put the files in `public/film/<name>/`, move the sixteen from `lib/extra.js` to a new row in `lib/show.js`, and list them in `own`.
3. `node tools/longer.mjs reels.json 40` picks the moment: the first time, at least forty minutes from now, that the film has just
   finished its last part. The longer one starts there and carries on counting, so a player never notices.
4. run the tests, which play the join, and push well before that moment.
5. afterwards, take `soon` off those sixteen in `data/pieces.json` on main and build the pages again.
