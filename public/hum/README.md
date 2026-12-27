# The building hums

A 64-second original office concert. Open `/hum/` through any static HTTP server. No build, remote requests, or audio files required. Jost and the Office Noun parts come from this repository. The complete Noun grid is drawn with a transparent margin, as a camera-facing pixel cutout.

Tap **Let it hum** to start. Drag or use the arrow keys on the model to orbit; Home resets it. Tap a floor or its named button to toggle its two voices. Mute preserves the clock. Pause suspends it. Still view freezes the model while the tune continues; it is selected automatically for `prefers-reduced-motion`. With WebGL unavailable, the named floor controls and music remain available.

## One clock, two outputs

`score.mjs` defines all 352 note events, their voice, floor, onset in seconds, MIDI pitch, duration, and gain. The original composition uses sixteen four-second bars at 120 quarter notes per minute. Each machine's movement envelope begins at precisely its note onset. Playback synthesizes six mono stems with the same pure sample function used by the Node exporter. All stems start together and loop on the AudioContext clock; there are no note timers. The last notes decay before the seam.

Run from the repository root:

```
node scripts/hum-wav.mjs building-hums.wav
```

This writes the full arrangement as 64 seconds of 22050 Hz, mono, 16-bit PCM WAV using only Node. Browser floor/mute controls are a live mix; the export always includes all floors. Browser master gain is 0.8 for listening headroom.

## Frame-by-frame filming

Wait for `window.hum` after page load. `window.hum.duration` is 64; `window.hum.score()` returns fresh copies of every note. Call `window.hum.draw(t)` for any finite second (including out of order). It immediately stops the interactive animation loop and renders the canonical camera, all floors on, regardless of prior floor switches, camera movements or reduced-motion selection. The frame depends only on `t` and the canvas dimensions. Time wraps at 64. For 30 fps, capture `draw(frame / 30)` for frames 0 through 1919. Capture the canvas, not the surrounding controls. An interactive camera, floor, start, or still control resumes interactive rendering. Sound is never started by the filming API.

## Checks and rights

`node --test test/hum.test.mjs` verifies score coverage, pulse timing and looping, deterministic synthesis, stem/mix equivalence, and PCM headers and samples. `npm test` runs the repository suite.

Original model, composition, synthesis, and page: CC0 1.0 Universal. Office Noun assets retain the repository's CC0 dedication. Vendored three.js r160 is MIT; see `vendor/LICENSE` (source: https://github.com/mrdoob/three.js/tree/r160). No CDN is used at runtime.

Mix links use `#mix=101` (ground/middle/top); an explicit link takes precedence over guarded local preferences. Floor switches update the address without navigation. Paused and hidden views schedule no drawing ticks; moving views draw at 20 fps and still playback updates the clock at 4 Hz. Starts and pauses use master gain ramps. On touch screens vertical scrolling remains available; keyboard arrows still offer both orbit axes. Real phone lock playback and an hour-long thermal run remain unverified.
