# the useful drawer

Ten local tools. Open `/useful/` on a static server. Astra wrote the tools and their tests. The drawer was redrawn after: it's open when you get there, and each tool is an object lying in it. Plain HTML, CSS and JavaScript modules, no build step, runtime packages, uploads or third-party requests. Original drawer, code and typography layout: CC0. Local Jost font uses its existing repository license.

Every tool is a plain link, and all native controls work by keyboard. Hashes choose tools, never store entered text. After the first successful visit on HTTPS or localhost, the scoped service worker caches this page and its local assets for offline reloads. The one-line task uses guarded localStorage; everything else is memory only. Browser storage can be cleared or evicted.

Bill amounts are decimal amounts converted to integer cents. Integer shares use largest remainders, with ties in list order. Tip is an amount, not a percentage. The timer uses a wall-clock deadline so sleeping tabs catch up when resumed; it makes no notification or sound. Changing the system clock affects it. Time comparisons use an explicit UTC date and 15-minute slider, with Intl providing local dates and daylight saving rules. Mint marks 09:00–16:59, not a promise about someone's working hours.

Images are decoded and redrawn into a fresh JPEG, so source metadata is not copied. Transparency becomes cream. Input limit: 30 MB / 40 megapixels. A file already compressed well can become larger; the actual sizes are always shown. Browser decoding may still use substantial memory. The picker uses rejection sampling over browser random values, with exact duplicate lines removed. Word counting uses Intl.Segmenter; reading time assumes 200 words/minute and rounds up.

The handwritten QR encoder emits version 3-L, mask 0, with UTF-8 ECI and one Reed–Solomon block. Limit: 51 UTF-8 bytes. It intentionally has no remote shortening. The test-only jsQR dependency independently decodes rasterized output, including Unicode and maximum-length messages. It is never shipped to the browser.

Run `npm test` and `git diff --check`. See the pull request for actual checks and limitations.

## validation for this change

- All ten new Node tests pass, including 900 proportional split cases and 55 QR payloads independently decoded by jsQR.
- Full `npm test`: 758 tests, 755 pass, 2 skipped, 1 unrelated failure: the upstairs test expects `public/desk/index.html`, which is absent in the checkout's original HEAD.
- JavaScript syntax checks and `git diff --check` pass.
- Browser verification was attempted with installed Chrome and Chromium. Both fail to launch on this machine, including elevated attempts; Chromium reports a macOS MachPort registration permission failure. Phone/desktop appearance, touch, screen-reader output, service-worker offline reloads, actual image metadata removal/orientation, downloads and camera scanning remain unverified in a browser. QR raster decoding and resize geometry are verified in Node.
- Critic pass fixed keyboard focus when returning to the drawer and stale timer values after invalid input. No other pages changed.
