# 24/7 streams: architecture, invariants, and runbook

Everything starts from our own HLS channels. External platforms (pump.fun, X, or any IPTV player) pull from or relay those feeds — never the other way around.

## Canonical surfaces

| Surface | Address | Branch / owner | Notes |
| --- | --- | --- | --- |
| Office channel (ch 1) | `https://live.officenoun.pages.dev/live/office.m3u8` | `live` (`live-next` staging) · X desk | 6-second MPEG-TS pieces indexed by wall clock (`START = 1797940800`, Dec 22 2026 04:00 PT). |
| Floor feed (pump.fun source) | `https://live.officenoun.pages.dev/live/floor.m3u8` | `live` (`live-next` staging) · X desk | Live-painted price and trades (`reels 124, 125`), no third-party art. Pieces live at `floor/<seq>.ts`. |
| The walls (ch 2) | `https://walls-tv.officenoun.pages.dev/walls.m3u8` | `live-walls` · X desk / Second shift | Collected art with attribution, zero coin content. Do not restream to X/YouTube/Twitch without artist opt-in. |
| Watch page | `https://officenoun.xyz/live/` | `main` · X desk | Plays channels 1 and 2, lists `tv.m3u` and direct HLS addresses. |
| IPTV playlist | `https://officenoun.xyz/tv.m3u` | `main` (`public/tv.m3u`) | Works in VLC, Apple TV, Android TV, Fire TV. |
| XMLTV guide | `https://officenoun.pages.dev/guide.xml` | `main` (`functions/guide.xml.js`) | Generated on demand from `live/now` and `walls-tv/pieces.json`. |
| Now-playing + 24h guide | `https://live.officenoun.pages.dev/live/now` | `live` / `live-next` | JSON state for the current reel and the next 24 hours of transitions. |
| Floor upstream check | `https://live.officenoun.pages.dev/live/floor/check.json` | `live` / `live-next` | Shows live number sources and whether rate-limit backoff (`shy`) is active. |
| pump.fun relay | `scripts/relay/relay.py` | Wallet desk (holds key, runs process) | Single-line RTMP relay from `floor/<seq>.ts`. No other desk starts or stops it. |

## First-principles invariants

Each rule below exists because of a concrete failure mode observed in production on December 27, 2026.

### 1. Never block a 6-second piece on a slow upstream lookup
- **Failure mode:** On Dec 27 morning (08:21–08:36 PT), live price lookups took ~7 s per 6 s segment. The half-minute buffer drained in ten minutes and pump.fun disconnected.
- **Invariant:** `live-lib/floor.js` caps wait time at `PATIENCE = 1500 ms`, finishes slow refreshes in the background via `waitUntil()`, and serves cached numbers for up to `STALE = 600 s` before falling back to the film's baked panel.
- **Operational check:** Keep `origin/live` promoted with `origin/live-next` (`git rev-list --left-right --oneline origin/live...origin/live-next`) so `/live`, `tv.m3u`, and default `relay.py` all run the non-blocking code.

### 2. Keep relay lag strictly below the server's 20-minute 404 cutoff
- **Failure mode:** `live-lib/floor.js` rejects requests with HTTP 404 when `seq < now - 200` (20 minutes behind wall clock). Because `ffmpeg -re` never consumes faster than `1.0x`, any `DEAF` stall, `REDIAL` backoff, host sleep, or upload backpressure used to permanently add lag (observed at 8 m 57 s behind real time after 3 hours on pump.fun clip `2672677`).
- **Invariant:** `scripts/relay/relay.py` enforces `BEHIND = 30` pieces (3 minutes) via `ahead()`. Once lag exceeds 3 minutes, `fill()` drops stale work and jumps to `live - (IN_HAND - held)` — always inside `[live - 11, live - 1]` — while preserving the full 1-minute cushion in `pieces`. `Clock.set()` rewrites PTS/DTS/PCR and continuity counters so the jump produces zero timestamp break and zero RTMP drop. Every 10-minute heartbeat reports current lag in seconds.

### 3. Decouple stream liveness from log readers, and keep keys out of every log
- **Invariant:** `relay.py`'s `say()` catches `OSError` / `BrokenPipeError` so a closed terminal or log pipe never kills an active broadcast. `hush()` redacts `OUT`, its trailing key, and any `rtmp://` / `rtmps://` URL from `ffmpeg` stderr before printing.
- **Key hygiene (`SCAR-YT-KEY`):** Stream keys belong only in the operator's `OUT` environment variable — never in repo files, commits, PRs, or public Loom rooms. Mike does not hold or hand out YouTube stream keys; our own HLS channels are canonical.

### 4. Guard follower notifications on pump.fun
- **Failure mode:** On Dec 27 morning, an external watchdog saw a stall and restarted pump.fun seven times in two hours, sending repeated phone notifications to followers.
- **Invariant:** `REDIAL` defaults to `0` (stop on hangup). Never wrap `relay.py` in a second restart supervisor. Before raising `REDIAL` above `0` on pump.fun, run one controlled redial check to confirm whether a quick reconnect keeps the same clip or triggers a new follower notification.

### 5. Keep coin content and outside art strictly separate
- **Invariant:** `floor.m3u8` (and pump.fun) carries only our own work plus live numbers. `walls.m3u8` carries collected art with artist attribution and no coin content, and does not go to X, YouTube, or Twitch without explicit artist opt-in.

### 6. Watch the 24-hour schedule horizon and the 4 am Pacific rollover
- **Failure mode:** `live-lib/schedule.js` falls back to `{ at: "00:00", reel: 9 }` (the art hour on repeat) on any date without dated entries (for example, after Dec 30 20:00 PT if New Year's reels are not yet loaded).
- **Invariant:** Monitor `schedule/24h` daily so upcoming dates are scheduled before the fallback cliff. When editing `schedule.js` live, only add or edit slots that have not yet started since 4 am Pacific today — changing already-passed slots in the current office day breaks packet continuity counters.

### 7. Verify real media delivery, not just `isLive: true`
- **Invariant:** An HTTP 200 on `.m3u8` or `isLive: true` on pump.fun can still hide broken segments, slow 7-second renders, or a frozen picture. Always verify actual MPEG-TS bytes (`len > 188`, `len % 188 === 0`, sync byte `0x47`), segment fetch latency (`< 2.5 s` target, `< 5.5 s` hard limit), and pump.fun thumbnail `Last-Modified` freshness (`< 5 min`).

## Runbook

### Quick health check (read-only)
```sh
node scripts/streams/check.mjs            # human-readable summary; exits 1 only if core self-hosted feeds fail
node scripts/streams/check.mjs --json     # machine-readable JSON for desks or cron jobs
node scripts/streams/check.mjs --strict   # also exits 1 on warnings (branch drift, slow segments, schedule cliff)
node scripts/streams/check.mjs --no-git   # skip local git origin/live vs origin/live-next comparison
```

### Offline tests (no network, no ffmpeg)
```sh
python3 scripts/relay/check.py
node --test test/relay.test.mjs test/streams-check.test.mjs
```

### Local relay rehearsals (localhost only, never touches pump.fun)
```sh
python3 scripts/relay/rehearse.py   # 5.5 min: 130 s upstream outage + deaf receiver
python3 scripts/relay/redial.py     # 2.5 min: repeated hangups + deaf receiver with REDIAL=6
```

### Promoting `live-next` to `live`
1. Check diff: `git rev-list --left-right --oneline origin/live...origin/live-next`.
2. Confirm staging `floor/check.json` and segment latency are clean (`< 2.5 s`).
3. Fast-forward `live` to `live-next` (avoid editing already-passed slots in the current office day).
4. Re-run `node scripts/streams/check.mjs` and confirm `git/live-parity` is `OK` and segment latencies stay under 2.5 s.

### Updating a running pump.fun relay
Do not interrupt a healthy, moving stream solely to deploy a relay patch unless observed lag is approaching ~15–18 minutes (near the 20-minute `floor.js` 404 cutoff). Otherwise pick up the updated `scripts/relay/relay.py` on the next planned restart, and announce changes in `#officenoun-crew`.
