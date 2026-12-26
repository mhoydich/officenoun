# Two office games

Original interface, game rules, authored board data and mechanical sound effects by Astra, dedicated to CC0. The existing Office Noun art retains its CC0 dedication; Jost retains its existing font license. No runtime dependencies, build, remote requests, analytics, or browser storage. Serve `public/` as the root.

- `/play/lift/` — **going up**. Tap a floor. Distance plus one door-opening beat ages everyone still waiting or riding. Four seats; earliest patience boards first, after drop-offs. Thinking has no cost. Three fixed rounds grow from four to six to eight riders, then end with the day's delivery count. A complete delivery gives 100 points plus five per remaining patience beat. An exact-deadline arrival counts. Expired riders take the stairs; nobody disappears without being counted. Best cumulative points exist only in module memory.
- `/play/last-out/` — **last one out**. Tap the occupied room to flip its light and the named adjacent light. Tap an adjacent room to walk there, provided the current room is dark. Departed rooms seal: no re-entry and no switch may change their lights. Reach the numbered exit with the entire board dark. A room already dark need not be visited. Thirty fixed boards introduce the switch in a two-room hall, extend the hall, introduce turns, then branch into nine-room plans. Undo, retry and a solver-based next step are available. Each plan's best tap count exists only in module memory.

Both use semantic buttons, Tab/Enter/Space, visible focus, local Jost, complete generated Nouns, and a minimum 14px type size. Lift also accepts 0–4. No timing is tied to animation or a background tab. Reduced motion removes the short presentation transitions. A quiet filtered mechanical click begins only on interaction; the sound button mutes it. No music, samples or microphone access.

## Design review

The second pass removed directionally misleading destination arrows, put the core input above each board, marked the currently wired neighbor, and ordered the thirty boards by room count and shortest solution length. The lift's three complete routes were checked for capacity, patience and delivery. For the night boards, the route ledger below records every reviewed switch/step sequence; a separate bit-level replay checks that each departed room stays dark, independently of the game's transition function. BFS additionally proves reachability and shortest lengths. The board roster is fixed, not generated on load.

## Validation

- `node --test test/astra-games.test.mjs`: 6 tests pass. Covers all exported pure game functions, all thirty solver certificates, independent witness replay, immutable transitions, impossible routes, invalid actions, deadline boundaries, capacity, priority, scoring, complete lift routes and eventual termination.
- `npm test`: 754 tests; 751 pass, 2 skipped, 1 pre-existing failure. `test/upstairs.test.mjs` expects `public/desk/index.html`, which is absent from the starting commit as well as this branch. No unrelated page was changed.
- JavaScript syntax checks and `git diff --check` pass.
- Browser launch was attempted with installed Chrome and Chromium headless shell, including an escalated retry. macOS denied MachPort rendezvous / process startup. **Screenshots, rendered phone/desktop layout, actual touch/keyboard interaction, screen-reader behavior, and audible sound were not verified.** CSS and event handling were reviewed, but that is not a substitute for those checks. Safari/iOS and physical devices remain untested.

## Lift route certificates

Floor sequences (including the initial pickup):

| Round | Route | Delivered | Points added |
| --- | --- | --- | --- |
| 1 | 0 → 2 → 3 → 1 → 0 | 4 / 4 | 615 |
| 2 | 0 → 1 → 3 → 4 → 2 → 0 | 6 / 6 | 895 |
| 3 | 0 → 1 → 3 → 4 → 2 → 1 → 0 | 8 / 8 | 1085 |

## Night route ledger

Room numbers below are one-based. Start in room 1. A repeated/current room means switch; any other number means walk. All thirty finish with zero lit rooms at the exit. Levels 1–3 teach switching and departure; 4–10 add turns; 11–19 expand the floor; 20–30 require longer routing.

| Plan | Rooms | Shortest taps | Reviewed input sequence |
| --- | --- | --- | --- |
| 1 | 2 | 2 | 1 → 2 |
| 2 | 3 | 4 | 1 → 2 → 2 → 3 |
| 3 | 4 | 6 | 1 → 2 → 2 → 3 → 3 → 4 |
| 4 | 6 | 6 | 4 → 4 → 5 → 5 → 6 → 6 |
| 5 | 6 | 7 | 1 → 2 → 2 → 5 → 5 → 6 → 6 |
| 6 | 6 | 8 | 1 → 4 → 5 → 5 → 2 → 2 → 3 → 6 |
| 7 | 6 | 8 | 4 → 4 → 5 → 5 → 2 → 2 → 3 → 6 |
| 8 | 6 | 8 | 4 → 4 → 5 → 5 → 2 → 2 → 3 → 6 |
| 9 | 6 | 9 | 1 → 4 → 4 → 5 → 2 → 2 → 3 → 3 → 6 |
| 10 | 6 | 9 | 1 → 4 → 5 → 5 → 2 → 2 → 3 → 3 → 6 |
| 11 | 9 | 10 | 2 → 2 → 3 → 3 → 6 → 6 → 5 → 8 → 8 → 9 |
| 12 | 9 | 11 | 2 → 3 → 3 → 6 → 5 → 4 → 7 → 7 → 8 → 8 → 9 |
| 13 | 9 | 11 | 4 → 4 → 5 → 5 → 2 → 2 → 3 → 3 → 6 → 9 → 9 |
| 14 | 9 | 11 | 2 → 3 → 3 → 6 → 6 → 5 → 4 → 7 → 7 → 8 → 9 |
| 15 | 9 | 12 | 2 → 2 → 3 → 6 → 6 → 5 → 5 → 4 → 7 → 7 → 8 → 9 |
| 16 | 9 | 12 | 1 → 4 → 7 → 8 → 8 → 5 → 5 → 2 → 2 → 3 → 6 → 9 |
| 17 | 9 | 12 | 2 → 2 → 3 → 3 → 6 → 5 → 5 → 4 → 7 → 7 → 8 → 9 |
| 18 | 9 | 12 | 4 → 4 → 7 → 7 → 8 → 5 → 2 → 2 → 3 → 3 → 6 → 9 |
| 19 | 9 | 12 | 2 → 3 → 3 → 6 → 6 → 5 → 5 → 4 → 7 → 7 → 8 → 9 |
| 20 | 9 | 13 | 1 → 4 → 7 → 7 → 8 → 8 → 5 → 2 → 2 → 3 → 3 → 6 → 9 |
| 21 | 9 | 13 | 2 → 2 → 3 → 3 → 6 → 5 → 5 → 4 → 4 → 7 → 8 → 8 → 9 |
| 22 | 9 | 13 | 2 → 3 → 6 → 6 → 5 → 5 → 4 → 4 → 7 → 7 → 8 → 8 → 9 |
| 23 | 9 | 13 | 2 → 2 → 3 → 3 → 6 → 5 → 5 → 4 → 4 → 7 → 7 → 8 → 9 |
| 24 | 9 | 13 | 2 → 3 → 3 → 6 → 6 → 5 → 5 → 4 → 4 → 7 → 8 → 8 → 9 |
| 25 | 9 | 14 | 1 → 2 → 2 → 3 → 6 → 6 → 5 → 5 → 4 → 7 → 7 → 8 → 8 → 9 |
| 26 | 9 | 14 | 2 → 2 → 3 → 3 → 6 → 6 → 5 → 4 → 4 → 7 → 7 → 8 → 8 → 9 |
| 27 | 9 | 14 | 2 → 2 → 3 → 3 → 6 → 6 → 5 → 5 → 4 → 7 → 7 → 8 → 8 → 9 |
| 28 | 9 | 14 | 2 → 2 → 3 → 3 → 6 → 6 → 5 → 5 → 4 → 4 → 7 → 7 → 8 → 9 |
| 29 | 9 | 14 | 2 → 2 → 3 → 3 → 6 → 6 → 5 → 5 → 4 → 4 → 7 → 7 → 8 → 9 |
| 30 | 9 | 15 | 2 → 2 → 3 → 3 → 6 → 6 → 5 → 5 → 4 → 4 → 7 → 7 → 8 → 8 → 9 |
