# 3. The race

Eight films of the same race, with a different horse winning each one.

Needs: `git sparse-checkout add public/track`

The track runs a race every five minutes. A public random number settles it, and that number doesn't exist until 1 minute 53 seconds in, so nobody can film the finish ahead of time. We film all eight finishes, and on the day the real number picks the one that plays.

- Read `public/track/race.js` and `public/track/track.js`. The same race and the same random number give the same result on every machine.
- Take one race, and find eight random numbers that give eight different winners. Film each one from 0:00 to 5:00. Here's a set that works: race 1, with the sha256 of "the office is open " followed by 36, 0, 7, 42, 9, 3, 1 and 2. Those are won by stalls 1 to 8, in that order (`RACE.run(n, hex).order[0]` counts from 0).
- 1280 by 720, 30 frames a second, H.264, no sound, eight plain mp4s. Everything before 1:53 has to match in all eight, frame for frame.
- Each horse wears its stall number, 1 to 8, big enough to read on a phone. Stall 3 is desk 3.
- Take the horses' names and all the other words off the picture. Leave a flat navy box, 640 by 336, for the names, with its corners on multiples of 16. Put it where it covers the least.
- `live-lib/open/race.js`: `film(n, hex)` says which film a real race and its random number mean, and `card(L, jobs, at)` draws the box, with the stall numbers, the jobs and who's in front at that second.

Files that big don't go in the pull request. Leave them on the Mac, and write down where they are and how long each one is. The X desk puts them on the channel.

## It's done when

The pull request into open-office has the code, a test that `film()` agrees with the track's own page for a hundred past races, and a picture of each finish. Then stop.

## The pieces, ready for the channel

The eight films came off Mike's Mac on December 27 and they're cut. They're on the `race-pieces` branch, which is `live` with one folder added, `public/live/race/`.

- 267 files of six seconds each, the same as the channel's own. `all-000` to `all-018` are the first 1:54, which is one film whoever wins. After that it's the winner's stall, so stall 3 winning is `3-019` to `3-049`. `piece()` in `live-lib/open/film.js` says which one a second is in.
- They're shaped like the front door's, so `open()` in `live-lib/door/clip.js` reads them. The box's strips aren't in there. `pictures(open(bytes), draw)` writes them, and `draw(i)` gets the picture number, so the card can change every three seconds: `(i) => card(L, jobs, second + i / 30, winner)`.
- What comes out is 180 plain h.264 pictures. They still want wrapping with sound. There isn't any in here.

Every piece has been played back twice with two different cards on it. The card came out exactly as drawn, and nothing outside the box changed, in all 48,060 pictures. An ordinary encoder doesn't manage that. When the camera pans, it copies the sky that's sliding in out of the box, and then the card gets carried across the picture. `scripts/open-race-x264.patch` is what stops it, and `scripts/open-race-encode.sh` says how to use it.
