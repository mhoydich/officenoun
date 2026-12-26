# somebody’s in

A small front door for Office Noun. Original HTML, CSS, and JavaScript, CC0.

The lovely idea: the building listens to how you ring. Its three openings take turns answering, with one whole resident and one place to go. The cream front, shallow roof, side wall, and front step are CSS geometry: no WebGL, renderer download, build, network service, or storage. Jost and the existing Office Noun renderer and traits are local.

24 everyday answers, four rhythm answers, and one rare visitor use unique days 11–39. Ordinary replies come from a bag, preferring a different head. The rare visitor has a 2.5% chance on ordinary rings, never twice in a row. Repeating the same special ring gets somebody else. A reply waits 700 ms after release so taps can form a phrase.

- polite double: two short presses, with an 80–500 ms gap
- long hold: at least 1.4 seconds
- rhythm: three evenly spaced taps, with 100–600 ms gaps within 120 ms of each other
- secret phrase: short, short, then 600–1399 ms; gaps 80–650 ms

Pointer, space, enter, and assistive button activation use the same interaction. Canceled presses and hidden tabs discard unfinished phrases. The visitor’s local hour selects morning (6–10), afternoon (11–16), evening (17–19), or night. The clock refreshes each minute and when returning to the tab. Reduced motion disables the reveal animation. Without JavaScript the static destinations remain available.

## Checks

`node --test test/hello.test.mjs` checks all pure logic, all answer and static link destinations, 29 distinct generated Nouns, exact isolated coin text, and a 150,000-byte budget including both fonts and all first-load scripts. The complete initial asset set is approximately 61 KB uncompressed. There is no later 3D payload.

`/desk/` is an existing generated route: its template and renderer are checked in the link test. It is not present in a fresh public directory until the normal site build runs.

Critic pass: moved the bell before the reply on phones; removed slogan-like placeholder copy; corrected misleading destination names (the bench is a benchmark, the paper page is research); gave the shutter a short opening motion that finishes before the whole Noun appears; preserved the remaining answer bag when its last head matches the previous one.

Browser verification was attempted using local Playwright/Chromium, including an elevated retry. Both launches failed with macOS `MachPortRendezvousServer: Permission denied`. Visual layout, real touch, screen-reader announcements, and clipboard behavior therefore remain unverified. The source includes 320 px/390 px layouts, keyboard handling, clipboard-denied selection fallback, and reduced-motion rules, but these are not substitutes for a browser review.

Full-suite result: the first `npm test` run reported 752 passing, 2 skipped, and the existing upstairs test failing because generated `public/desk/index.html` was absent. Temporarily rendering that page with the existing `renderDeskPage` and site configuration, then rerunning `npm test`, yielded 753 passing, 2 skipped, 0 failures. The generated file was removed immediately afterward; no existing page was changed. An additional answer-bag regression test subsequently passed with all eight hello tests. `git diff --check` passed.
