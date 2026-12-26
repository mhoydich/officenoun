# Slices · Genuary 21, 2027

Original CC0 code and geometry. Open `index.html` through a static server; no build or runtime downloads beyond the repository's own page assets.

A hollow, tapered mug and extruded C handle are partitioned by horizontal Y planes into twenty capped solids. The solids retain their original coordinates, unfold into a five-by-four scan, then return. Triangles are projected and depth-sorted in Canvas 2D. The complete observer is Office Noun day 18.

`window.piece = { seconds: 16, draw(t) }`, also exported by `piece.js`. Capture takes over live playback and accepts arbitrary finite times, wrapped to the loop. Still/play and reduced-motion preferences control live playback. No sound.

The related pieces are `/genuary/26/` (18-second shared corridor; day 16 courier makes seven circuits while a procedural snail makes one) and `/genuary/29/` (14-second source portrait; the exact running render function is read with `Function.prototype.toString` and laid out through the complete day 29 grid). No fetched source, evaluated strings, or decorative imitation code.

Validation: `node --test test/genuary-slices.test.mjs`; `npm test`; `git diff --check`. A temporary native Canvas renderer also checked 1080px frames, exact raster equality at the loop endpoints, and repeatable out-of-order captures. It is not a project dependency. Chrome failed to launch, so browser layout, physical phone performance, touch controls, and browser reduced-motion behavior remain unverified. The full repository suite has an existing missing `public/desk/index.html` failure in `test/upstairs.test.mjs`.
