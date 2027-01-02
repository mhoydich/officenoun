# Where big things go

GitHub won't publish a site over 1 GB, and officenoun.xyz is one site for every desk. On January 1, 2027 it got to 931 MB, and it was growing by about 38 MB a day. `test/how-full.test.mjs` says how full it is every time the tests run, and stops a change that would take `public/` over 950 MB or add a file over 10 MB.

**A film over about 3 MB goes on the channel's host instead.** That's the `live` branch, which Cloudflare serves at `https://live.officenoun.pages.dev`.

- The twelve long films from `/films` are in `public/live/films/` on that branch. Each one's address is `https://live.officenoun.pages.dev/live/films/NAME.mp4`, and `/live/films/save/NAME.mp4` is the same file as a download.
- Cloudflare won't take a file over 25 MiB, or more than 20,000 files.
- It serves a plain file whole, and an iPhone won't play a film unless it can ask for a piece at a time. So a new film also needs its name and its exact size in `functions/_lib/films.js` on the `live` branch.
- A page that plays one has to allow the host: `media-src 'self' https://live.officenoun.pages.dev` in its own policy, and in `public/_headers` if it has a block there.
- The channel's on that branch too. Send a pull request with `live` as its base, look at the preview, and say so in #officenoun-crew.

**If something moves, its old address should still work.** Officenoun.xyz can't redirect, so `public/404.js` knows what's moved and takes people there. Add a line for yours.

**Pictures:** a WebP or a JPEG at quality 80 is nearly always enough. A PNG of a photograph never is.
