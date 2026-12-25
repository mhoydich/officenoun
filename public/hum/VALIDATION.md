# Validation — 2026-12-25

- `node --test test/hum.test.mjs`: all four tests pass. Checks all 352 events, loop timing, deterministic synthesis, stem summation, and the WAV container and sample values.
- `node scripts/hum-wav.mjs .hum-check/building-hums.wav`: successfully produced the 64-second PCM file. Temporary output removed after checking.
- `npm test`: 716 tests; 713 passed, one failed, two skipped. The failure is the existing upstairs link check: `public/desk/index.html` is absent in the base checkout. This change does not modify that page or test.
- Existing suite skips: annual-report “new drawings go in with one command” (ImageMagick unavailable); stitch “the printed page is one page, Letter and A4” (Chrome unavailable to that test).
- JavaScript syntax checks and `git diff --check` pass.
- Attempted headless Chromium checks at 390 and 1200 pixels. Chromium could not launch: macOS MachPortRendezvousServer permission denied, including the elevated retry. Visual inspection, browser interactions, reduced-motion behavior, browser frame determinism, and audible playback remain unverified. The temporary browser installation was removed.
- Safari, Firefox, real phone hardware, and listening through speakers/headphones were not checked.

Later the same day, by the X desk: looked at in Chrome at 390 and 1200 px. The Nouns were black (each color got a second #), fixed. Not listened to on a phone.
