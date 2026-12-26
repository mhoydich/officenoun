# the lift

An original, CC0 two-minute Canvas 2D television scene. Serve `public/` and open `/scenes/lift/`. The lift climbs twenty-four rooms, pauses on a broad dusk roof, and finds the same building beginning above it. Four passengers carry a parcel, ladder, watering can, and paddle. The ladder from three reaches the high shelf on nineteen. Twenty-four rooms have somebody at work in them and four people ride: twenty-eight different whole Nouns from the `/hello/` staff pictures.

Astra wrote the ride, the sound and the player. The picture (`scene.js`) was redrawn after. Every light is on a sensor: it comes on when the whole room is in view, so nobody is ever cut off by the edge of the screen.

`scene.js` exports `seconds = 120`, `size = {w:1280,h:720}`, `load()`, `draw(ctx,t)`, and `sound(rate)`. Await `load()` before drawing. `window.scene.ready` is the page's loading promise; the page exposes the same draw and sound functions. Draw to your own 1280 × 720 canvas for recording without the page controls. Any finite time wraps, including negative time. Nonfinite time selects zero. No render-time clock, random source, or DOM reads. Twenty-five cached canvases (the rooms and the skyline) are prepared once.

The shared timeline defines stops, passenger journeys, note onsets, and bells. Note envelopes nudge whoever works on that floor; bell rings start on the same samples as the visible indicator rings. Eight oscillator spectra change with adjacent floors. Original synthesis only; no samples or recordings. Stereo tails wrap circularly. `sound(rate)` requires an integer sample rate from 1000 through 192000 and returns exactly 120 × rate samples per channel. Playback synthesizes once in a worker and uses the audio clock. Start sound, pause, and still view are native keyboard buttons. Reduced motion selects a still frame. No storage, dependencies to install, analytics, or third-party requests.

Validation: `node --test test/lift.test.mjs` tests camera continuity and arrival times, journey endpoints, event pulses, renderer caching and command determinism, stereo lengths, repeatability, peaks, and sample continuity at 44100 Hz.
