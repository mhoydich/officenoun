# The long desk

The home portrait opens into a room. Use **Explore** to reach the original links. The static portrait stays available without scripting, in a frame and in print. Elsewhere, pages that already had a small dock keep it. The **desk ↗** link returns to the home desk.

## Play

- Press **1–8** or tap a key. **M** switches on the sound. The desk starts silent. **Put away** folds the bar and mutes it.
- Answer another visitor within five seconds for a duet. On your own, try two keys and today's Noun will answer. Tap your Noun to change it, a neighbor to wave, and wave back for a high five.
- Open **stamp**, choose an ink and tap the wall. Press a selected stamp again for automatic placement. **Take back** removes your last mark. **Escape** puts the stamp down. The layer starts on and remembers your setting.
- Save a **visitor card** with today's date, your Noun and up to three of your own stamps from today. The PNG is drawn in your browser.
- The clock changes the light. The window opens a wider view. Today's Noun has news from the public office bulletin. The **office** menu offers a replay and a solo option.

## Presence

The home desk and the corner dock use the existing OfficePresence connection. The home script takes the place of the floating dock there. A random tab-scoped visit number helps keep the count stable across page changes. The room counts visits and labels declared bots. It cannot verify a unique person. People can pick the same Noun. The existing wave protocol addresses a Noun number.

A visitor can share a key press, a wave, or a stamp design, ink, position and angle. The room receives neither pointer movement nor a stream of gaze changes. Recent shared marks can be passed to a new arrival. This browser keeps up to 40 personal impressions. Reloading the page never sends that collection. Solo leaves the home room for this tab. The other pages keep their own presence policy.

## Checks

Run `npm run build`, then `node --test test/presence.test.mjs test/long-desk.test.mjs`. The build gathers the first ten SVG portraits, the stamp drawings from the existing stamp app and the office bulletin. The browser bundle is generated. Edit the source in `src/long-desk` instead.

The root HTML file opens in solo mode. To check the controls, turn on sound, press the bell, place and undo a stamp, save the card and follow Explore. A second reload within half an hour should skip the introduction. For a two-browser test, use an isolated PointCast room in the test harness. Keep automated visitors off the public floor.

The screenshots below use local test data and an emulated phone.

[Desktop welcome](welcome.png) · [Phone welcome](phone.png) · [Stamp tray](stamps.png) · [Visitor card](card.png)

On [desktop](dock.png) and [phone](dock-phone.png), check the small dock with a wave in progress. The hand and both labels should fit above the portraits. With reduced motion enabled the hand should stay still and clear after about two seconds, even in a quiet room.
