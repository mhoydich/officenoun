# a little room to move

A static desk stretch guide for office noun. Serve `public/` as the root; open `/stretch/`. No build, dependencies, storage, analytics, or third-party requests. Jost and the Noun renderer are local shared assets.

The movement card pairs a complete, unmodified Noun with an original jointed canvas figure. Days 21–30 supply ten different head endings. All Noun pixels remain inside their image; no overlays cover them. The figure handles movements the Noun cannot demonstrate.

- One minute: neck, shoulders, look away (20 seconds each).
- Three minutes: neck, shoulders, wrists, reach, ankles, look away (30 seconds each).
- Five minutes: all ten (30 seconds each).
- Each written-guide link also opens one movement for 30 seconds.
- Pause, resume, reset, skip, still view, and optional sound are explicit controls. Leaving the tab pauses the session. Reduced motion starts with a still figure.
- Sound is a brief filtered noise tap synthesized locally after sound activation, at movement boundaries and completion. No music or audio assets.
- `guide.html` contains the complete written guide without JavaScript. Its print stylesheet fits the ten cards into two columns on one portrait page.
- Calendar download creates one UTC event from a future local date and time. It does not install reminders or contact a calendar service.

Original drawings and code: CC0. Nouns: CC0.

## Validation

`node --test test/stretch.test.mjs`: all six tests pass, covering all exported pure logic: content, routine selection, timing boundaries, single stretches, clock formatting, calendar generation, and full-cycle drawing bounds.

`npm test`: 754 tests; 751 passed, 2 skipped, 1 failed. The existing `test/upstairs.test.mjs` expects missing `public/desk/index.html`. No other pages were changed.

`git diff --check`: passes.

Review fixes: clearer large completion text; shoulder movement includes a circular component; short sessions leave at least 20 seconds per movement; all ten written guides remain available with JavaScript disabled.

Browser checks were attempted with Chrome and installed headless Chromium, including an escalated retry. Both launchers failed before opening the page (macOS process/Mach port permission errors). Therefore phone/desktop rendering, physical sound level, browser interactions, screen-reader behavior, one-page printer output, and importing into calendar apps remain unverified. Print margins and pagination can vary by printer.
