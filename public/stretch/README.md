# a little room to move

A static desk stretch guide for office noun. Serve `public/` as the root; open `/stretch/`. No build, dependencies, analytics, or third-party requests. Jost and the Noun renderer are local shared assets.

Astra wrote the timer, the ten stretches, the guide and the calendar file. The picture (`scene.mjs`, `room.css`) was redrawn after: a teacher in a yellow sweater shows each movement and whole Nouns from the `/hello/` staff follow along as well as they can without arms. The sun and the clock on the wall show how much is left. Phones get their own taller picture. Nobody in the class is cropped or covered.

- One minute: neck, shoulders, look away (20 seconds each).
- Three minutes: neck, shoulders, wrists, reach, ankles, look away (30 seconds each).
- Five minutes: all ten (30 seconds each).
- Each written-guide link also opens one movement for 30 seconds.
- Pause, resume, reset, skip, still view, and optional sound are explicit controls. The clock includes time spent in a sleeping tab. Tap the room to pause. A screen wake lock is requested while running when supported. Session progress and preferences are saved defensively; returning starts paused. Reduced motion starts with a still figure.
- Sound is a brief filtered noise tap synthesized locally after sound activation, at movement boundaries and completion. No music or audio assets.
- `guide.html` contains the complete written guide without JavaScript. Its print stylesheet fits the ten cards into two columns on one portrait page.
- Calendar download creates one UTC event from a future local date and time. It does not install reminders or contact a calendar service.

Original drawings and code: CC0. Nouns: CC0.

## Validation

`node --test test/stretch.test.mjs`: all six tests pass, covering all exported pure logic: content, routine selection, timing boundaries, single stretches, clock formatting, calendar generation, and full-cycle drawing bounds.

`npm test`: 754 tests; 751 passed, 2 skipped, 1 failed. The existing `test/upstairs.test.mjs` expects missing `public/desk/index.html`. No other pages were changed.

`git diff --check`: passes.

Review fixes: clearer large completion text; shoulder movement includes a circular component; short sessions leave at least 20 seconds per movement; all ten written guides remain available with JavaScript disabled.
