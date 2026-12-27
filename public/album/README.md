# music for an office

Astra wrote the music, the sleeve drawings and the turntable. The room around them was redrawn after: the eight sleeves stand on a shelf, and three whole Nouns nod along.

Eight original, code-written miniatures by Astra. Music, drawings and page code are dedicated to CC0 1.0 Universal. No samples, recordings, external requests, trackers, or build step. three.js r160 is the repository's local MIT-licensed copy in `../hum/vendor/`; Jost is served from `../lights/`.

Serve the repository's `public` directory over HTTP and visit `/album/`. Tap a named track or a sleeve to put it on and play. The arrows flip sleeves without starting sound. Tab and Enter operate every control; Up/Down/Home/End browse the track list. Swipe the crate to choose its next or previous record. Pause keeps your place; mute keeps the clock running. A chosen record repeats until you change it. Only one synthesized track is retained as a WAV object URL. An audio element plays it; Media Session provides track metadata and transport controls where supported. Selection, playback position and mute are saved defensively and restored paused. The worker is cancelled when you choose another.

The plain HTML list and transport remain available without WebGL. Reduced motion selects a still illustration automatically; the still-view button also works during playback. JavaScript is required for synthesized playback. If audio or a worker fails, the page reports it and permits retrying. All controls are at least 44 pixels tall. No pictures are fetched: eight small canvas sleeves share one plane geometry.

## The record

| piece | key / meter / quarter-note bpm | length | sound |
| --- | --- | --- | --- |
| the lift | C major / 4/4 / 96 | 80 s | soft indicator reed; climbing melody, floor chimes |
| the photocopier | D dorian / 7/8 / 126 | 80 s | dry roller clavinet; seven paper ticks |
| rain on the car park | E-flat major / 6/8 / 72 | 80 s | FM water drops; six soft rain taps |
| the vending machine at 3 am | F-sharp minor / 5/4 / 84 | 85.71 s | slightly beating metal tines; low cabinet hum |
| a stapler waltz | G major / 3/4 / 108 | 80 s | tiny harpsichord; bass, chord, chord; staple clicks |
| the long meeting | B-flat lydian / 11/8 / 66 | 80 s | slow reed organ; phrases outlasting the expected bar |
| friday | A mixolydian / 2/4 / 118 | 73.22 s | rubber plucks; offbeat chords and light desk taps |
| somebody left the lights on | B minor / 9/8 / 58 | 74.48 s | glass harmonics; a long, quiet release |

Each score has a statement, answer, quieter middle and varied return. The melodies are separately authored, with distinct interval sequences as well as distinct pitches. The office objects supply the instrument and rhythmic ideas; everything is synthesized from oscillators and deterministic noise. There is no microphone input. Bass, supporting chords and a short stereo echo bind the record together.

`score.mjs` is shared by the browser worker and Node exporter. Stereo 44.1 kHz buffers overlap release and echo tails circularly, including the tail arriving from the previous loop. DC removal and RMS matching target -19.58 dBFS with a peak ceiling of 0.7. This is RMS matching, not an LUFS claim. Browser element volume is 0.8; starts and pauses ramp over 80 ms where element volume is supported. Mute uses the native media mute control. Real-device iOS fades and gapless looping remain unverified.

## Write a WAV with Node only

From the repository root:

```
node scripts/album-wav.mjs lift public/album/lift.wav
node scripts/album-wav.mjs lights public/album/lights.wav
```

The eight identifiers are `lift`, `photocopier`, `rain`, `vending`, `stapler`, `meeting`, `friday`, `lights`. The default is `lift`; the default output is `public/album/<id>.wav`. Output is stereo, 44.1 kHz, 16-bit PCM. The exporter rejects paths outside this checkout and refuses to overwrite any existing file. Generated WAVs are listening deliverables, not required page assets; do not commit them.

## Film and inspect

`window.album.state()` reports selection, audio time, duration, playback, mute, still mode, preparation and WebGL availability. `window.album.tracks` lists IDs and lengths. `window.album.select(0)` silently selects a record.

`window.album.draw(seconds, trackIndex)` (also `window.draw`) renders a canonical frame and stops automatic drawing without starting sound. Times wrap; track indices are 0–7. For a reproducible silent capture, pause playback first, then use `draw(frame / 30, 4)` for the stapler. The draw call ignores still-view preference intentionally so the filming desk can request any frame. Selecting or playing a record restores live drawing. Live sleeve art and platter rotation use the audio element playback position, never wall-clock note timers. Art textures refresh at 24 fps; the model refreshes at display rate, capped at 1.5 device pixels per CSS pixel.

## Checks and limits

`node --test test/album.test.mjs` renders every full piece at production sample rate and checks duration, finite stereo samples, headroom, RMS spread, loop boundary continuity, deterministic rendering, unique melodic interval fingerprints, WAV headers, all instruments and procedural drawing paths. `npm test` runs the complete repository suite.

No browser is available in the implementation environment. Visual framing at 390 px, actual touch interaction, WebGL failure on a real device, perceived audio quality, and sustained 60 fps need the X desk's browser/listening pass. RMS and seam checks do not substitute for listening. The scene has no shadows, postprocessing, downloads, or glossy materials.

Selection links use `#track=rain` (or another listed identifier), override saved selection, and open paused. Choosing a record updates the address. Duplicate play requests while preparing are ignored and stale playback promises cannot restart a replaced record.
