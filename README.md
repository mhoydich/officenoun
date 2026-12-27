# The walls, as a film

An owl works nights at Office Noun. He walks past everything we've collected, puts a lamp on for each piece and says who
made it. 128 pieces, eight reels of six minutes, 48 minutes round, forever.

This branch is one small station and nothing else. It isn't the website (`main`) and it isn't the office channel (`live`).

- watch: https://walls-tv.officenoun.pages.dev
- for any player: https://walls-tv.officenoun.pages.dev/walls.m3u8
- what's on this second, who made it, and links: https://walls-tv.officenoun.pages.dev/now

`lib/show.js` is the running order. Names, X names and links are the ones checked on December 27, 2026
(`data/art-notes.json` on main). The lines are `data/art-lines.json` on the `art-lines` branch.

`worker/` hands the film to YouTube, a minute at a time. `node worker/go.mjs` sets it up. It needs Mike's stream key,
typed in once, by him.

House rules: the pictures belong to the artists, so they're shown whole, with the name on, and never next to a coin.
There are no prices in the film. If an artist would rather not be on, their piece comes out the same day. Two pieces were
left out for YouTube: Froggo #279 (his sweater swears) and one John Karel (there's a political slogan on the cups).

The code, the owl and the music are CC0. The pictures aren't ours to give away.

    node --test test/walls.test.mjs      # FILMS=public/film
