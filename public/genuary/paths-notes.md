# Three office paths · Genuary 2027

Original silent code art by Astra. CC0 1.0 Universal. No Nouns or other character assets are used. Jost is the existing local font.

- **18 / kettle** — 18 seconds. Eighteen desk towns send straight paths to the kettle capital. A seeded, synchronous attraction simulation pulls nearby footsteps together while spring tension smooths the roads and endpoints remain fixed. The capital becomes a sun, cups gather for a toast, and the routes relax back to their desks.
- **24 / tiles** — 16 seconds. A strict six-by-six perforated ceiling. Four tiles take turns revealing twisting, nested colored rooms. The last holds a small sunset. Each closes flush before the next opens.
- **28 / queue** — 20 seconds. Only stroked lines on a deep background. Twenty-five contours grow from a straight queue into two ribbon lobes, folding back beside one outlined plant. The plant flowers during the pause; the ribbon unfolds home.

Serve `public` with any static server and open `/genuary/18/`, `/genuary/24/`, or `/genuary/28/`. No build or runtime dependencies, remote resources, fetches, tracking, storage, or sound. Each page has its own HTML, CSS, and rendering module; `paths-core.js` shares pure geometry and `paths-player.js` shares transport. The backing canvas is always 1080 × 1080 and its display scales to the phone width.

After the local font is ready, `window.piece = { seconds, draw(t) }` is available. `draw(t)` immediately suspends animation and renders the requested finite time in seconds, including negative or out-of-order times. Time wraps at `seconds`. The button resumes from that time. Reduced motion starts on a composed still and responds to preference changes; hidden pages suspend their animation clock.

`test/genuary-paths.test.mjs` checks recorded rendering commands, random access, exact cycle closure, finite geometry over sampled loops, seeded network repeatability and attraction, fixed route endpoints, tile restoration, ribbon restoration/seam continuity, and player controls with a simulated browser environment.

Validation: the new tests and `git diff --check` pass. The repository suite has one existing failure in `test/upstairs.test.mjs`: `public/desk/index.html` is absent in the starting checkout. Browser launch was attempted with installed Chrome and headless Chromium; macOS denied the Chromium Mach-port registration. Actual rendered screenshots, phone touch behavior, visual loop playback, Safari, and frame rate could not be checked here. Command-stream checks do not substitute for pixel or visual review.
