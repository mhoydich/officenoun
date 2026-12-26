# the seaside derby

Plain static HTML, CSS and JavaScript. Original model and procedural audio are CC0. Local three.js r160 and local Jost; no build or CDN. The untouched horses.js, guests.js, race.js, calls.js and track.js supply the same field, positions, late-number interpolation and result as /track/. Only TRACK.at is used; its flat renderer is never called.

The public drand round is fetched only after publication, with the flat track's four endpoints. Offline means no result, never an invented winner. A same-origin HEAD request checks the clock. No storage or tracking. One small local Noun atlas is shared by the scene; scene resources load near the viewport. The existing track module also loads that same cached atlas.

## filming

Serve the repository's public directory over HTTP. Open /track/3d/ on the X desk. Native buttons work with touch, Tab, Enter and Space. Side follows the pack, chase follows behind, finish watches the post. Reduced motion holds a still composition; the text clock continues. “still view” switches it manually. A race rollover resets the held composition. WebGL failure leaves a plain list and live results.

- `window.derby.state(epochMilliseconds)` returns the shared state plus course points.
- `window.draw(epochMilliseconds)` draws one frame (epoch milliseconds, not elapsed time).
- `window.derby.setTime(epochMilliseconds)` holds the filming clock.
- `window.derby.setNumber(race, hex, seenMilliseconds = 0)` supplies a deterministic filming number. Use only an actual published number for a claimed live result; synthetic fixtures are previews.
- `window.derby.live()` returns to the real clock.

For race 877: `RACE.start(877) + 115000` is the gate, December 27, 2026 at 15:01:55 Pacific. The advertised 15:02 is five seconds into the same race. Guest stalls 1–3 are ids 12, 13, 14, with whole riders 48, 49, 51. A future race has no public result yet.

Sound starts only on the sound button. It toggles to mute. Hooves and filtered crowd noise are procedural; the four-note bugle is original. Background tabs suspend audio. Instance geometry is shared, pixel transforms update only when the sprite frame changes, pixel ratio is capped at 1.5 and no shadows are rendered. Phone frame rate and composition need real browser verification.

Run `node --test test/derby.test.mjs` and `npm test`. Node checks all exported pure presentation functions, every sprite pose and horse palette, every second of race 877 against the flat track, late-number arrival, missing numbers, and the Pacific schedule. Browser rendering, sound, touch and measured 60 fps require X desk review.

## checks in this checkout

`node --test test/derby.test.mjs`: 5 passed. Syntax checks passed for derby.js, scene.js and sound.js. `npm test`: 728 tests, 725 passed, 2 skipped, 1 unrelated failure in upstairs.test.mjs because public/desk/index.html is absent from HEAD. Shared track files were not modified. No browser was available for visual, audio, touch or frame-rate checks.
