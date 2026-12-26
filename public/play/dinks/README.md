# one hundred dinks

A cooperative pickleball drill at `/play/dinks/`. Serve `public/` directly; no build, packages, storage, analytics, or third-party requests. Original game and pickle head: CC0. Whole day 31 and day 42 Nouns use the local office renderer and traits; the pickle head is a local replacement trait, without changing the office pools. The supplied 32×32 Franklin sprite stays whole.

The lovely idea is the small yellow arc and a dry paddle sound. Slide horizontally, then release after the bounce. Release velocity controls loft; stop moving briefly for the softest shot. Arrow keys move; release Space to hit, Shift for extra loft, P to pause. Sound is opt-in. Leaving the canvas or hiding the page pauses play. Reduced motion removes the decorative trail; essential ball movement remains. Nothing persists between visits.

Coach takes the opening underhand serve from behind the baseline into the diagonal service box. The first return and the server's next return are automatic, with the required bounce on each side. Then the player moves to the kitchen line for the interactive drill. Feet stay outside the kitchen. The rule engine also forbids kitchen volleys, including the line, and opening volleys. The pickle feeds soft balls and attacks high ones. This is rally practice, not tournament scoring: a player's return counts when it lands legally. At 100, a locally rendered PNG joke banknote becomes available. It is original pink court stationery with no cash value, not a replica of currency.

## Physics and tuning

Feet and seconds; gravity 32.174 ft/s², linear air drag 0.22/s, radius 0.12 ft, bounce restitution 0.72, horizontal bounce retention 0.82. Exact exponential integration for flight, collision sampling at 120 Hz and interpolated net crossings. The net sags from 36 inches at each sideline to 34 at center. Court: 20×44 feet, kitchens 7 feet each side. Launch velocities are solved to reach a target with drag; the ball is not moved along a cosmetic tween. Physics time stops while paused; long frame gaps are capped.

The first ten use a 0.38-second release buffer and 2.3-foot lateral reach. By 100 these narrow to 0.18 seconds and 1.05 feet; feeds spread across the court and get quicker. Movement is limited to 12 ft/s. These are playability choices, not measured human difficulty. High loft gives the opponent a legal volley from outside the kitchen.

Rule reference: https://usapickleball.org/rules/summary/ and the 2026 official court diagram (34-inch center / 36-inch sidelines). The six Almanack quotations and years are exactly those supplied in the brief.

## Validation

- `node --test test/dinks.test.mjs`: 11 passing tests for flight, drag, launch solving, dimensions, kitchen/opening restrictions, movement, release buffers, actual two-bounce opening, faults, attacks, absent input, quotes, and whole Noun generation without shared mutation.
- Five deterministic simulated players reach 100 through the same `move`, `release`, and `step` functions used by the browser. They obey movement limits and release once per incoming ball, after its bounce. No state or score shortcuts. The tests do not prove that human players find the difficulty right.
- `npm test`: 835 tests, 831 pass, 3 skipped, 1 pre-existing failure in `test/upstairs.test.mjs`: `public/desk/index.html` is missing from HEAD. Other pages were not changed.
- JavaScript syntax checks and `git diff --check`: pass.
- Critic pass: brought high-ball attacks into reachable paddle range; moved sprites beside the contact path to keep them whole; sized canvas labels to remain at least 14 CSS pixels on phones; restored keyboard focus on resume.
- Browser launch failed for both installed Chrome and the Chromium headless shell, including the elevated retry (macOS MachPortRendezvous permission denied). Actual 390px/desktop rendering, touch feel, audible quality, download behavior, frame rate, and assistive-technology behavior remain unchecked. This game provides keyboard play and status text, but its spatial timing still depends on seeing the court.
