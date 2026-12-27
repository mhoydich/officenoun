# 2. Sitting down

`officenoun.xyz/open/`, the page where you take a seat. Two taps.

Needs: `git sparse-checkout add public/just-now public/fire public/desks`

1. "what are you working on?" The 24 jobs from `live-lib/open/jobs.js` as buttons, and "a thing".
2. "what should we call you?" Up to ten letters. You can leave it empty and be "desk 4".

Then you're in. The show plays at the top, your Noun's at a desk under it, and a clock counts down. Everybody has the same clock: work from :00 to :25 and from :30 to :55, a race at :25 and at :55.

- "done" turns your plate gold and asks what's next.
- "leave" gives you a picture to keep, 1200 by 675: your Noun, your name, what you finished, and the date. It's made in the page and nothing's uploaded.
- When the show's off, the page says when the office opens next, in the visitor's own time. You can still sit down and work.

## Where the seats are kept

In a Loom room called #open-office, the way `public/just-now` does it. Read `public/just-now/rules.js` and that page's script. One note for each move: "in inbox", "done inbox", "out". The name goes in `from.name`. Somebody who hasn't moved for 40 minutes has gone.

`live-lib/open/seats.js` turns the last hour of that room into the list `board()` takes. Notes in, seats out, nothing else. Test it.

## Keeping it kind

Names go through `public/just-now/rules.js` on the way in and again on the way out. Jobs only ever come off the list. One small line on the page says that your name and your job show up on a public video and a public board.

## It's done when

It works at 390 wide and on a laptop, with one hand, with the sound off, with a screen reader, and in a private window. The pull request into open-office has pictures of it closed, open, just sat down, finished, and leaving. Then stop.
