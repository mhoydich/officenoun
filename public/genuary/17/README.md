# desk · Genuary 17

An 18-second exchange between an L-system plant and a spreadsheet. The plant grows from `F → F[+F]F[-F]F` over four generations, learns cell coordinates, and sends formulas across the gutter while the spreadsheet learns leaves. Their shared bloom gives way to the next beginning. The complete Day 17 Noun watches from a separate margin.

Serve `public/` with any static HTTP server. No build or runtime network calls; modules, Office Noun traits and Jost are local files. `studio.js` is also shared by days 20 and 22. Everything added here is original and CC0 1.0; Office Noun assets are the repository's CC0 assets.

After fonts load, `window.piece = {seconds, draw(t)}` is ready. `piece.js` also exports `seconds` and `draw(t)`. Calling draw stops automatic animation and renders the requested second immediately, including negative times and times beyond the loop. The 1080-square canvas uses the same deterministic state in live and capture modes. The still button resumes playback; reduced-motion preference starts with a composed still and responds to preference changes. Hidden documents stop scheduling frames.

Pure models and drawing command streams are checked by `test/genuary-meet.test.mjs`. Native Canvas raster checks also verified matching first/last frames. Browser launches failed with macOS process permissions, so real browser typography, phone performance, touch controls and live reduced-motion behavior still need review.
