# 1. The board

Eight desks, drawn straight into the live video.

## How a picture gets on air here

Cloudflare sends the video out in six-second pieces that were made ahead of time. One part of the picture, 640 by 336, is stored as plain pixels, so a program can write over it on the way out without encoding anything. `live-lib/floor/paint.js` does that with prices. You're doing it with desks.

Read these first:

- `live-lib/floor/paint.js`: `letters()`, `sheet()`, `write()` and `numbers()`. Yours is a sibling of `numbers()`.
- `live-lib/desk.js`: `cast(seed)` gives one person the same Noun every time, and `hash(name)` makes the seed.
- `live-lib/noun-parts.js`: the traits and the palette.

## Make this

`live-lib/open/board.js`, exporting

    board(L, seats, now)

It gives back the same kind of sheet `numbers()` does: `{ y, u, v }`, 640 by 336, with u and v at half size.

- `L` is the letters file after `letters()` has read it. Use the "bold" set, which is up to 25 pixels tall. Anything smaller can't be read on a phone held upright.
- `seats` is a list of `{ seat, name, job, staff, done }`. It can be empty, and it can have more than eight people in it.
- `now` is seconds since 1970.

It's called twice for each six-second piece, so what you're drawing is one still picture every three seconds.

It never fetches anything and never waits for anything. The show went off the air this morning because the video was waiting for a number. Whoever calls this hands it the last list they had.

## What it looks like

Four desks across and two down, each 160 by 168.

- The Noun, whole, at three times its size (96 by 96), behind a desk with the lamp on.
- Under it the name, up to ten letters. Under that the job, up to ten letters.
- Finished: the plate goes gold.
- Staff: the plate is blue, with a small "ai" on it.
- Nobody there: the lamp's off and the plate says "free".
- More than eight people: the page turns every twelve seconds, and "1 of 3" sits in a corner.

Make it feel like an office in the evening with the lights coming on, not like a spreadsheet. The colors are `C` in `desk.js`. To turn a hex color into video numbers, use BT.709 at limited range. To check yourself: 13204d comes out as 44, 149, 120.

## The jobs

These go in `live-lib/open/jobs.js`. They all fit in ten letters.

inbox, taxes, laundry, dishes, homework, invoices, one email, a chapter, the report, the budget, the slides, the quote, a drawing, a song, a plan, code, writing, reading, studying, cleaning, packing, thank yous, phone call, admin

Anything else somebody says becomes "a thing".

## Names

The letters file has a to z, A to Z, 0 to 9 and a little punctuation. Ten wide letters don't fit on a desk, so cut a name when it runs out of room. A name with nothing in it we can draw becomes "desk 4", or whichever desk it is. `plain()` in `desk.js` does most of this. The word filter comes with job 2.

## Pictures to make

`scripts/open-board.mjs` writes these as PNGs, using `encodePng()` from `scripts/png.mjs`:

- nobody, one person, three people, eight people, and both pages of eleven people
- four staff and two people
- the longest names and jobs, a name in Japanese, and a name that's only an emoji
- all of those again at 195 pixels wide, which is how big the board is on a phone held upright

Look at the small ones. If you can't read the names, change the board.

`test/open-board.test.mjs`, run with `node --test test/open-board.test.mjs`, checks that the sheet is the right size, that nothing is drawn outside its own desk, that the same name gets the same Noun, that eleven people make two pages, and that one board takes under 20 ms to draw.

The letters file to test with: https://live.officenoun.pages.dev/live/r124/glyphs.bin

## It's done when

There's a pull request into open-office with those pictures in it and the test passing. Then stop.
