# Office Arcade

[Open the arcade](https://officenoun.xyz/arcade/) · [Illustration prompts and files](artwork.md)

Open [My scores](https://officenoun.xyz/arcade/#scores) to play any of the last seven days. Choose a date, then a game. The three marks below the date fill in as you play.

Try the same three games with a friend. Finish the daily shift, open **My scores** and choose **Challenge a friend**. One link opens the same flight, holes and garden with three scores to beat. You can also send just one result or save an illustrated card.

| Game | How to play | Practice |
| --- | --- | --- |
| [Air Mail](https://officenoun.xyz/arcade/air-mail/) | Hold to climb and release to glide. Stay inside the 30 rings and take the letters in the middle. | Try a slower 12-ring flight. After scoring on a daily flight, use Flights to race your recorded path. |
| [Pencil Putt](https://officenoun.xyz/arcade/pencil-putt/) | Drag back anywhere on the felt. Tap to aim if you prefer, adjust power and putt. The fewest strokes over three holes wins. | Pick any of 18 holes, including bank shots and linked portals. |
| [Night Garden](https://officenoun.xyz/arcade/night-garden/) | Turn the stems to light the flowers and connect the entire roof to the moon. Hint points to one turn. Undo reverses a move. | Choose among 30 gardens from 3 × 3 to 6 × 6. |

## Screens

[Desktop arcade](desktop.webp) · [Phone arcade](phone.webp) · [Week of replays with test scores](week.webp) · [Example three-game card with test scores](card.webp)

| Air Mail | Pencil Putt | Night Garden |
| --- | --- | --- |
| ![A red plane banks through the coastal sunset](flight.webp) | ![A shot between pencils and an eraser](putt.webp) | ![Lit flowers and stems in a moonlit garden](garden.webp) |

These are browser captures. The scores come from test sessions.

## How it works

- Everyone gets the same daily games at midnight UTC. A link keeps its original date. The higher flight score wins. Fewer strokes or turns win the other games.
- The new games store best scores on the device, including up to 31 dates per game. Practice has its own records. The garden saves moves after each turn and golf saves at rest and between holes. A flight replay contains only input change times. The last seven dates have separate progress and flight records, including rounds that cross midnight. Dated links like `#day=20261227` still open their original games after they leave the picker.
- A single challenge uses `#c=YYYYMMDD-score`. A full shift uses `#shift=YYYYMMDD-points-strokes-turns`. These are self-reported targets in URL fragments. There are no names, accounts or public rankings. Browser storage can be cleared or denied.
- The Home Screen manifest and service worker are scoped to `/arcade/`. The worker saves a list of static assets for the hub and the three daily games. It uses the network first and falls back to local copies on network failure. Installs reload those files to avoid caching an outdated menu. The five classic games are outside this scope.
- Air Mail and Pencil Putt run fixed physics steps independent of the display refresh rate. Night Garden builds a spanning tree, checks for a single solution and computes the minimum number of clockwise turns. Art and sound cannot change the gameplay seed.

## Checks

Run `npm run build` and `npm test` from the repository root. Run just the new tests with `node --test test/arcade-*.test.mjs`. The tests exercise a leap year of daily boards, all 30 practice gardens, every golf hole using actual putts, score links, device storage, replays and the offline asset list.

For a browser check, open the built arcade at 320, 390, 768 and 1280 CSS pixels wide and in short landscape. Check a narrow screen with an older challenge date. The visitor dock should stay off the three games. Confirm the original games still open.

1. Hold Space to take off. Pause with P, leave the tab and come back. Fly again and switch on your best flight. Verify that practice leaves the daily score unchanged.
2. Pull a putt back to its start to cancel. Make a shot, reload after it stops, then reload between holes. Finish the round with the keyboard or touch controls.
3. Move through the garden with arrow keys and turn a stem with Space. Undo it. Reload partway through a board. Open a hint and use the indicated turns to reach the target.
4. Save a score card. Open a challenge in a clean profile, finish the three boards and compare the results. Check the fallback when clipboard access and sharing are unavailable.
5. Allow the worker to install while online. Disconnect, reload the arcade and open each daily game. Repeat with storage blocked and reduced motion enabled. The games should still work without persistent scores when opened online.
6. Leave a golf round and a garden unfinished. Open My scores and try both on another date. Verify that each date restores its own moves after a reload. Check that the selected day survives the next-game link and that closing My scores returns to today.
7. On a hosted copy, expand and fold the visitor panel. Check that both states follow the credits and leave all game links visible, including after a rotation.
