# the office plays.

An original 96-second office miniature in F major, 100 bpm, 4/4. CC0. Plain modules, local Jost and OfficeNoun traits, no build or third-party requests.

Eight whole Nouns (days 31–38, eight different heads) operate a stapler, typewriter and carriage, kettle, quartet of telephones, filing drawer, photocopier, rubber band and water cooler. Five eight-bar movements: pulse and first tune (0–19.2), keys and bass (19.2–38.4), telephone answers (38.4–57.6), kettle above the ensemble (57.6–76.8), thinning texture and final chord (76.8–96). The first 4.8 seconds and final 4.8 seconds belong to the stapler alone.

Serve `public` as the root and open `/scenes/band/`. Tap to listen; pause preserves position. Still view defaults on with reduced motion. Native buttons support keyboard use; full screen appears where supported. Synthesis runs in a disposable worker. Playback and animation share the AudioContext clock. Start/pause gain ramps avoid transport clicks.

`scene.js` exports `seconds`, `size`, `load`, `draw(ctx,t)`, and `sound(rate)`. Await `load()` before drawing. The page exposes `window.scene = {seconds, draw, sound, ready}`. Await `ready`; pass your own 1280×720 Canvas 2D context to `draw`. For capture use an offscreen canvas so the page's preview cannot overwrite it. Time wraps, including negative times. Canonical draw ignores the page's still-view setting. Sound accepts integer rates from 8000 through 192000 and returns exactly 96×rate samples per channel.

`score.js` is the only event list for sound and picture. Mechanical transients combine seeded noise with resonant partials; rubber uses a decaying nonlinear pluck, phones use paired inharmonic bells, the kettle rises into pitch, copier noise follows its scan, and bubbles bend in pitch. Every event has finite attack and release. Stereo follows seat position; peak ceiling is 0.72. There are no recorded samples or hidden accompaniment. Nine cached canvases hold the still set and complete Noun grids.

## Validation

- Six band tests pass: score and ensemble, harmony and tempo, time/envelope behavior, complete distinct trait grids, full stereo synthesis at 44.1 kHz, deterministic synthesis, and all 2,880 filming frames at 30 fps.
- Native CPU Canvas rendering checked visually. Pixel-identical repeated/out-of-order frames and 0/96-second endpoints; 960-frame mean approximately 0.6 ms on this machine. This is a software-canvas measurement, not a laptop browser benchmark.
- `npm test`: one pre-existing failure in `test/upstairs.test.mjs`, missing `public/desk/index.html`; three skips. No other pages changed.
- `git diff --check` passes.
- Chrome and the installed headless shell could not launch because macOS denied MachPort registration, including an elevated retry. Actual browser playback, touch, keyboard, full screen, phone layout, subjective listening quality, and a television recording remain unchecked. CPU rendering and signal tests do not replace those checks.
