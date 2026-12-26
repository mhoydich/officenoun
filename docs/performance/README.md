# speed pass · december 25, 2026

The idea: send pixels at the size they are used, and give a quiet scene no animation clock.

## Measurement boundaries

All **685 HTML files** under public are inventoried in `speed-static-before.json` and `speed-static-after.json`: transitive local bytes and request count, eight largest images (bytes and intrinsic dimensions), font-face declarations, parser-blocking scripts, animation-frame call sites with visibility/still guard hints, missing resources, and external dependencies. These are **static measurements, not browser network traces**. Lazy images and literal dynamic imports are included; runtime-generated URLs and service-worker precaching are not. Parser blocking is not proof a script delayed first paint. Guard flags are hints, not measured CPU use. No external resources were fetched for the audit.

Chrome and a separately installed headless Chromium both failed to launch, including with escalation, with macOS `bootstrap_check_in ... Permission denied (1100)`. Consequently rendered dimensions, first-paint timings, real hidden-tab CPU, screenshots, keyboard/touch interactions and offline browser transitions remain **unchecked**. `scripts/speed-audit.mjs` is provided for a browser-capable environment; no runtime results are fabricated. Its synthetic visibility sample is explicitly not a real background-tab benchmark.

## Ten changes

Eight image resources, plus two behavior-preserving infrastructure changes. This is a constrained selection of large, inspectable wins, **not a demonstrated global top ten**: live browser measurements remain necessary to finish that ranking. Large video resources, generated galleries, excluded financial functionality and punched were left alone.

1. `/wet-paint/5-nine-to-five.webp`: 893,082 → 192,568 bytes at 768 pixels wide.
2. `/wet-paint/7-petty-cash.webp`: 807,542 → 210,026 bytes at 768 pixels wide.
3. `/wet-paint/6-refill.webp`: 795,722 → 189,458 bytes at 768 pixels wide.
4. `/wet-paint/8-on-hold.webp`: 741,150 → 171,020 bytes at 768 pixels wide.
5. `/genuary/calendar.jpg`: 557,530 → 148,434 bytes at 768 pixels wide.
6. `/manual/p8.jpg`: 175,908 → 83,920 bytes at 768 pixels wide.
7. `/manual/p9.jpg`: 166,657 → 75,084 bytes at 768 pixels wide.
8. `/manual/p2.jpg`: 163,173 → 65,288 bytes at 768 pixels wide.
9. `/build/`: one cancellable animation scheduler. Hidden, offscreen, paused and initially reduced-motion scenes schedule no continuing frames. Resume resets the elapsed-time baseline; editing, orbit, resize and export still draw directly.
10. `/stamps/`: explicitly revalidate online responses, retain cache writes with `waitUntil`, match exact offline asset URLs, restrict HTML fallback to shell navigations, and expire only this app's old caches. Existing font fallback handling is retained; no third-party dependency is added.

## Page bytes

Estimated full-page local payload at **390 CSS pixels, DPR 2**, including below-fold images. Computed from static inventory, substituting the 768-wide candidate for the three manual images; other changed images already use 768-wide fallback sources. The actual browser can choose another candidate according to density, cache and network policy. Originals remain candidates for larger displays, and every existing original link is preserved. Requests count unique static local resources, not network attempts. Bytes are uncompressed file sizes.

| page | before bytes | after bytes | saved bytes | local resources |
| --- | ---: | ---: | ---: | ---: |
| `/wet-paint/` | 4,012,836 | 1,539,173 | +2,473,663 | 11 → 11 |
| `/genuary/` | 591,302 | 182,362 | +408,940 | 6 → 6 |
| `/manual/` | 1,375,690 | 1,095,012 | +280,678 | 14 → 14 |
| `/build/` | 736,480 | 737,253 | -773 | 9 → 10 |
| `/stamps/` | 208,164 | 208,164 | +0 | 2 → 2 |

The stamp worker itself grows from 920 to 1636 bytes, outside the static HTML dependency totals. The build scheduler adds a small module request to eliminate continuing idle callbacks.

Image recipe: Sharp resize without enlargement, WebP quality 92 / effort 6; 768/1200-wide wet-paint and calendar siblings, 480/768-wide manual siblings. Original bytes, HTML dimensions, alt text, layout, controls, download links and lazy-loading attributes stay intact. `speed-images.json` records every variant. Original intrinsic image dimensions are measured with Sharp; displayed sizes used in `sizes` follow the existing CSS, not browser observations. Existing page typography was preserved, including existing external font references.

## Checks and critic pass

- New unit tests cover scheduler deduplication, cancellation, stop during rendering, clamped elapsed time, resume, reference parsing, URL resolution, worker cache isolation, revalidation, offline exact-query matching and missing-asset handling, plus original image links and dimensions.
- Updated the existing manual accessibility test to accept sibling previews while keeping its original-file and alt-text checks.
- Focused tests: **17 passed** (`speed`, `manual`, `build`).
- `npm test`: **823 passed, 2 failed, 3 skipped** (828 total). Both failures (`hello` and `upstairs`) require missing `public/desk/index.html`; `git cat-file -e HEAD:public/desk/index.html` confirms it is absent from the starting commit. Those pages/tests were not changed.
- `git diff --check`: passed.
- Critic pass corrected responsive sizes to account for the existing clamped page padding, retained original high-density candidates, and ensured the worker clones responses before awaiting cache access. Visually inspected the 768-wide manual mark and nine-to-five preview files: text and full composition remain present. This is not a browser layout or pixel-diff check.
- No changes to data/, .github/, public/punched, wallet/payment code, or original image bytes. No repository files deleted.

## Reproduce

Static inventory (no install):

```sh
node scripts/speed-inventory.mjs /tmp/speed-inventory.json
node --test test/speed.test.mjs test/manual.test.mjs test/build.test.mjs
npm test
git diff --check
```

Browser audit in an environment that permits Chromium (Playwright is optional audit tooling, not a site dependency): serve public on port 8799, install Playwright outside the checkout, install its Chromium, then set `SPEED_PLAYWRIGHT` to its absolute index.mjs path and run `node scripts/speed-audit.mjs /tmp/speed-browser.json`. `SPEED_FILTER` can select changed pages. Test 390-wide and desktop views, high-density selection, keyboard controls, paused edit/export, hidden/resume, and online/offline worker upgrades before relying on visual parity. No site build step was added.
