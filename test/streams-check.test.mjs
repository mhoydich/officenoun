import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { guide } from "../functions/guide.xml.js";
import {
  CLOCK,
  ENDPOINTS,
  evaluateBranchParity,
  evaluateFloorNumbers,
  evaluateFloorWatch,
  evaluateHls,
  evaluateLiveSurface,
  evaluateRelayLog,
  evaluateSchedule,
  evaluateWallsPieces,
  formatReport,
  isOwnEndpoint,
  isValidMpegTs,
  parseM3u8,
  readRelayTail,
  runChecks,
} from "../scripts/streams/check.mjs";

function makeTs(packets = 10) {
  const buf = new Uint8Array(packets * 188);
  for (let i = 0; i < packets; i++) buf[i * 188] = 0x47;
  return buf;
}

function makePlaylist(prefix, firstSeq, count = 10, duration = 6) {
  const lines = ["#EXTM3U", "#EXT-X-VERSION:3", `#EXT-X-TARGETDURATION:${duration}`, `#EXT-X-MEDIA-SEQUENCE:${firstSeq}`];
  for (let s = firstSeq; s < firstSeq + count; s++) {
    lines.push(`#EXTINF:${duration.toFixed(3)},`, `${prefix}${s}.ts`);
  }
  return lines.join("\n") + "\n";
}

const liveHtml = [ENDPOINTS.officeHls, ENDPOINTS.wallsHls, ENDPOINTS.floorHls, '<button id="ch-floor">the floor</button>', ENDPOINTS.tvM3u].join(" ");
const tvText = `#EXTM3U x-tvg-url="${ENDPOINTS.guideXml}"\n${ENDPOINTS.officeHls}\n${ENDPOINTS.wallsHls}`;
function makeGuide(nowMs) {
  const start = nowMs - 60_000;
  const parts = Array.from({ length: 241 }, (_, i) => ({
    at: new Date(start + i * 360_000).toISOString(), part: i % 9 + 1, of: 9, by: ["artist"],
  }));
  return guide([{ at: parts[0].at, title: "show" }], parts, nowMs);
}

test("check.mjs contacts only Office Noun first-party HTTPS origins (never polls pump.fun or other external platforms)", async () => {
  for (const [name, url] of Object.entries(ENDPOINTS)) {
    assert.equal(isOwnEndpoint(url), true, `${name} must stay on an Office Noun origin: ${url}`);
  }
  assert.equal(isOwnEndpoint("https://livestream-api.pump.fun/livestream"), false);
  assert.equal(isOwnEndpoint("https://www.youtube.com/@officenoun"), false);
  assert.equal(isOwnEndpoint("https://decapi.me/twitch/id/officenoun"), false);
  assert.equal(isOwnEndpoint("http://officenoun.xyz/live/"), false);
  for (const host of ["officenoun.xyz.example.org", "other.officenoun.pages.dev", "user@officenoun.xyz", "officenoun.xyz:444"]) {
    assert.equal(isOwnEndpoint(`https://${host}/`), false);
  }

  const src = await readFile(new URL("../scripts/streams/check.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(src, /pump\.fun|youtube\.com|twitch\.tv|decapi\.me/i);
});

test("parseM3u8 and isValidMpegTs validate playlists and MPEG-TS packets", () => {
  const pl = parseM3u8(makePlaylist("floor/", 1000, 10), ENDPOINTS.floorHls);
  assert.equal(pl.valid, true);
  assert.equal(pl.mediaSequence, 1000);
  assert.equal(pl.targetDuration, 6);
  assert.equal(pl.segments.length, 10);
  assert.equal(pl.lastSegment, "https://live.officenoun.pages.dev/live/floor/1009.ts");
  assert.equal(pl.lastSeq, 1009);

  assert.equal(isValidMpegTs(makeTs(4)), true);
  assert.equal(isValidMpegTs(makeTs(1)), false);
  assert.equal(isValidMpegTs(new Uint8Array(300)), false);
  const bad = makeTs(4);
  bad[188] = 0x00;
  assert.equal(isValidMpegTs(bad), false);
  const live = makePlaylist("floor/", 1000);
  for (const broken of [
    live + "#EXT-X-ENDLIST\n",
    live + "#EXTINF:6.000,\n",
    live.replace("#EXTINF:6.000,\n", ""),
    live.replace("#EXTINF:6.000,", "#EXTINF:0,"),
    live.replace("#EXTINF:6.000,", "#EXTINF:6.000,\n#EXTINF:6.000,"),
    live.replace("#EXT-X-TARGETDURATION:6", "#EXT-X-TARGETDURATION:6\n#EXT-X-TARGETDURATION:6"),
    live.replace("1005.ts", "1009.ts"),
    live.replace("floor/1009.ts", "https://unrelated.example/1009.ts"),
    live.replace("floor/1000.ts", "//officenoun.xyz/foo/1000.ts"),
    live.replace("floor/1009.ts", "http://["),
    live.replace("floor/1009.ts", "floor/1009.ts?key=private"),
  ]) assert.equal(parseM3u8(broken, ENDPOINTS.floorHls).valid, false);
});

test("a redirect and an off-site segment never lead to a second request, even on an earlier row", async () => {
  const requests = [];
  const report = await runChecks({
    skipGit: true,
    fetchImpl: async (url, options) => {
      requests.push([url, options.redirect]);
      if (url === ENDPOINTS.officeHls) return Response.redirect("https://outside.example/show", 302);
      if (url === ENDPOINTS.floorHls) {
        return new Response(makePlaylist("floor/", 1000).replace("floor/1001.ts", "//outside.example/private-token/1001.ts"));
      }
      return new Response("", { status: 503 });
    },
  });
  assert.deepEqual(requests.map(([url]) => url).sort(), Object.values(ENDPOINTS).sort());
  assert.ok(requests.every(([, redirect]) => redirect === "error"));
  assert.equal(report.coreOk, false);
  assert.doesNotMatch(JSON.stringify(report), /outside\.example|private-token/);
});

test("the Walls stream uses its own 30-second clock and detects stale media", () => {
  const nowMs = (CLOCK.start + 1000 * CLOCK.wallsSeg + 4) * 1000;
  const probe = (seq) => evaluateHls({
    id: "hls/walls", playlistUrl: ENDPOINTS.wallsHls, playlistStatus: 200,
    playlistText: makePlaylist("walls/", seq, 10, 30), checkClock: true, nowMs,
    segStatus: 200, segBytes: makeTs(8), segMs: 150,
  });
  assert.equal(probe(991).status, "ok");
  assert.equal(probe(991).details.clockDriftPieces, 0);
  assert.equal(probe(989).status, "warn");
  assert.match(probe(989).summary, /60s/);
});

test("evaluateHls detects healthy feeds, slow blocking lookups, clock drift, film fallback, and bad TS", () => {
  const seqNow = 50000;
  const nowMs = (CLOCK.start + seqNow * CLOCK.seg + 2) * 1000;
  const goodPl = makePlaylist("floor/", seqNow - 10, 10);

  const ok = evaluateHls({
    id: "hls/floor",
    playlistUrl: ENDPOINTS.floorHls,
    playlistStatus: 200,
    playlistText: goodPl,
    segStatus: 200,
    segBytes: makeTs(20),
    segMs: 420,
    xNumbers: "live",
    checkClock: true,
    nowMs,
  });
  assert.equal(ok.status, "ok");
  assert.equal(ok.details.clockDriftPieces, 0);

  const slow = evaluateHls({
    id: "hls/floor",
    playlistUrl: ENDPOINTS.floorHls,
    playlistStatus: 200,
    playlistText: goodPl,
    segStatus: 200,
    segBytes: makeTs(20),
    segMs: 3700,
    xNumbers: "live",
    checkClock: true,
    nowMs,
  });
  assert.equal(slow.status, "warn");
  assert.match(slow.summary, /slow segment/);

  const stalled = evaluateHls({
    id: "hls/floor",
    playlistUrl: ENDPOINTS.floorHls,
    playlistStatus: 200,
    playlistText: goodPl,
    segStatus: 200,
    segBytes: makeTs(20),
    segMs: 6800,
    xNumbers: "from the film: too slow",
    checkClock: true,
    nowMs,
  });
  assert.equal(stalled.status, "fail");
  assert.match(stalled.summary, /from the film/);

  const drifted = evaluateHls({
    id: "hls/office",
    playlistUrl: ENDPOINTS.officeHls,
    playlistStatus: 200,
    playlistText: makePlaylist("s/", seqNow - 30, 10),
    segStatus: 200,
    segBytes: makeTs(10),
    segMs: 250,
    checkClock: true,
    nowMs,
  });
  assert.equal(drifted.status, "warn");
  assert.match(drifted.summary, /clock drift/);

  const corrupt = evaluateHls({
    id: "hls/walls",
    playlistUrl: ENDPOINTS.wallsHls,
    playlistStatus: 200,
    playlistText: makePlaylist("walls/", 10, 5, 30),
    segStatus: 200,
    segBytes: new Uint8Array(100),
    segMs: 120,
  });
  assert.equal(corrupt.status, "fail");
  assert.match(corrupt.summary, /invalid MPEG-TS/);
});

test("evaluateWallsPieces checks manifest length and artist attribution", () => {
  const pieces = Array.from({ length: 144 }, (_, i) => ({ slug: `p${i}`, by: `artist-${i}` }));
  const ok = evaluateWallsPieces({ status: 200, json: { pieces } });
  assert.equal(ok.status, "ok");
  assert.match(ok.summary, /144 pieces with artist credits/);

  const uncredited = evaluateWallsPieces({ status: 200, json: { pieces: [...pieces.slice(0, 15), { slug: "x", by: "" }] } });
  assert.equal(uncredited.status, "warn");
  assert.match(uncredited.summary, /missing artist credit/);

  assert.equal(evaluateWallsPieces({ status: 200, json: { pieces: [] } }).status, "fail");
});

test("evaluateSchedule catches monotone schedule cliffs and merges consecutive identical titles", () => {
  const nowMs = Date.parse("2026-12-30T21:00:00Z");
  const diverse = evaluateSchedule({
    status: 200,
    nowMs,
    json: {
      v: 124,
      title: "everything we've made, live",
      guide: [
        { at: "2026-12-30T21:00:00Z", local: "1:00 pm", title: "everything we've made, live" },
        { at: "2026-12-30T21:06:00Z", local: "1:06 pm", title: "the street with five doors" },
        { at: "2026-12-31T04:00:00Z", local: "8:00 pm", title: "the art hour" },
        { at: "2026-12-31T14:00:00Z", local: "6:00 am", title: "everything we've made, live" },
      ],
    },
  });
  assert.equal(diverse.status, "ok");

  const cliff = evaluateSchedule({
    status: 200,
    nowMs: Date.parse("2026-12-31T05:00:00Z"),
    json: {
      v: 9,
      title: "the art hour",
      guide: [{ at: "2026-12-31T04:00:00Z", local: "8:00 pm", title: "the art hour" }],
    },
  });
  assert.equal(cliff.status, "warn");
  assert.match(cliff.summary, /schedule cliff/);

  const mergedCliff = evaluateSchedule({
    status: 200,
    nowMs,
    json: {
      v: 38,
      title: "the fire",
      guide: [
        { at: "2026-12-30T21:00:00Z", local: "1:00 pm", title: "everything we've made, live" },
        { at: "2026-12-30T22:00:00Z", local: "2:00 pm", title: "the fire" },
        { at: "2026-12-31T06:00:00Z", local: "10:00 pm", title: "the fire" },
        { at: "2026-12-31T14:00:00Z", local: "6:00 am", title: "the fire" },
      ],
    },
  });
  assert.equal(mergedCliff.status, "warn");
  assert.ok(mergedCliff.details.longestHours >= 22);
});

test("evaluateRelayLog parses relay.py heartbeats, lag warnings, staleness, and clean stops", () => {
  const nowMs = (CLOCK.start + 84500 * CLOCK.seg + 72 + 120) * 1000;

  const healthy = evaluateRelayLog({
    path: "/tmp/relay.log",
    mtimeMs: nowMs - 120_000,
    nowMs,
    text: [
      "00:10:00 on air",
      "00:20:01 up 10 minutes, piece 84400 (66 s behind) and 10 in hand. slowest piece 1.2 s. 0 went round again",
      "00:25:00 fell 186 seconds behind - jumping from piece 84420 to 84450",
      "00:30:02 up 20 minutes, piece 84500 (72 s behind) and 10 in hand. slowest piece 1.4 s. 0 went round again",
    ].join("\n"),
  });
  assert.equal(healthy.status, "ok");
  assert.equal(healthy.details.heartbeat.lagSec, 72);
  assert.equal(healthy.details.heartbeatAgeSec, 120);
  assert.equal(healthy.details.jumps, 1);

  const legacyFormat = evaluateRelayLog({
    path: "/tmp/relay.log",
    mtimeMs: nowMs - 60_000,
    nowMs,
    text: "00:10:00 on air\n00:20:01 up 10 minutes, piece 84400 and 10 in hand. slowest piece 1.1 s. 0 went round again\n",
  });
  assert.equal(legacyFormat.status, "ok");
  assert.equal(legacyFormat.details.heartbeat.lagSec, null);

  const lagging = evaluateRelayLog({
    path: "/tmp/relay.log",
    mtimeMs: nowMs - 60_000,
    nowMs,
    text: "00:10:00 on air\n00:30:01 up 20 minutes, piece 84362 (960 s behind) and 10 in hand. slowest piece 1.8 s. 0 went round again\n",
  });
  assert.equal(lagging.status, "warn");
  assert.match(lagging.summary, /lag 960s/);

  const stale = evaluateRelayLog({
    path: "/tmp/relay.log",
    mtimeMs: nowMs - 1200_000,
    nowMs,
    text: "00:10:00 on air\n00:20:01 up 10 minutes, piece 84400 (66 s behind) and 10 in hand. slowest piece 1.1 s. 0 went round again\n",
  });
  assert.equal(stale.status, "warn");
  assert.match(stale.summary, /log stale/);

  const stopped = evaluateRelayLog({
    path: "/tmp/relay.log",
    mtimeMs: nowMs - 30_000,
    nowMs,
    text: "00:10:00 on air\n00:58:00 the other end stopped listening after 48 minutes. not dialing again.\n",
  });
  assert.equal(stopped.status, "off");
  assert.match(stopped.summary, /not dialing again/);
});

test("evaluateBranchParity, evaluateFloorNumbers, and evaluateLiveSurface", () => {
  assert.equal(evaluateBranchParity({ stdout: "" }).status, "ok");
  const behind = evaluateBranchParity({ stdout: ">77ed46d The show never waits for a number\n" });
  assert.equal(behind.status, "warn");
  assert.match(behind.summary, /live-next ahead by 1/);

  assert.equal(evaluateFloorNumbers({ status: 200, json: { state: { shy: false }, who: [{ ok: true }] } }).status, "ok");
  assert.equal(evaluateFloorNumbers({ status: 200, json: { state: { shy: true }, who: [{ ok: false }] } }).status, "warn");
  assert.equal(evaluateFloorNumbers({ status: 200, json: { state: null, who: [] } }).status, "warn");
  assert.equal(evaluateFloorNumbers({ status: 200, json: { state: {}, who: [{ status: 429 }] } }).status, "warn");

  const nowMs = Date.parse("2026-12-28T08:46:22Z");
  const input = { nowMs, liveStatus: 200, liveHtml, tvStatus: 200, tvText, guideStatus: 200, guideXml: makeGuide(nowMs) };
  const surface = evaluateLiveSurface(input);
  assert.deepEqual(surface.map((c) => c.status), ["ok", "ok", "ok"]);
  for (const ref of [ENDPOINTS.floorHls, 'id="ch-floor"']) {
    const [watch, list] = evaluateLiveSurface({ ...input, liveHtml: liveHtml.replace(ref, "") });
    assert.equal(watch.status, "warn");
    assert.equal(watch.details.hasFloor, false);
    assert.equal(list.status, "ok");
  }
  const shortGuide = input.guideXml.replace("20261229084622", "20261229040600");
  assert.match(evaluateLiveSurface({ ...input, guideXml: shortGuide })[2].summary, /incomplete 24h coverage for office/);
  assert.equal(evaluateLiveSurface({ ...input, nowMs: nowMs + 600_000 })[2].status, "ok");
  const gap = input.guideXml.replace(/<programme [^>]*channel="walls.officenoun">.*?<\/programme>/, "");
  assert.match(evaluateLiveSurface({ ...input, guideXml: gap })[2].summary, /incomplete 24h coverage for walls/);
  assert.equal(evaluateLiveSurface({ ...input, tvText: tvText.replace("live.officenoun.pages.dev", "example.org") })[1].status, "fail");
});

const floorHtml = `<meta property="og:url" content="${ENDPOINTS.floorPage}">
<meta property="og:image" content="${ENDPOINTS.floorCard}">
<button id="ch-floor" aria-pressed="true"></button><code>${ENDPOINTS.floorHls}</code>`;
const floorCard = await readFile(new URL("../public/live/floor-card.png", import.meta.url));

test("the watch link needs the Floor selected, canonical preview metadata and a complete card", () => {
  const page = { status: 200, bytes: Buffer.from(floorHtml) };
  const card = { status: 200, bytes: floorCard };
  assert.equal(evaluateFloorWatch(page, card).status, "ok");
  assert.equal(evaluateFloorWatch({ status: 404 }, card).status, "fail");
  for (const bytes of [Buffer.from("missing"), floorCard.subarray(0, 64), Buffer.from(floorHtml)]) {
    assert.equal(evaluateFloorWatch(page, { status: 200, bytes }).details.hasCard, false);
  }
  assert.equal(evaluateFloorWatch({ ...page, bytes: Buffer.from(liveHtml) }, card).details.hasPlayer, false);
  const wrongCard = Buffer.from(floorHtml.replace(ENDPOINTS.floorCard, "https://other.example/card.png"));
  assert.equal(evaluateFloorWatch({ ...page, bytes: wrongCard }, card).status, "warn");
});

test("runChecks runs full first-party suite offline with injected fetch, git, and relay log", async () => {
  const seqNow = 80000;
  const nowMs = (CLOCK.start + seqNow * CLOCK.seg + 1) * 1000;
  const tsBytes = makeTs(16);
  const fetchedUrls = [];

  const mockFetch = async (url, options) => {
    assert.equal(options.redirect, "error");
    fetchedUrls.push(url);
    const res = (status, body, headers = {}) => ({
      ok: status >= 200 && status < 300,
      status,
      headers: new Headers(headers),
      arrayBuffer: async () => (body instanceof Uint8Array ? body.buffer : new TextEncoder().encode(body).buffer),
    });
    if (url === ENDPOINTS.officeHls) return res(200, makePlaylist("s/", seqNow - 10, 10));
    if (url === ENDPOINTS.floorHls || url === ENDPOINTS.floorNextHls) return res(200, makePlaylist("floor/", seqNow - 10, 10));
    if (url === ENDPOINTS.wallsHls) return res(200, makePlaylist("walls/", seqNow / 5 - 9, 10, 30));
    if (url.endsWith(".ts")) return res(200, tsBytes, { "x-numbers": "live" });
    if (url === ENDPOINTS.wallsPieces) {
      return res(200, JSON.stringify({ pieces: Array.from({ length: 144 }, (_, i) => ({ slug: `p${i}`, by: `a${i}` })) }));
    }
    if (url === ENDPOINTS.livePage) return res(200, liveHtml);
    if (url === ENDPOINTS.floorPage) return res(200, floorHtml);
    if (url === ENDPOINTS.floorCard) return res(200, Uint8Array.from(floorCard));
    if (url === ENDPOINTS.tvM3u) return res(200, tvText);
    if (url === ENDPOINTS.guideXml) return res(200, makeGuide(nowMs));
    if (url === ENDPOINTS.liveNow) {
      return res(
        200,
        JSON.stringify({
          v: 124,
          title: "everything we've made, live",
          guide: [
            { at: new Date(nowMs).toISOString(), local: "6:00 am", title: "everything we've made, live" },
            { at: new Date(nowMs + 6 * 3_600_000).toISOString(), local: "12:00 pm", title: "the street with five doors" },
            { at: new Date(nowMs + 14 * 3_600_000).toISOString(), local: "8:00 pm", title: "the art hour" },
          ],
        }),
      );
    }
    if (url === ENDPOINTS.floorCheck) return res(200, JSON.stringify({ at: new Date(nowMs).toISOString(), state: { shy: false }, who: [{ ok: true }] }));
    throw new Error("unexpected URL: " + url);
  };

  const report = await runChecks({
    fetchImpl: mockFetch,
    gitExec: async () => ">77ed46d The show never waits for a number\n",
    relayLogPath: "/tmp/relay.log",
    readRelayLog: async () => ({
      text: "00:10:00 on air\n00:20:01 up 10 minutes, piece 79979 (66 s behind) and 10 in hand. slowest piece 1.0 s. 0 went round again\n",
      mtimeMs: nowMs - 60_000,
    }),
    nowMs,
  });

  assert.ok(fetchedUrls.every(isOwnEndpoint), "every request must hit an Office Noun origin");
  assert.equal(report.coreOk, true);
  assert.equal(report.strictOk, false); // git/live-parity warning
  assert.equal(report.counts.fail, 0);
  assert.equal(report.counts.warn, 1);
  assert.equal(report.counts.off, 0);
  const text = formatReport(report);
  assert.match(text, /hls\/office/);
  assert.match(text, /hls\/floor-next/);
  assert.match(text, /walls\/pieces/);
  assert.match(text, /surface\/floor/);
  assert.match(text, /relay\/log/);
  assert.match(text, /git\/live-parity/);
  assert.match(text, /core=PASS/);

  const checkRelay = (readRelayLog) => runChecks({
    fetchImpl: mockFetch, skipGit: true, relayLogPath: "/private/operator/path", readRelayLog, nowMs,
  });
  const off = await checkRelay(async () => ({ text: "23:01:01 stopped after 42 minutes.", mtimeMs: nowMs }));
  assert.equal(off.coreOk, true);
  assert.equal(off.strictOk, false);
  assert.equal(off.counts.off, 1);
  assert.equal(off.counts.warn, 0);
  const unreadable = await checkRelay(async () => { throw new Error("unreadable /private/operator/path"); });
  assert.equal(unreadable.counts.warn, 1);
  assert.doesNotMatch(JSON.stringify([off, unreadable]), /private\/operator/);
});

test("relay state survives midnight, never carries a heartbeat into a new run, and ignores diagnostic chatter", () => {
  const nowMs = (CLOCK.start + 80000 * 6 + 72 + 30) * 1000;
  const heartbeat = "23:59:56 up 18 minutes, piece 80000 (72 s behind) and 8 in hand. slowest piece 1.0 s. 0 went round again";
  const stop = "00:00:01 the other end hung up after 18 minutes. nobody's answering. stopping.";
  const dial = "00:00:01 the other end hung up after 18 minutes. dialing again.";
  const pickedUp = "00:00:23 they picked up again. quiet for 1 seconds, dialed 1 times. that's 1 this hour";
  const inspect = (...lines) => evaluateRelayLog({ text: lines.join("\n"), mtimeMs: nowMs, nowMs });
  assert.equal(inspect(heartbeat).status, "ok");
  assert.equal(inspect(heartbeat, dial, heartbeat).details.state, "reconnecting");
  assert.equal(inspect(heartbeat, dial, pickedUp).details.heartbeat, null);
  assert.equal(inspect(heartbeat, dial, pickedUp, heartbeat).details.redials, 1);
  assert.equal(inspect(heartbeat, dial, pickedUp, heartbeat).details.attempts, null);
  const tries = ["00:00:02 reconnect attempt 1", "00:00:04 reconnect attempt 2"];
  const refused = inspect(heartbeat, dial, ...tries, stop);
  assert.equal(refused.details.attempts, 2);
  assert.equal(refused.details.redials, 0);
  const recovered = inspect(heartbeat, dial, ...tries, pickedUp.replace("dialed 1", "dialed 2"), heartbeat);
  assert.equal(recovered.details.redials, 1);
  assert.match(recovered.summary, /attempts=2/);
  assert.equal(inspect(...tries, stop, "00:00:10 on air").details.attempts, null);
  assert.equal(inspect(heartbeat, "00:00:09 ffmpeg: reconnect attempt 1").details.attempts, null);
  const restarted = inspect(heartbeat, stop, "00:00:10 on air");
  assert.equal(restarted.status, "warn");
  assert.equal(restarted.details.heartbeat, null);
  const replay = "00:00:06 nothing in hand after piece 80000 - the last minute goes round again";
  assert.match(inspect(heartbeat, replay).summary, /repeating/);
  assert.equal(inspect(heartbeat, replay, "00:00:18 back to the show at piece 80002 after 12 seconds of the last minute").status, "ok");
  const old = inspect(heartbeat.replace("80000", "79800"), "00:00:18 ffmpeg: some later message");
  assert.equal(old.status, "warn");
  assert.match(old.summary, /stale heartbeat/);
  const critical = inspect(heartbeat.replace("80000 (72", "79822 (1140"));
  assert.equal(critical.status, "fail");
  const secret = "00:00:09 ffmpeg: rtmps://example.test/private-secret on air not dialing again.";
  assert.equal(inspect(secret).status, "warn");
  assert.equal(inspect(heartbeat, stop, secret).status, "off");
  assert.doesNotMatch(JSON.stringify(inspect(heartbeat, stop, secret)), /private-secret|rtmp/);
});

test("the optional log reader only returns a bounded tail of a regular file", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "office-stream-log-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "relay.log");
  await writeFile(file, "old private line\n" + "x".repeat(100_000) + "\n01:50:02 stopped after 1 minutes.\n");
  const tail = await readRelayTail(file);
  assert.equal(tail.text, "01:50:02 stopped after 1 minutes.\n");
  assert.equal(evaluateRelayLog(tail).status, "off");
  const aligned = tail.text.padEnd(64 * 1024, " ");
  for (const prefix of ["\n", "older lines\n"]) {
    await writeFile(file, prefix + aligned);
    assert.equal((await readRelayTail(file)).text, aligned);
  }
  await assert.rejects(readRelayTail(dir));
});

test("invalid CLI arguments fail before any network requests", () => {
  const cli = fileURLToPath(new URL("../scripts/streams/check.mjs", import.meta.url));
  for (const args of [["--relay-log"], ["--relay-log", "--strict"], ["--timeout", "oops"], ["--typo"]]) {
    const run = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", timeout: 3000 });
    assert.equal(run.status, 2);
    assert.match(run.stderr, /Usage/);
    assert.equal(run.stdout, "");
  }
});
