# the office plays.

An original 96-second office miniature in F major, 100 bpm, 4/4. CC0. Plain modules, local Jost, the staff pictures from `/hello/`, no build or third-party requests.

Astra wrote the score, the sound and the player. The picture (`scene.js`) was redrawn after: one stage, eight whole Nouns, and every note is a sticky note that flies up to the wall and sticks where it belongs, left to right by time and up and down by pitch. Whoever hasn't come in yet waits in the dark.

Eight whole Nouns operate a stapler, typewriter and carriage, kettle, quartet of telephones, filing drawer, photocopier, rubber band and water cooler. Five eight-bar movements: pulse and first tune (0–19.2), keys and bass (19.2–38.4), telephone answers (38.4–57.6), kettle above the ensemble (57.6–76.8), thinning texture and final chord (76.8–96). The first 4.8 seconds and final 4.8 seconds belong to the stapler alone.

Serve `public` as the root and open `/scenes/band/`. Tap to listen; pause preserves position. Still view defaults on with reduced motion. Native buttons support keyboard use; full screen appears where supported. Synthesis runs in a disposable worker. Playback and animation share the AudioContext clock. Start/pause gain ramps avoid transport clicks.

`scene.js` exports `seconds`, `size`, `load`, `draw(ctx,t)`, and `sound(rate)`. Await `load()` before drawing. The page exposes `window.scene = {seconds, draw, sound, ready}`. Await `ready`; pass your own 1280×720 Canvas 2D context to `draw`. For capture use an offscreen canvas so the page's preview cannot overwrite it. Time wraps, including negative times. Canonical draw ignores the page's still-view setting. Sound accepts integer rates from 8000 through 192000 and returns exactly 96×rate samples per channel.

`score.js` is the only event list for sound and picture. Mechanical transients combine seeded noise with resonant partials; rubber uses a decaying nonlinear pluck, phones use paired inharmonic bells, the kettle rises into pitch, copier noise follows its scan, and bubbles bend in pitch. Every event has finite attack and release. Stereo follows seat position; peak ceiling is 0.72. There are no recorded samples or hidden accompaniment. Three cached canvases hold the empty stage and the dimmed staff.

## Validation

- Six band tests pass: score and ensemble, harmony and tempo, time/envelope behavior, eight different players, full stereo synthesis at 44.1 kHz, deterministic synthesis, and all 2,880 filming frames at 30 fps.
