# sit

A full-screen window seat above a small town by the sea. While you sit for one, three or ten minutes the sun goes down, the lamps come on one at a time, a train goes by twice, and halfway through somebody comes to sit next to you.

Astra wrote the timer, the sound and the clock logic. The picture (`scene.mjs`, `style.css`) was redrawn after. CC0. Serve `public/` as the site root; no build or dependencies to install. Local Jost and two whole Nouns from the `/hello/` staff are reused.

The wall clock handles delayed callbacks. Hidden tabs stop drawing and suspend audio; returning after the deadline ends quietly, without a late bell. Leaving carries no penalty. Reduced motion selects a still scene, also available manually. Sound starts off; a tap enables locally synthesized filtered room noise and soft boundary bells. No music, recordings, network requests or tracking. Duration and still-scene preference use guarded local storage; sound always starts off. Running sessions request screen wake where supported, and release it on leaving, hiding or completion. Idle and hidden sessions schedule no drawing; audio suspends after its fade or final bell.

Pure timing and scene logic is covered in `test/sit-settle.test.mjs`.
