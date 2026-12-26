# Page weight · 2026-12-26

Base: `7ee8ba75aac1d969efe30b3a6452865a6894f678`. All **694** HTML files under `public/` were enumerated. Read `docs/the-bar.md`; this change preserves the existing art, copy and layout.

## What these numbers mean — and what is still unverified

These are **uncompressed local source-byte budgets**, not measured bytes a phone must download before its first paint. An exact first-screen/under-the-fold network split cannot honestly be derived from source alone. A 390 × 844 cold phone view was the intended check, but macOS rejected headless Chromium's Mach-port registration, including the permission retry. No screenshot comparison or browser request trace was obtained. Visual equivalence therefore remains unverified in a browser.

The audit follows HTML scripts/styles, icons, eager media, posters, CSS references, and statically resolvable local JS resource literals recursively, deduplicating each pathname within each page. It assumes scripting is enabled and excludes noscript fallbacks, ordinary links, social cards, `data-src`, declarative lazy images and non-autoplay media with `preload=none`. It counts referenced fonts and conditional JS literals conservatively even when a browser may not use them. It cannot resolve constructed URLs, API results, external media, CSS selector applicability, native lazy-load distance, or conditional execution. Thus the ranking is of this reproducible **eager source budget**, not a verified ranking of actual phone transfers. Missing local references are exposed in the JSON output, not assigned invented bytes. There is no compression, cache, headers, or range-request estimate.

“Confirmed offscreen” below is a **subset** established from the source: later long-form sections or hidden UI. It includes the hidden timeline/TV as well as below-fold media. A dash means not attributed, **not zero**. The remainder of an eager budget is a conservative first-screen candidate budget, not proof of what paints above the fold. For video with metadata preloading, the full file size is a risk ceiling: the 9,199,642-byte desk film was **not necessarily downloaded in full**. Native lazy images can still load before scrolling. First-screen lazy images and constructed assets are not comprehensively measured by this model.

[All 694 pages, before/after and offscreen attribution](page-weight-2026-12-26.csv). Every page also has today's measured source budget and a regression limit in `test/page-weight-baseline.json`. The incomplete layout attribution is explicit in the CSV; completing the requested exact phone split requires a working browser environment.

## Twenty largest eager source budgets before this change

All numbers are bytes. The first ten rows are the ten pages changed. First-screen candidate = eager budget minus the confirmed offscreen subset; a dash means that split is unresolved.

| Page | Before eager budget | Before first-screen candidate | Before confirmed offscreen | After eager budget | After confirmed offscreen |
|---|---:|---:|---:|---:|---:|
| /paper/desks/ | 11,755,581 | 571,214 | 11,184,367 | 573,860 | 0 |
| /pools/ | 1,671,229 | — | — | 744,042 | — |
| /certificates/ | 1,075,888 | 236,029 | 839,859 | 236,174 | 0 |
| /breakroom/ | 867,216 | — | — | 357,146 | — |
| /track/3d/ | 820,126 | — | — | 677,501 | — |
| /loom/observatory/ | 781,452 | 196,876 | 584,576 | 197,857 | 0 |
| /wall/walk/ | 755,206 | — | — | 612,581 | — |
| /build/ | 742,023 | — | — | 599,398 | — |
| /hum/ | 732,789 | — | — | 590,164 | — |
| /album/ | 725,704 | — | — | 583,079 | — |
| /fishbowl/ | 682,987 | — | — | 682,987 | — |
| /live/ | 618,616 | — | — | 618,616 | — |
| /bucky/ | 598,314 | — | — | 598,314 | — |
| /genuary/ | 591,302 | — | — | 591,302 | — |
| /window/ | 532,803 | — | — | 532,803 | — |
| /terminal/ | 440,357 | — | — | 440,357 | — |
| /tv/again/ | 398,896 | — | — | 398,896 | — |
| /tv/train/ | 397,855 | — | — | 397,855 | — |
| /wet-paint/ | 390,004 | — | — | 390,004 | — |
| /bucky/story/ | 352,359 | — | — | 352,359 | — |

Source-reading notes:

- `/paper/desks/`: Film below the findings; twelve hidden timeline frames. Video counted at full file size, not its metadata range.
- `/pools/`: Fonts dominate. Font-face declarations are a conservative allowance, not proof every weight is requested.
- `/certificates/`: Four later certificates are below the first certificate and its long brief.
- `/breakroom/`: Fonts dominate; no additional static below-fold picture identified.
- `/loom/observatory/`: TV library and poster belong to the initially hidden Broadcast scene.
- `/fishbowl/`: Includes 353,867 bytes of JS-referenced art actually assigned lazy loading dynamically; budget overcounts startup.
- `/live/`: External live stream bytes cannot be known from this checkout.
- `/window/`: External live stream bytes cannot be known from this checkout.
- `/tv/again/`: External stream bytes unknown; vendored HLS dominates.

## Changes and preservation

- **Desk paper:** keep the opening 1950 photograph eager. Hidden timeline frames acquire their original URLs on pointer/focus/input interaction; the animation waits for decoding so it does not crossfade through unloaded images. All existing image boxes retain dimensions; the film fallback now has 1080 × 1920 dimensions and async decoding. The film keeps controls and its 9:16 box, uses `preload=none`, and loads its original poster near the viewport. Other images decode asynchronously. A noscript background retains the same poster when scripting is disabled.
- **Certificates:** first certificate stays eager. The four later images use native lazy loading, all five decode asynchronously, and all retain 1600 × 900 dimensions. Coin data, addresses, certificate drawing logic, and copy are unchanged.
- **Pools and breakroom:** the same seven IBM Plex fonts in lossless WOFF2 containers, with full glyph coverage, hinting and variable axes retained. No subsetting, family/weight changes or fallback changes. CSS URLs only; no pool, wallet, coin, key or money logic changed. Original TTFs remain available to other pages, but these stylesheets no longer request them.
- **Observatory:** Broadcast's original poster and vendored HLS script load when Broadcast opens, including `?scene=broadcast`. Native HLS phones do not need the fallback script. Loading is shared between concurrent tab openings and may retry after a network error. No payroll, key or transaction logic changed.
- **Derby, wall walk, build, hum and album:** a local subset of the existing Three.js library exports the same 37 APIs these scenes use. Only import paths change in the five consumers; rendering, music and scene logic stay intact. Each cold page saves 142,625 bytes including its five extra import-path characters. The original library stays for other consumers. The tradeoff is an additional vendored file and a separate cache entry on cross-page navigation.

No existing picture or film was recompressed, replaced or edited. The font containers and JS subset are the only new binary/library payloads.

## Reproduction and regression guard

`node scripts/page-weight.mjs > /tmp/page-weight.json` enumerates every page and emits its resource inventory, missing local references and known external references. Re-run at the base commit for the before figures; the stored CSV records both revisions. The scanner is intentionally dependency-free and runs inside `npm test`.

The **one new test** checks every current page against its 2026-12-26 budget plus 5% headroom, with a 4,096-byte minimum and 32,768-byte maximum allowance. New pages get 250,000 bytes. This accommodates minor text/code edits while rejecting an accidental large eager asset or library. It catches source-budget growth, not every possible runtime request: dynamic URLs still require browser review. Removing a lazy attribute or increasing an existing dependency's file size is counted on the next run. Budgets should only be updated after reviewing the resource diff.

To rebuild the JS subset: `node scripts/build-three-used.mjs` (esbuild 0.28.2, pinned by the script). To rebuild fonts: install `fonttools==4.60.2 brotli==1.2.1` in a temporary virtualenv and run `scripts/pack-page-fonts.py`. The original library license is retained; original font licenses and attribution are unchanged.

Validation:

- `npm test`: 866 tests; 863 passed, 3 skipped, 0 failed.
- Negative control: temporarily adding the 401,227-byte film poster as an eager image to `/hum/` fails the budget test; restoring the page passes.
- All 37 exported API types exist in both Three.js files. Box, circle, cylinder, plane and torus vertex attributes and index buffers match exactly between original and subset.
- All seven font pairs have identical glyph order, horizontal metrics, character maps, names, shaping tables, and variation tables.
- Browser rendering/scrolling and live network behavior remain unverified because Chromium could not start. The PR is left in draft for that review; it is not merged.
