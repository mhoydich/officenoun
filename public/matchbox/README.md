# small contents

an endless, numbered cabinet of original matchbox labels. each sleeve holds a little office thing. nothing burns.

Plain HTML, CSS and JavaScript modules. Serve `public/` as the root and visit `/matchbox/`. No build, tracking, storage, third-party requests or runtime packages. Jost and the office Noun traits are local. Original labels, code and drawings: CC0; Nouns: CC0. No historical labels or brands were used as source material.

## the plates

Twelve authored compositions: header band, side column, circular seal, foot band, postal bars, sun corner, split frame, inset window, garden disk, ribbon panel, ruler edge, diagonal stripe. Number modulo twelve picks the plate; a deterministic integer hash picks its accent. Numbers use BigInt so paging does not run out at the JavaScript safe-integer limit.

Each 530 × 360 drawing uses paper plus at most three spot inks, offset edge impressions, thin traps around the complete Noun silhouette, halftone dots and seeded paper flecks. The office-noun grid is drawn whole with its colors mapped to the ink set. No heads, bodies or glasses are isolated. The twelve cabinet days are distinct and above ten; their final digit varies. The ten custom choices have ten different heads.

The fragment stores the number, optional word and chosen Noun. The word uses the actual clock `checkName` validator, with an additional single-word, 12-character limit. Invalid words are refused in the editor and discarded from incoming links. Text is inserted with textContent or drawn on canvas. Changing a word requires “make this label”; save, share and print use that applied label.

## take one home

Save exports a 1060 × 720 PNG. Copy link falls back to a selectable field if clipboard access is unavailable. Print starts with the selected label and makes twelve consecutive editions, carrying the word through all twelve. A custom Noun starts a sequence of distinct days so the sheet still has twelve whole, different Nouns.

Print CSS uses exactly 53 × 36 mm per label, a three-by-four grid and four external cut marks per label. Choose actual size / 100%, disable browser headers and footers, and use color printing with backgrounds enabled. A4 portrait is requested; the occupied sheet also fits Letter at actual size. Printer margins and scaling settings can change physical dimensions: measure the first sheet.

## checks

`node --test test/matchbox.test.mjs` covers number normalization, large-number pagination, word validation, all twelve layouts, day uniqueness, link round trips, invalid inputs, deterministic drawing calls and the ink limit. `npm test` ran: 825 passed, 3 skipped, 1 failed. The unrelated upstairs test expects `public/desk/index.html`, which is absent in the starting checkout. `git diff --check` passed.

All twelve label plates were rendered with a local canvas implementation and visually reviewed. The review fixed low-contrast type, a narrow-column word break, thin pixel seams, office prop clarity and a bottom rule intersecting a Noun.

Browser verification was attempted with local Playwright Chromium, including an elevated retry. macOS refused Chromium's MachPortRendezvous bootstrap with permission denied before it could load the page. Therefore phone/desktop browser layout, keyboard interaction, clipboard/download behavior, reduced-motion behavior and browser print output have not been verified interactively. No physical print was checked. CSS and event handlers implement these features, but they need a browser and printer pass.
