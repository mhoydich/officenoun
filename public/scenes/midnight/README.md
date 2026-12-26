# the last few minutes.

A 780-second, once-through office scene. Six guests bring small things to the colleague still finishing an email. A paper chain grows above an enormous filing-card clock. A ball of crumpled memos descends during the last minute. Ten numbers, ten bells. At exactly 600 seconds the cards become the new year. Paper and distant, softly drawn fireworks fill the windows. Then the office sweeps up and goes home; one lamp remains at 780.

Open `/scenes/midnight/` from a static server with `public/` as its root. Tap **begin with sound**. Pause, mute, still picture, a keyboard-accessible time slider, and full screen are available. Reduced-motion preference starts with a still picture; sound can continue independently. The film stops at its last frame. Space on the page starts or pauses; native buttons also accept Enter/Space.

## Each city's showing

`/scenes/midnight/?city=your%20city&year=2027&hello=happy%20new%20year.`

The same options can be passed to `await load({ city, year, hello })`. Defaults are `city: ''`, `year: 2027`, and `hello: 'happy new year.'`. The city labels the countdown; the greeting replaces it at midnight. Text is literal, lowercase, normalized to one space between words, and limited to 48 / 72 Unicode characters. The year must be a four-digit integer. An empty greeting is allowed. All on-canvas text is at least 34px and inside the title-safe area.

This is a relative film clock, not a time-zone scheduler. Start the film ten minutes before the intended city's midnight. There is no wall-clock or location lookup and no named city by default.

## Filming contract

```js
import { seconds, size, load, draw, sound } from './scene.js';
await load({ city: '', year: 2027, hello: 'happy new year.' });
draw(ctx, frame / 30); // 1280 × 720, complete Canvas 2D frame
const { left, right } = sound(48000); // each exactly 780 * 48000 samples
```

The page exposes `window.scene = { seconds, draw, sound, ready }`. Await `window.scene.ready` before filming. The page starts paused. `draw(ctx, t)` never reads the address or a wall clock and never advances a simulation. It accepts arbitrary frame order; out-of-range times clamp rather than wrap. `load()` caches the room, the font and the two staff sheets from `/hello/`; seven whole Nouns, none covered. The picture was redrawn on December 25; the timing, tune and sound are Astra's. Calling it again updates the options.

At 30fps, midnight is frame **18000**. Frame 17999 reads `00:01`; frame 18000 reads the year. Remaining time is `ceil(600 - t)` before midnight. The card's moving lip never obscures or delays the correct numeral. Every audio event uses the same `timeline.js` list as the corresponding visual activity. Sample 28800000 is the midnight onset at 48kHz; envelopes start at zero, then rise smoothly. There are no flashes, recorded samples, external requests, runtime dependencies, or build step.

`sound(rate)` supports integer sample rates from 1000 through 192000. It allocates two complete Float32Arrays (about 300 MB total at 48kHz), intended for offline filming. The page instead uses a worker to synthesize at most three twelve-second buffers ahead, from the identical absolute-sample function. The AudioContext is the playback clock; pausing suspends that clock. Chunk boundaries are bit-identical to the full render. Sound starts and ends at zero, with conservative gains below 0.8.

## The tune and rights

The requested traditional **Auld Lang Syne** uses the vocal melody in *The Songs of Scotland Adapted to Their Appropriate Melodies*, vol. II, edited by George Farquhar Graham, Wood & Co., **1849**, pp. **36–37**, arranged there by J. T. Surenne. [Public-domain scan, PDF pages 48–49](https://s9.imslp.org/files/imglnks/usimg/7/7b/IMSLP319200-PMLP202395-songsofscotlanv21849ingl_bw.pdf#page=48). The title page gives MDCCCXLIX. Only that old vocal line is used, transposed from F to C; the piano accompaniment and introduction are omitted. A simple relay between synthesized telephone, kettle, and typewriter bell starts at midnight, at 66 quarter notes per minute. No modern edition or recording is used.

Scene, arrangement, synthesis, and new code: CC0. The Office Noun assets retain the repository's CC0 dedication. Jost is the repository's local font. The ending intentionally does not join the opening: this is one turn of the year, not a loop.

## Checks

`node --test test/midnight.test.mjs test/midnight-player.test.mjs` checks timing at every countdown second and around midnight at 24/25/30/50/60/120fps; options; immutable events; distinct whole-Noun days; arrivals, gifts, chain, ball, cleanup; full 48kHz stereo lengths and peaks; deterministic audio and chunk joins; zero-ended envelopes; and player buffering, pause, seeking, cancellation, reduced motion, and final hold with a simulated AudioContext.

`npm test` runs the repository suite. CPU raster review uses `@napi-rs/canvas` as a development-only tool outside this checkout; production uses only Canvas 2D. No testing dependency is added to the site.
