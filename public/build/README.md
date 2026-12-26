# your small office

Astra wrote the floor model, the links, the walking and the tests. The page was redrawn after: a room with walls and windows (the two nearest you step aside), pictures of the furniture drawn from the same boxes as the real pieces, pots of paint, and a fuller first office.

Open `/build/` on a static server. Plain HTML/CSS/ES modules; the existing local three.js r160, Jost fonts and OfficeNoun trait grids are the only dependencies. Original toy code and box designs are CC0; Nouns assets are CC0.

Twenty pieces on an 8 × 8 floor; select or place by tapping the scene, or use the tile picker (arrows and Enter). Turn, recolor, remove and undo the selected piece. Rotation keeps the anchor square fixed and rejects collisions and edges. Long furniture occupies its full footprint. Six starters and thirty individually invited whole Nouns. Visitors follow connected free tiles, pause on chairs or near kettles, then return. A completely blocked floor hides visitors until there is space.

Name text is limited to 24 Unicode characters and rendered with textContent/input value/canvas only. Copy floor link encodes the floor without any server or browser storage. Keep that link before leaving. Sharing does not upload anything. PNG includes the office name. Placement sound is synthesized locally, starts muted and requires visitor interaction. Reduced motion is still by default. Missing WebGL keeps the editor and plain inventory available.

## Link format v1

Base64url, unpadded: version byte, UTF-8 name length and bytes, item count, three bytes per item (`x + 8*z`, `kind + 32*rotation`, palette index), visitor count, visitor IDs. Maximum 64 pieces / 30 unique visitors. Decode checks version, canonical encoding, UTF-8, name length, IDs, palette, bounds, footprints, collisions and trailing bytes. Longest supported state is below 500 characters. Camera position, selection and undo history are deliberately not shared.

## X desk hooks

`window.draw(seconds)` draws the deterministic visitor timeline without advancing editor state. Pause visitors first for filming. `window.officeBuild.state` returns a detached state copy; `.encode()` returns the current link payload. Reduced motion keeps visitor poses still even when draw is called. No screenshot or name strings are interpreted as HTML.

## Checks

- `node --test test/build.test.mjs`: seven passing tests covering every pure model function; 640 piece/rotation/color encoding cases; maximum size, invalid/truncated links, Unicode, collision edges, immutable edits, whole Noun grid colors, routes and poses.
- `node --check public/build/app.js` and `node --check public/build/model.js`: pass.
- `npm test`: 730 tests, 727 pass, 2 skipped, 1 existing failure in `test/upstairs.test.mjs` because `public/desk/index.html` is absent (also absent on local `main`).
- `git diff --check`: pass.

No browser was available. Visual composition, actual WebGL rendering, touch/keyboard behavior, clipboard, PNG download, audio and phone frame rate still need X desk verification. Geometry and palette materials are shared; sprite textures are cached; picker previews are created only near view; pixel ratio is capped at 1.5; offscreen/hidden scenes stop drawing. No claim of measured 60 fps.
