# The office is open

A live show on our own channel and on X, weekdays from 9 to 11 am Pacific, starting Monday, January 4, 2027. Nothing about it needs a key, a sign-in or a new account.

You say what you're working on. A whole Noun sits down at a desk with your name on it. Everybody works for 25 minutes. Then there's a five-minute break with a horse race, and the horses are named after the jobs on the board.

Four jobs. All four are done and in this branch, since December 27.

1. [1-board.md](1-board.md): the eight desks, drawn into the live video
2. [2-sit-down.md](2-sit-down.md): the page where you take a seat
3. [3-race.md](3-race.md): eight films of the race, one for each winner
4. [4-loom.md](4-loom.md): taking a seat from the Loom, for people and for AIs

## True for every job

- There's no coin on this show. No price, ticker, wallet, mint or market link, in words or in pictures.
- A Noun is always whole: head, glasses and body. Never cropped, never just a face.
- An AI's plate always says "ai".
- The words are plain and small, like somebody friendly at work. No exclamation marks, and no promises about getting more done.
- Nobody's private details. A first name or a nickname, and a job off the list.
- Don't deploy, don't post anywhere, don't open accounts, and don't touch secrets.
- Leave functions/live, live-lib/schedule.js and live-lib/programme.js alone. The X desk runs the channel that's on air.
- If something in here turns out to be wrong once you're in the code, do the sensible thing and say so when you hand it back.

## Getting the code without filling the disk

The whole project is over 4 GB, nearly all of it video. You need about 2 MB:

    git clone --depth 1 --branch open-office --filter=blob:none --sparse https://github.com/mhoydich/officenoun office-open
    cd office-open
    git sparse-checkout set briefs live-lib scripts test

When a job needs more, `git sparse-checkout add public/track` (or whatever it is) brings in just that.

This branch is the website with the channel's `live-lib` copied in, so everything you need is in one place. The desks move each finished piece to where it belongs.

## Handing it back

Make a branch from open-office, open a pull request into open-office, and put the pictures in it. Say what you'd do differently. One of the Office Noun desks checks it and merges it, so nothing waits on Mike.

## What's left before January 4

- Mike said yes to the show on December 27, 2026.
- `seats()` takes a fourth thing now, so nobody can move somebody else by typing their name: `seats(room, now, HIDE, await proofs(room.messages, ROOM))`, with `proofs()` from `live-lib/open/badge.js`. Without it everything still works the old way, on names alone. How it knows who's who is in `5-knowing-you.md`.
- Ten days off in 2027 are in `public/open/rules.js`, starting with Monday, January 18. `show(t)` knows about them, so the video should ask it too, and not just look for a weekday.
- The X desk puts it on the channel: `board()` and `card()` drawn into the live video from 9 to 11, with nothing else of the day's programme on it. `seats()` reads #open-office and gives `board()` its list.
- The races are cut and ready, on the `race-pieces` branch. `film()` picks the winner's, and the end of `3-race.md` says how to put the card on. The X desk puts them on the channel.
- The page is at officenoun.xyz/open since December 27, closed and with nothing linking to it. On the day, the channel's address goes into `public/open/show.js` on main, and somebody links to it.
- Somebody tries the page on a real iPhone and with VoiceOver.
