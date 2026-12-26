# desk · Genuary 17

An 18-second exchange between an L-system plant and a spreadsheet. The large plant grows from `F → F[+F]F[-F]F` over four generations, gradually learning right-angle paths. The sheet’s 28px numbers sprout stems and leaves in the middle. The exchange reverses gently into the opening composition. A complete Day 17 Noun sits below the shared desk, clear of its legs. The only sentence is the exact lowercase caption beneath the canvas.

Serve `public/` with any static HTTP server. No build or runtime network calls; modules, Office Noun traits and Jost are local files. `studio.js` is also shared by days 20 and 22. Everything added here is original and CC0 1.0; Office Noun assets are the repository's CC0 assets.

After fonts load, `window.piece = {seconds, draw(t)}` is ready. `piece.js` also exports `seconds` and `draw(t)`. Calling draw stops automatic animation and renders the requested second immediately, including negative times and times beyond the loop. The 1080-square canvas uses the same deterministic state in live and capture modes. The still button resumes playback; reduced-motion preference starts with a composed still and responds to preference changes. Hidden documents stop scheduling frames.

Pure models and drawing command streams are checked by `test/genuary-meet.test.mjs`, including minimum type size, exact captions, carriage travel, paint/retype timing, portrait bounds and deterministic random access. Native Canvas renders at 1080px were reviewed as contact sheets; first/last frames match exactly. Browser interaction and mobile performance have not been rechecked in this pass.
