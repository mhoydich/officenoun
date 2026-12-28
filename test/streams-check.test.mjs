import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CLOCK,
  ENDPOINTS,
  evaluateBranchParity,
  evaluateFloorNumbers,
  evaluateHls,
  evaluateLiveSurface,
  evaluatePumpFun,
  evaluateSchedule,
  evaluateTwitch,
  evaluateYoutube,
  formatReport,
  isValidMpegTs,
  parseM3u8,
  runChecks,
} from "../scripts/streams/check.mjs";

function makeTs(packets = 10) {
  const buf = new Uint8Array(packets * 188);
  for (let i = 0; i < packets; i++) buf[i * 188] = 0x47;
  return buf;
}

function makePlaylist(prefix, firstSeq, count = 10) {
  const lines = ["#EXTM3U", "#EXT-X-VERSION:3", "#EXT-X-TARGETDURATION:6", `#EXT-X-MEDIA-SEQUENCE:${firstSeq}`];
  for (let s = firstSeq; s < firstSeq + count; s++) {
    lines.push("#EXTINF:6.000,", `${prefix}${s}.ts`);
  }
  return lines.join("\n") + "\n";
}

test("parseM3u8 and isValidMpegTs validate playlists and MPEG-TS packets", () => {
  const pl = parseM3u8(makePlaylist("floor/", 1000, 10), ENDPOINTS.floorHls);
  assert.equal(pl.valid, true);
  assert.equal(pl.mediaSequence, 1000);
  assert.equal(pl.targetDuration, 6);
  assert.equal(pl.segments.length, 10);
  assert.equal(pl.lastSegment, "https://live.officenoun.pages.dev/live/floor/1009.ts");
  assert.equal(pl.lastSeq, 1009);

  assert.equal(isValidMpegTs(makeTs(4)), true);
  assert.equal(isValidMpegTs(makeTs(1)), false); // must be > 1 packet (188 bytes)
  assert.equal(isValidMpegTs(new Uint8Array(300)), false); // not multiple of 188
  const bad = makeTs(4);
  bad[188 * 2] = 0x00; // broken sync byte mid-stream
  assert.equal(isValidMpegTs(bad), false);
});

test("evaluateHls detects healthy feeds, slow blocking lookups, clock drift, film fallback, and bad TS", () => {
  const seqNow = 50000;
  const nowMs = (CLOCK.start + seqNow * CLOCK.seg + 2) * 1000;
  const goodPl = makePlaylist("floor/", seqNow - 10, 10); // last = seqNow - 1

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
    playlistText: makePlaylist("seg/", 10, 5),
    segStatus: 200,
    segBytes: new Uint8Array(100),
    segMs: 120,
  });
  assert.equal(corrupt.status, "fail");
  assert.match(corrupt.summary, /invalid MPEG-TS/);
});

test("evaluateSchedule catches monotone schedule cliffs (e.g. post-Dec 30 art-hour loop)", () => {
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

  // consecutive identical titles (e.g. alternating fire reels with same title) must merge before measuring stretch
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

test("evaluateBranchParity, evaluateFloorNumbers, evaluateLiveSurface, and external platforms", () => {
  assert.equal(evaluateBranchParity({ stdout: "" }).status, "ok");
  const behind = evaluateBranchParity({ stdout: ">77ed46d The show never waits for a number\n" });
  assert.equal(behind.status, "warn");
  assert.match(behind.summary, /live-next ahead by 1/);

  assert.equal(evaluateFloorNumbers({ status: 200, json: { state: { shy: false }, who: [{ ok: true }] } }).status, "ok");
  assert.equal(evaluateFloorNumbers({ status: 200, json: { state: { shy: true }, who: [{ ok: false }] } }).status, "warn");
  assert.equal(evaluateFloorNumbers({ status: 200, json: { state: null, who: [] } }).status, "warn");

  const surface = evaluateLiveSurface({
    liveStatus: 200,
    liveHtml: "office.m3u8 walls.m3u8 tv.m3u",
    tvStatus: 200,
    tvText: "#EXTM3U guide.xml office.m3u8 walls.m3u8",
    guideStatus: 200,
    guideXml: '<tv source-info-name="Office Noun"><programme channel="office.officenoun"/><programme channel="walls.officenoun"/></tv>',
  });
  assert.deepEqual(surface.map((c) => c.status), ["ok", "ok", "ok"]);

  const nowMs = Date.parse("2026-12-28T02:00:00Z");
  const livePump = evaluatePumpFun({
    apiStatus: 200,
    apiJson: { id: 2672677, isLive: true, streamStartTimestamp: nowMs - 180 * 60_000, numParticipants: 3, thumbnail: "https://clips.pump.fun/x/thumb.jpg" },
    thumbStatus: 200,
    thumbLastMod: new Date(nowMs - 20_000).toUTCString(),
    thumbBytes: 70_000,
    nowMs,
  });
  assert.equal(livePump.status, "ok");
  assert.match(livePump.summary, /LIVE clip 2672677, up 180m/);

  const frozenPump = evaluatePumpFun({
    apiStatus: 200,
    apiJson: { id: 2672677, isLive: true, streamStartTimestamp: nowMs - 180 * 60_000, numParticipants: 1, thumbnail: "https://clips.pump.fun/x/thumb.jpg" },
    thumbStatus: 200,
    thumbLastMod: new Date(nowMs - 15 * 60_000).toUTCString(),
    thumbBytes: 70_000,
    nowMs,
  });
  assert.equal(frozenPump.status, "warn");
  assert.match(frozenPump.summary, /stale/);

  assert.equal(evaluatePumpFun({ apiStatus: 200, apiJson: { id: 2672677, isLive: false }, nowMs }).status, "off");
  assert.equal(evaluatePumpFun({ apiStatus: 200, apiJson: null, apiEmpty: true, nowMs }).status, "off");
  assert.equal(evaluatePumpFun({ apiStatus: 204, apiJson: null, nowMs }).status, "off");
  assert.equal(evaluateYoutube({ status: 404 }).status, "off");
  assert.equal(evaluateTwitch({ status: 400, text: "Invalid Twitch username specified: officenoun" }).status, "off");
  assert.equal(evaluateTwitch({ status: 200, text: "149688684" }).status, "ok");
});

test("runChecks runs full suite offline with injected fetch and git", async () => {
  const seqNow = 80000;
  const nowMs = (CLOCK.start + seqNow * CLOCK.seg + 1) * 1000;
  const tsBytes = makeTs(16);

  const mockFetch = async (url) => {
    const res = (status, body, headers = {}) => ({
      ok: status >= 200 && status < 300,
      status,
      headers: new Headers(headers),
      arrayBuffer: async () => (body instanceof Uint8Array ? body.buffer : new TextEncoder().encode(body).buffer),
    });
    if (url === ENDPOINTS.officeHls) return res(200, makePlaylist("s/", seqNow - 10, 10));
    if (url === ENDPOINTS.floorHls) return res(200, makePlaylist("floor/", seqNow - 10, 10));
    if (url === ENDPOINTS.wallsHls) return res(200, makePlaylist("w/", 500, 10));
    if (url.endsWith(".ts")) return res(200, tsBytes, { "x-numbers": "live" });
    if (url === ENDPOINTS.livePage) return res(200, "office.m3u8 walls.m3u8 tv.m3u");
    if (url === ENDPOINTS.tvM3u) return res(200, "#EXTM3U guide.xml office.m3u8 walls.m3u8");
    if (url === ENDPOINTS.guideXml) return res(200, '<tv ><programme channel="office.officenoun"/><programme channel="walls.officenoun"/></tv>');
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
    if (url === ENDPOINTS.pumpApi) {
      return res(
        200,
        JSON.stringify({
          id: 2672677,
          isLive: true,
          streamStartTimestamp: nowMs - 3_600_000,
          numParticipants: 2,
          thumbnail: "https://clips.pump.fun/test/thumb.jpg",
        }),
      );
    }
    if (url.startsWith("https://clips.pump.fun/test/thumb.jpg")) {
      return res(200, new Uint8Array(50_000), { "last-modified": new Date(nowMs - 10_000).toUTCString() });
    }
    if (url === ENDPOINTS.youtubeHandle) return res(404, "");
    if (url === ENDPOINTS.twitchIdLookup) return res(400, "Invalid Twitch username specified: officenoun");
    throw new Error("unexpected URL: " + url);
  };

  const report = await runChecks({
    fetchImpl: mockFetch,
    gitExec: async () => ">77ed46d The show never waits for a number\n",
    nowMs,
  });

  assert.equal(report.coreOk, true);
  assert.equal(report.strictOk, false); // git/live-parity warning
  assert.equal(report.counts.fail, 0);
  assert.equal(report.counts.warn, 1);
  assert.equal(report.counts.off, 2);
  const text = formatReport(report);
  assert.match(text, /hls\/office/);
  assert.match(text, /git\/live-parity/);
  assert.match(text, /core=PASS/);
});
