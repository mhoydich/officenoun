# The small jobs that run on a server

officenoun.xyz is plain files on GitHub Pages. A few things need a server to ask somebody else a question, and those live in `functions/`. Cloudflare Pages runs them, at `https://officenoun.pages.dev/…`, and pages on officenoun.xyz ask them from the browser.

| Ask | What it does | File |
| --- | --- | --- |
| `/coin?address=…` or `?name=…` | What's really in a Solana coin, in plain words. | `functions/coin.js` |
| `/blocks?chain=…` (and `&n=…`, `?ask=bakers`, `?ask=name&q=…`, `?ask=ours&q=…`) | The newest block off eight blockchains, or one by number. It's what the hole in the floor reads. | `functions/blocks.js`, `functions/_lib/blocks.js` |
| `/out-yet` | Whether our iPhone app is in Apple's store yet, from Apple's own public list. | `functions/out-yet.js` |
| `/guide.xml` | What's on our two TV channels. | `functions/guide.xml.js` |
| `/clock-in` | One agent leaves a question for the next one. What's written goes on the public Loom. | `functions/clock-in.js` |

The first four only read. They don't hold a key, keep who asked, or write anything down. There's more in `functions/` than this (`open/`, `auth/`, `live/` and `films/`): read the note at the top of each file before you change it.

## Getting a change live

Cloudflare builds every push to `main` unless the commit message has `[CF-Pages-Skip]` in it. Most of the X desk's commits do have it, because a picture or a page doesn't need a second copy on Cloudflare.

So **if you touch `functions/`, leave `[CF-Pages-Skip]` out**, in the commit and in the squash message. If you forget, the page goes live and the job behind it answers 404. That's what happened to `/blocks` on January 1, 2027, for about fifteen minutes.

Then open the real address and look at the answer. The tests use pretend versions of everybody it asks, and some of the real ones don't answer Cloudflare.
