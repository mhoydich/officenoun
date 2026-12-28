# Horse pages

Run `npm run build`. The build reads the track roster and writes an index,
one numbered page per horse, a practice page for visitors and `chain.json`
under `dist/track/horse/`. The index shows the newest arrivals first.

## Keep the numbers stable

Append new guests to `public/track/guests.js`. Leave old entries in place.
A horse's page number is its zero-based roster ID plus one. A stall only
describes a place in one race. For example, Refinery Blues has ID 19, page
20 and stall 8 on ticket `/track/ticket/#2893-19`.

The register links the published identities in roster order. Each hash covers
the entry in file order, serialized with `JSON.stringify` after omitting
`hash` and encoded as UTF-8.
The first entry has a null predecessor. Editing an identity changes that entry
and every subsequent fingerprint. The register lives on this site. It has no
wallet, ownership or payment function.

Use the [form book procedure](../../public/track/book/README.md) when updating
results. Keep finished fields and the numbers that produced them intact.
Practice uses an independent local draw. The start and sprint only change the
current practice. The finish replay uses that same draw and those same inputs.

## Draw a new portrait

Add the horse's link and description to `public/track/index.html`. Its rider
comes from the shared whole-Noun sprite sheet. The setting and the object by
the rail are drawn in `public/track/horse/scenes.js`.

To save the exact 1000 × 800 still, open the new numbered page in a local
build. Run this in the browser console once the horse appears. The Save
picture button inside the page adds a nameplate for visitors.

```js
await window.TRACK.ready;
const canvas = document.createElement("canvas");
canvas.width = 1000;
canvas.height = 800;
const id = Number(document.body.dataset.id);
window.PADDOCK.portrait(canvas.getContext("2d"), id);
const download = document.createElement("a");
download.download = (id + 1) + ".png";
download.href = canvas.toDataURL("image/png");
download.click();
```

Put the resulting file in `public/track/horse/portraits/` and rebuild. Confirm
the index, static image, moving horse and ticket all match. Run `npm test`.

## Check a visit

- Open a maker link, change a trait, and try Race it without sending a name.
  A match on name, credit, color and rider leads to the published page.
  Other choices travel in the URL fragment. Anyone with that link can open it.
- Pat the horse, feed it, brush it and try an early start in Train. Check
  that another horse has its own counts. Practice still works if storage fails.
- Try Race now with and without tapping Go and Sprint. Pause, come back and
  replay the finish. Count one lap. Check the first and last pages wrap.
- Try a narrow phone and a desktop. Check keyboard focus, reduced motion,
  still pictures with scripting off and the return links from the book.
