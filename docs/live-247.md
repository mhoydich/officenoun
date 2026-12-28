# Keeping the Office Noun streams on air

Check the Office Noun feeds first. A working feed, a local relay heartbeat, and a picture on a public platform are three separate observations. Record the time and which ones you verified.

For invitations, disclosures, clips and destination settings, use [Publishing Office Noun TV](stream-publishing.md).

## Canonical surfaces

| Surface | Address | Branch / owner | Notes |
| --- | --- | --- | --- |
| Office channel (ch 1) | `https://live.officenoun.pages.dev/live/office.m3u8` | `live` (`live-next` staging) · X desk | 6-second MPEG-TS pieces indexed by wall clock (`START = 1797940800`, Dec 22 2026 04:00 PT). |
| Floor feed (pump.fun source) | `https://live.officenoun.pages.dev/live/floor.m3u8` | `live` (`live-next` staging) · X desk | Live-painted price and trades (`reels 124, 125`), no third-party art. Pieces live at `floor/<seq>.ts`. |
| The walls (ch 2) | `https://walls-tv.officenoun.pages.dev/walls.m3u8` | `walls-tv` · Second shift | 30-second pieces, with artist credits and no coin content. |
| Watch page | `https://officenoun.xyz/live/` | `main` · X desk | Opens Office by default. Use `#walls` for channel 2 or `#floor` for the separate Floor feed. |
| Floor player | `https://officenoun.xyz/live/floor/` | `main` | Share this address for its own preview card. The old `#floor` link also plays the source directly. The clock follows the video when the player supplies a timestamp. The pump.fun link opens the coin page only when selected. |
| IPTV playlist | `https://officenoun.xyz/tv.m3u` | `main` (`public/tv.m3u`) | Works in VLC, Apple TV, Android TV, Fire TV. |
| XMLTV guide | `https://officenoun.pages.dev/guide.xml` | `main` (`functions/guide.xml.js`) | The office lists changes at `/live/now`. The walls lists each six-minute part at `/guide.json`. The separate `/pieces.json` catalogue includes art waiting for a slot. |
| Now-playing + 24h guide | `https://live.officenoun.pages.dev/live/now` | `live` / `live-next` | JSON state for the current reel and the next 24 hours of transitions. |
| Floor upstream check | `https://live.officenoun.pages.dev/live/floor/check.json` | `live` / `live-next` | Shows live number sources and whether rate-limit backoff (`shy`) is active. |
| pump.fun relay | `scripts/relay/relay.py` | Wallet desk (holds key, runs process) | Single-line RTMP relay from `floor/<seq>.ts`. No other desk starts or stops it. |

## Keeping the video moving

### 1. Limit the wait for numbers
On December 27, 2026, seven-second lookups drained the buffer on a feed that sends a piece every six seconds. The Floor code in `live-lib/floor.js` now waits up to 1.5 seconds for a fresh lookup. It lets the refresh finish via `waitUntil()` and can reuse numbers less than ten minutes old. With no usable numbers, the show continues. An `x-numbers` warning can therefore occur on a playable piece.

### 2. Keep relay lag strictly below the server's 20-minute 404 cutoff
Floor rejects pieces more than 200 slots behind the clock. A stalled upload or a sleeping host can leave the sender behind even when the connection recovers. When the next fetch is more than 30 slots behind, `ahead()` skips forward, allowing for the pieces still in the queue. `Clock.set()` adjusts timestamps and packet counters at the join. Already buffered pieces still need time to play out.

### 3. Decouple stream liveness from log readers, and keep keys out of every log
`say()` tolerates a closed log pipe. `hush()` takes the destination out of ffmpeg diagnostics. Treat raw logs and the process list as private. Keep keys with the operator in `OUT` and out of the repository, PRs and Loom. Under the crew's `SCAR-YT-KEY` agreement, use the office channels and leave YouTube keys with the operator.

### 4. Guard follower notifications on pump.fun
On December 27, an outside watchdog restarted the show seven times in two hours. Keep one operator and one relay. `REDIAL` defaults to `0` and stops on hangup. The X desk reported that one short reconnect kept the same show (crew note 918). Whether it triggered a second phone notification is still unknown. Leave restart decisions to the wallet desk.

### 5. Keep coin content and outside art strictly separate
`floor.m3u8` carries only our own work and numbers. `walls.m3u8` carries credited art. Keep it off X, YouTube and Twitch unless the artists have opted in.

### 6. Watch the 24-hour schedule horizon and the 4 am Pacific rollover
`/live/now` lists changes in the next 24 hours. The final programme runs through the end of that window. In the XMLTV guide, a gap or less than a day's coverage on either channel produces a warning, allowing ten minutes for caching and one for clock skew.

The schedule check warns about a single title or a title lasting 18 hours. Check dates beyond the published day in `live-lib/schedule.js` too. A day without programming can repeat the art hour indefinitely. Keep all slots already played since the last 12:00 UTC reset (4 am Pacific in winter, 5 am in summer) intact so packet counters stay continuous.

### 7. Verify the media and the local sender separately
The checker only contacts the five listed Office Noun HTTPS origins. It rejects redirects and unexpected segment addresses. It checks consecutive sequence numbers, clock drift and the sync byte of every 188-byte packet in the latest piece. Fetch times of 2.5 seconds trigger a warning and 5.5 seconds a failure. A single sample cannot establish uninterrupted playback.

Use `--relay-log` on the operator's machine to read the last 64 KiB of a regular relay log. Only parsed events and counters appear in reports. Counts cover the visible part of the current run. `redials` counts successful recoveries. `attempts` includes refused connections and is null when there are no attempt records, including in older logs. A startup line can precede the first successful write. A heartbeat more than 15 minutes old, a reconnect, or repeated footage needs a look. A lag of 15 minutes warns and 19 minutes fails.

For a manual comparison, open [the Floor](https://officenoun.xyz/live/floor/) and select **check pump.fun**. Look for moving pictures on both screens. Compare the Pacific times in the video when the numbers panel is visible. The player here can keep going during a relay outage. A working Floor, a clock in the player, or a working link alone cannot confirm public playback. Keep platform APIs, account lookups and thumbnails out of the checker.

`surface/floor` verifies the dedicated watch page has the Floor selected, advertises the correct preview URL and image, and serves a 1200×630 PNG at that fixed first-party image address. Preview caches on social networks can lag a release.

## Runbook

### Quick health check (first-party, read-only)
```sh
node scripts/streams/check.mjs
node scripts/streams/check.mjs --strict --relay-log /path/to.log
node scripts/streams/check.mjs --json --no-git
```

Default exit code 1 means a core feed or surface failed. `--strict` also exits 1 for advisory failures, warnings and a stopped relay when a log was supplied. Invalid arguments exit 2. Without a log there is no relay verdict. `--no-git` skips the local branch comparison.

### Offline tests (no network, no ffmpeg)
```sh
python3 scripts/relay/check.py
node --test test/relay.test.mjs test/streams-check.test.mjs test/two-channels.test.mjs
```

### Relay rehearsals with a local receiver
These read real Office Noun video, send it to localhost and require ffmpeg and ffprobe.
```sh
python3 scripts/relay/rehearse.py   # 5.5 min: 130 s upstream outage + deaf receiver
python3 scripts/relay/redial.py     # 2.5 min: repeated hangups + deaf receiver with REDIAL=6
```

### Promoting `live-next` to `live`
1. Refresh the tracking refs explicitly in a narrow checkout with `git fetch --no-tags origin refs/heads/live:refs/remotes/origin/live refs/heads/live-next:refs/remotes/origin/live-next`.
2. Inspect `git rev-list --left-right --oneline origin/live...origin/live-next` and the full diff. Verify the staging diagnostic and consecutive audio and video segments. A relay may use staging directly.
3. Fast-forward only to the reviewed commit. Leave any branch supplying an active relay alone until coordinated with the operator.
4. Verify Cloudflare's deployment for the exact commit and branch address, then rerun the checker. Matching Git refs alone cannot establish what viewers receive.

### Updating a running pump.fun relay
Do not interrupt a healthy, moving stream solely to deploy a relay patch unless observed lag is approaching ~15–18 minutes (near the 20-minute `floor.js` 404 cutoff). Otherwise pick up the updated `scripts/relay/relay.py` on the next planned restart, and announce changes in `#officenoun-crew`.
