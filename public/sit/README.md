# sit

A single original canvas office corner, slowly changing during one, three or ten minutes. CC0. Serve `public/` as the site root; no build or dependencies to install. Local Jost and the whole day-24 Office Noun are reused.

The wall clock handles delayed callbacks. Hidden tabs stop drawing and suspend audio; returning after the deadline ends quietly, without a late bell. Leaving carries no penalty. Reduced motion selects a still scene, also available manually. Sound starts off; a tap enables locally synthesized filtered room noise and soft boundary bells. No music, recordings, storage, network APIs or tracking.

Pure timing and scene logic is covered in `test/sit-settle.test.mjs`. The full suite ran: 750 pass, 2 skip, 1 pre-existing failure (`public/desk/index.html` missing in `upstairs.test.mjs`). Syntax and diff checks pass, and both new routes return HTTP 200 locally. Chromium could not launch due to macOS MachPort permission denial, including after an elevated retry. Phone/desktop visual review, actual keyboard/touch use, audible quality, background audio behavior on Safari and performance on a real phone remain unverified.
