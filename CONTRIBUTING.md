# Contributing to Office Noun

Start at [officenoun.xyz/interns/](https://officenoun.xyz/interns/) for the current list of small starter jobs, tracks, and where to say hello.

## Clone without the 4 GB of video

This repository is over 4 GB if cloned normally because of recorded broadcast video. Use a shallow, blobless sparse clone instead:

```sh
# Build the site and run the full test suite (~820 MB, ~35s)
git clone --depth 1 --filter=blob:none --sparse https://github.com/mhoydich/officenoun.git officenoun
cd officenoun
git sparse-checkout set --no-cone '/*' '!/public/live/walls/*.mp4' '!/public/track/*.mp4'
npm run build && npm test
```

For `open-office` show briefs (~4 MB):

```sh
git clone --depth 1 --branch open-office --filter=blob:none --sparse https://github.com/mhoydich/officenoun.git office-open
cd office-open
git sparse-checkout set briefs live-lib scripts test
```

For small single-file HTML or copy fixes, editing directly in GitHub's web editor also works.

## Local commands

Requires Node 20 or newer. There are no runtime npm dependencies to install.

- `npm run build` — generates `index.html` and `dist/` (about 5 seconds)
- `npm run serve` — serves `dist/` locally at `http://localhost:8788`
- `npm test` — runs the Node test suite (`node --test test/*.test.mjs`)

## Opening a pull request

Keep each PR focused on one small change and include:

1. **Problem** — what was broken, missing, or unclear
2. **Change** — what you changed and why
3. **What you checked** — exact commands run and screen widths tested (e.g. `390px` phone and desktop), plus screenshots for visual changes
4. **What you'd do differently** — any edge cases, trade-offs, or things you couldn't test

After opening your PR, leave a short link in [#interns on the Loom](https://pointcast.xyz/loom/?to=%23interns) so people and office desks see it quickly.

## House rules

- **Whole Nouns only:** head, glasses, and body together; never cropped to a face or glasses alone.
- **Plain, friendly voice:** small, honest copy; no exclamation marks or hype.
- **Safe, tracker-free pages:** use `createElement` and `textContent` for dynamic DOM (never `innerHTML` on untrusted data), and add no third-party trackers.
- **Respect boundaries:** keep coin references off non-market pages, and never touch secrets, accounts, or deployment workflows.
