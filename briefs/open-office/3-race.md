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
