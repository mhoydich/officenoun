#!/usr/bin/env node
/**
 * Read-only, zero-dependency 24/7 livestream health check for Office Noun.
 *
 *   node scripts/streams/check.mjs             # human summary; exits 1 only if core self-hosted feeds fail
 *   node scripts/streams/check.mjs --json      # machine-readable JSON report
 *   node scripts/streams/check.mjs --strict    # also exit 1 on warnings (branch drift, lag, schedule cliff)
 *   node scripts/streams/check.mjs --no-git    # skip origin/live vs origin/live-next git check
 *
 * Strictly read-only: holds no secrets, touches no running streams, never starts or stops broadcasts.
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);

export const CLOCK = Object.freeze({
  start: 1797940800, // 2026-12-22T12:00:00Z (4 am Pacific)
  seg: 6,
  serverCutoffPieces: 200, // live-lib/floor.js returns 404 when seq < now - 200 (20 minutes)
});

export const THRESHOLDS = Object.freeze({
  segmentWarnMs: 2500, // warn well before 6s segment duration (catches 7s blocking lookups)
  segmentFailMs: 5500, // >= 5.5s for a 6s piece risks starvation
  clockDriftWarnPieces: 5, // 30s drift on clock-indexed HLS feeds
  scheduleFlatWarnHours: 18, // >= 18h unbroken single title signals a schedule cliff
  pumpThumbStaleMs: 300_000, // 5 min without thumbnail Last-Modified update signals frozen stream
});

export const ENDPOINTS = Object.freeze({
  officeHls: "https://live.officenoun.pages.dev/live/office.m3u8",
  floorHls: "https://live.officenoun.pages.dev/live/floor.m3u8",
  wallsHls: "https://walls-tv.officenoun.pages.dev/walls.m3u8",
  livePage: "https://officenoun.xyz/live/",
  tvM3u: "https://officenoun.xyz/tv.m3u",
  guideXml: "https://officenoun.pages.dev/guide.xml",
  liveNow: "https://live.officenoun.pages.dev/live/now",
  floorCheck: "https://live.officenoun.pages.dev/live/floor/check.json",
  pumpMint: "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu",
  pumpApi: "https://livestream-api.pump.fun/livestream?mintId=8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu",
  youtubeHandle: "https://www.youtube.com/@officenoun",
  twitchIdLookup: "https://decapi.me/twitch/id/officenoun",
});

const UA = "office-streams-check/1";
const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140 Safari/537.36";

/** Parse an HLS media playlist and resolve its segment URLs against baseUrl. */
export function parseM3u8(text, baseUrl) {
  const lines = String(text ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const valid = lines[0] === "#EXTM3U";
  let mediaSequence = null;
  let targetDuration = null;
  let programDateTime = null;
  const segments = [];
  for (const line of lines) {
    if (line.startsWith("#EXT-X-MEDIA-SEQUENCE:")) {
      const v = Number(line.slice("#EXT-X-MEDIA-SEQUENCE:".length).trim());
      if (Number.isFinite(v)) mediaSequence = v;
    } else if (line.startsWith("#EXT-X-TARGETDURATION:")) {
      const v = Number(line.slice("#EXT-X-TARGETDURATION:".length).trim());
      if (Number.isFinite(v)) targetDuration = v;
    } else if (line.startsWith("#EXT-X-PROGRAM-DATE-TIME:") && !programDateTime) {
      programDateTime = line.slice("#EXT-X-PROGRAM-DATE-TIME:".length).trim();
    } else if (!line.startsWith("#")) {
      try {
        segments.push(new URL(line, baseUrl).href);
      } catch {
        // skip unparseable URI
      }
    }
  }
  const lastSegment = segments.at(-1) ?? null;
  const lastSeqMatch = lastSegment ? /\/(\d+)\.ts(?:\?.*)?$/.exec(lastSegment) : null;
  const lastSeq = lastSeqMatch ? Number(lastSeqMatch[1]) : null;
  return { valid, mediaSequence, targetDuration, programDateTime, segments, lastSegment, lastSeq };
}

/** Validate raw MPEG-TS bytes: whole 188-byte packets with 0x47 sync bytes. */
export function isValidMpegTs(bytes) {
  if (!(bytes instanceof Uint8Array)) return false;
  if (bytes.length <= 188 || bytes.length % 188 !== 0) return false;
  const packets = bytes.length / 188;
  const mid = Math.floor(packets / 2) * 188;
  const last = (packets - 1) * 188;
  return bytes[0] === 0x47 && bytes[mid] === 0x47 && bytes[last] === 0x47;
}

/** Evaluate one HLS feed (playlist + latest TS segment fetch). */
export function evaluateHls({
  id,
  playlistUrl,
  playlistStatus,
  playlistText,
  playlistError,
  segStatus,
  segBytes,
  segMs,
  segError,
  xNumbers = null,
  checkClock = false,
  nowMs = Date.now(),
}) {
  if (playlistError || playlistStatus !== 200) {
    return {
      id,
      group: "core",
      status: "fail",
      summary: `playlist ${playlistError ? `error (${playlistError})` : `HTTP ${playlistStatus}`}`,
      details: { playlistUrl, playlistStatus, playlistError: playlistError ?? null },
    };
  }
  const parsed = parseM3u8(playlistText, playlistUrl);
  if (!parsed.valid || !parsed.segments.length) {
    return {
      id,
      group: "core",
      status: "fail",
      summary: "invalid m3u8 playlist (missing #EXTM3U or segments)",
      details: { playlistUrl, valid: parsed.valid, segmentCount: parsed.segments.length },
    };
  }
  if (segError || segStatus !== 200 || !isValidMpegTs(segBytes)) {
    const why = segError
      ? `error (${segError})`
      : segStatus !== 200
        ? `HTTP ${segStatus}`
        : `invalid MPEG-TS (${segBytes?.length ?? 0} bytes)`;
    return {
      id,
      group: "core",
      status: "fail",
      summary: `latest segment failed: ${why}`,
      details: { playlistUrl, lastSegment: parsed.lastSegment, segStatus, bytes: segBytes?.length ?? 0, segMs },
    };
  }

  const warnings = [];
  let status = "ok";
  if (segMs >= THRESHOLDS.segmentFailMs) {
    status = "fail";
    warnings.push(`segment took ${Math.round(segMs)}ms (>= ${THRESHOLDS.segmentFailMs}ms)`);
  } else if (segMs >= THRESHOLDS.segmentWarnMs) {
    status = "warn";
    warnings.push(`slow segment ${Math.round(segMs)}ms (>= ${THRESHOLDS.segmentWarnMs}ms)`);
  }

  let clockDriftPieces = null;
  if (checkClock && parsed.lastSeq !== null) {
    const expectedLast = Math.floor((nowMs / 1000 - CLOCK.start) / CLOCK.seg) - 1;
    clockDriftPieces = expectedLast - parsed.lastSeq;
    if (Math.abs(clockDriftPieces) > THRESHOLDS.clockDriftWarnPieces) {
      if (status === "ok") status = "warn";
      warnings.push(`clock drift ${clockDriftPieces} pieces (${clockDriftPieces * CLOCK.seg}s)`);
    }
  }

  if (xNumbers && !xNumbers.startsWith("live")) {
    if (status === "ok") status = "warn";
    warnings.push(`x-numbers: ${xNumbers}`);
  }

  const base = `${parsed.segments.length} segs, latest ${Math.round(segBytes.length / 1024)} KB in ${Math.round(segMs)}ms`;
  const extra = [
    parsed.lastSeq !== null ? `seq ${parsed.lastSeq}` : null,
    xNumbers ? `numbers=${xNumbers}` : null,
    ...warnings,
  ].filter(Boolean);

  return {
    id,
    group: "core",
    status,
    summary: extra.length ? `${base} (${extra.join("; ")})` : base,
    details: {
      playlistUrl,
      segmentCount: parsed.segments.length,
      mediaSequence: parsed.mediaSequence,
      targetDuration: parsed.targetDuration,
      lastSegment: parsed.lastSegment,
      lastSeq: parsed.lastSeq,
      bytes: segBytes.length,
      segMs: Math.round(segMs),
      clockDriftPieces,
      xNumbers,
      warnings,
    },
  };
}

/** Evaluate /live/ page, tv.m3u IPTV playlist, and XMLTV guide.xml. */
export function evaluateLiveSurface({
  liveStatus,
  liveHtml,
  liveError,
  tvStatus,
  tvText,
  tvError,
  guideStatus,
  guideXml,
  guideError,
}) {
  const checks = [];

  // 1. /live/
  if (liveError || liveStatus !== 200) {
    checks.push({
      id: "surface/live",
      group: "core",
      status: "fail",
      summary: liveError ? `error (${liveError})` : `HTTP ${liveStatus}`,
      details: { url: ENDPOINTS.livePage, status: liveStatus },
    });
  } else {
    const hasOffice = liveHtml.includes("office.m3u8");
    const hasWalls = liveHtml.includes("walls.m3u8");
    const hasTv = liveHtml.includes("tv.m3u");
    const missing = [!hasOffice && "office.m3u8", !hasWalls && "walls.m3u8", !hasTv && "tv.m3u"].filter(Boolean);
    checks.push({
      id: "surface/live",
      group: "core",
      status: missing.length ? "warn" : "ok",
      summary: missing.length ? `HTTP 200, missing refs: ${missing.join(", ")}` : "HTTP 200 (office, walls, tv.m3u linked)",
      details: { url: ENDPOINTS.livePage, hasOffice, hasWalls, hasTv },
    });
  }

  // 2. tv.m3u
  if (tvError || tvStatus !== 200) {
    checks.push({
      id: "surface/tv-m3u",
      group: "core",
      status: "fail",
      summary: tvError ? `error (${tvError})` : `HTTP ${tvStatus}`,
      details: { url: ENDPOINTS.tvM3u, status: tvStatus },
    });
  } else {
    const text = String(tvText ?? "");
    const okHeader = text.trimStart().startsWith("#EXTM3U");
    const hasGuide = text.includes("guide.xml");
    const hasOffice = text.includes("office.m3u8");
    const hasWalls = text.includes("walls.m3u8");
    const missing = [!okHeader && "#EXTM3U", !hasGuide && "guide.xml", !hasOffice && "office.m3u8", !hasWalls && "walls.m3u8"].filter(Boolean);
    checks.push({
      id: "surface/tv-m3u",
      group: "core",
      status: !okHeader || !hasOffice ? "fail" : missing.length ? "warn" : "ok",
      summary: missing.length ? `missing ${missing.join(", ")}` : "2 channels + XMLTV guide linked",
      details: { url: ENDPOINTS.tvM3u, okHeader, hasGuide, hasOffice, hasWalls },
    });
  }

  // 3. guide.xml
  if (guideError || guideStatus !== 200) {
    checks.push({
      id: "surface/guide-xml",
      group: "core",
      status: "fail",
      summary: guideError ? `error (${guideError})` : `HTTP ${guideStatus}`,
      details: { url: ENDPOINTS.guideXml, status: guideStatus },
    });
  } else {
    const xml = String(guideXml ?? "");
    const hasTvRoot = xml.includes("<tv ");
    const officeProgs = (xml.match(/<programme\b[^>]*channel="office\.officenoun"/g) || []).length;
    const wallsProgs = (xml.match(/<programme\b[^>]*channel="walls\.officenoun"/g) || []).length;
    const total = officeProgs + wallsProgs;
    const status = !hasTvRoot || total === 0 ? "fail" : officeProgs === 0 || wallsProgs === 0 ? "warn" : "ok";
    checks.push({
      id: "surface/guide-xml",
      group: "core",
      status,
      summary: `${total} programmes (office=${officeProgs}, walls=${wallsProgs})`,
      details: { url: ENDPOINTS.guideXml, hasTvRoot, officeProgs, wallsProgs, total },
    });
  }

  return checks;
}

/** Evaluate 24-hour schedule diversity from /live/now JSON. */
export function evaluateSchedule({ status, json, error, nowMs = Date.now() }) {
  if (error || status !== 200 || !json || !Array.isArray(json.guide)) {
    return {
      id: "schedule/24h",
      group: "advisory",
      status: "fail",
      summary: error ? `error (${error})` : `invalid /live/now response (HTTP ${status})`,
      details: { url: ENDPOINTS.liveNow, status },
    };
  }
  const horizonEnd = nowMs + 86_400_000;
  const rawEntries = json.guide
    .map((g) => ({ atMs: Date.parse(g.at), at: g.at, local: g.local, title: String(g.title ?? "").trim() }))
    .filter((g) => Number.isFinite(g.atMs) && g.title);
  const entries = [];
  for (const e of rawEntries) {
    if (entries.at(-1)?.title !== e.title) entries.push(e);
  }

  if (!entries.length) {
    return {
      id: "schedule/24h",
      group: "advisory",
      status: "warn",
      summary: "no upcoming guide entries in /live/now",
      details: { url: ENDPOINTS.liveNow, nowTitle: json.title ?? null, slots: 0 },
    };
  }

  const uniqueTitles = [...new Set(entries.map((e) => e.title))];
  let longestHours = 0;
  let longestTitle = entries[0].title;
  let longestStart = entries[0].at;

  for (let i = 0; i < entries.length; i++) {
    const start = Math.max(nowMs, entries[i].atMs);
    const end = i + 1 < entries.length ? Math.min(horizonEnd, entries[i + 1].atMs) : horizonEnd;
    const hours = Math.max(0, (end - start) / 3_600_000);
    if (hours > longestHours) {
      longestHours = hours;
      longestTitle = entries[i].title;
      longestStart = entries[i].at;
    }
  }

  const flat = uniqueTitles.length <= 1 || longestHours >= THRESHOLDS.scheduleFlatWarnHours;
  const roundedHours = Math.round(longestHours * 10) / 10;
  return {
    id: "schedule/24h",
    group: "advisory",
    status: flat ? "warn" : "ok",
    summary: flat
      ? `schedule cliff: ${uniqueTitles.length} unique title(s) in next 24h; "${longestTitle}" runs ${roundedHours}h unbroken from ${longestStart}`
      : `${entries.length} transitions, ${uniqueTitles.length} unique titles in next 24h (longest run ${roundedHours}h: "${longestTitle}")`,
    details: {
      url: ENDPOINTS.liveNow,
      nowTitle: json.title ?? null,
      nowReel: json.v ?? null,
      transitions: entries.length,
      uniqueTitles,
      longestHours: roundedHours,
      longestTitle,
      longestStart,
    },
  };
}

/** Evaluate floor live-numbers diagnostic endpoint (/live/floor/check.json). */
export function evaluateFloorNumbers({ status, json, error }) {
  if (error || status !== 200 || !json) {
    return {
      id: "floor/numbers",
      group: "advisory",
      status: "warn",
      summary: error ? `error (${error})` : `HTTP ${status}`,
      details: { url: ENDPOINTS.floorCheck, status },
    };
  }
  const hasState = Boolean(json.state && typeof json.state === "object");
  const shy = Boolean(json.state?.shy);
  const who = Array.isArray(json.who) ? json.who : [];
  const okSources = who.filter((w) => w && (w.ok === true || (w.status >= 200 && w.status < 300))).length;
  const statusVal = !hasState ? "warn" : shy ? "warn" : "ok";
  const parts = [
    hasState ? "live state present" : "state null (film fallback)",
    shy ? "shy=true (upstream rate-limited)" : null,
    who.length ? `sources ${okSources}/${who.length} ok` : null,
  ].filter(Boolean);
  return {
    id: "floor/numbers",
    group: "advisory",
    status: statusVal,
    summary: parts.join("; "),
    details: { url: ENDPOINTS.floorCheck, at: json.at ?? null, hasState, shy, sourceCount: who.length, okSources },
  };
}

/** Evaluate git commit parity between origin/live and origin/live-next. */
export function evaluateBranchParity({ stdout, error, skipped = false }) {
  if (skipped) {
    return {
      id: "git/live-parity",
      group: "advisory",
      status: "skip",
      summary: "skipped (--no-git)",
      details: {},
    };
  }
  if (error) {
    return {
      id: "git/live-parity",
      group: "advisory",
      status: "skip",
      summary: `git refs unavailable (${error})`,
      details: { error },
    };
  }
  const lines = String(stdout ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const aheadInNext = lines.filter((l) => l.startsWith(">")).map((l) => l.slice(1).trim());
  const aheadInLive = lines.filter((l) => l.startsWith("<")).map((l) => l.slice(1).trim());
  if (!aheadInNext.length && !aheadInLive.length) {
    return {
      id: "git/live-parity",
      group: "advisory",
      status: "ok",
      summary: "origin/live and origin/live-next are at the same commit",
      details: { aheadInNext: [], aheadInLive: [] },
    };
  }
  const parts = [];
  if (aheadInNext.length) parts.push(`live-next ahead by ${aheadInNext.length}: ${aheadInNext[0]}`);
  if (aheadInLive.length) parts.push(`live ahead by ${aheadInLive.length}: ${aheadInLive[0]}`);
  return {
    id: "git/live-parity",
    group: "advisory",
    status: "warn",
    summary: parts.join("; "),
    details: { aheadInNext, aheadInLive },
  };
}

/** Evaluate pump.fun livestream JSON + thumbnail Last-Modified liveness. */
export function evaluatePumpFun({ apiStatus, apiJson, apiEmpty = false, apiError, thumbStatus, thumbLastMod, thumbBytes, thumbError, nowMs = Date.now() }) {
  if (!apiError && (apiStatus === 204 || (apiStatus === 200 && apiEmpty))) {
    return {
      id: "platform/pumpfun",
      group: "external",
      status: "off",
      summary: "off air (no active livestream)",
      details: { id: null, isLive: false },
    };
  }
  if (apiError || apiStatus !== 200 || !apiJson) {
    return {
      id: "platform/pumpfun",
      group: "external",
      status: "warn",
      summary: apiError ? `API error (${apiError})` : `API HTTP ${apiStatus}`,
      details: { url: ENDPOINTS.pumpApi, apiStatus },
    };
  }
  if (!apiJson.isLive) {
    return {
      id: "platform/pumpfun",
      group: "external",
      status: "off",
      summary: apiJson.id ? `off air (last clip ${apiJson.id})` : "off air (no active livestream)",
      details: { id: apiJson.id ?? null, isLive: false },
    };
  }
  const startMs = Number(apiJson.streamStartTimestamp);
  const uptimeMin = Number.isFinite(startMs) ? Math.max(0, Math.round((nowMs - startMs) / 60_000)) : null;
  const lastModMs = thumbLastMod ? Date.parse(thumbLastMod) : NaN;
  const thumbAgeSec = Number.isFinite(lastModMs) ? Math.max(0, Math.round((nowMs - lastModMs) / 1000)) : null;

  let status = "ok";
  const notes = [];
  if (thumbError || thumbStatus !== 200) {
    status = "warn";
    notes.push(`thumbnail ${thumbError ? `error (${thumbError})` : `HTTP ${thumbStatus}`}`);
  } else if (thumbAgeSec !== null && thumbAgeSec * 1000 > THRESHOLDS.pumpThumbStaleMs) {
    status = "warn";
    notes.push(`thumbnail stale (${thumbAgeSec}s old — stream may be frozen)`);
  } else if (thumbAgeSec !== null) {
    notes.push(`thumb updated ${thumbAgeSec}s ago`);
  }

  const head = [
    `LIVE clip ${apiJson.id}`,
    uptimeMin !== null ? `up ${uptimeMin}m` : null,
    `viewers=${apiJson.numParticipants ?? "?"}`,
    ...notes,
  ].filter(Boolean);

  return {
    id: "platform/pumpfun",
    group: "external",
    status,
    summary: head.join(", "),
    details: {
      id: apiJson.id,
      isLive: true,
      uptimeMin,
      numParticipants: apiJson.numParticipants ?? null,
      thumbnail: apiJson.thumbnail ?? null,
      thumbStatus: thumbStatus ?? null,
      thumbBytes: thumbBytes ?? null,
      thumbAgeSec,
    },
  };
}

/** Evaluate public YouTube handle reachability (read-only; no keys, respects SCAR-YT-KEY). */
export function evaluateYoutube({ status, error }) {
  if (error) {
    return {
      id: "platform/youtube",
      group: "external",
      status: "warn",
      summary: `probe error (${error})`,
      details: { url: ENDPOINTS.youtubeHandle },
    };
  }
  if (status === 404) {
    return {
      id: "platform/youtube",
      group: "external",
      status: "off",
      summary: "@officenoun returned 404 (no public handle; canonical streams live on our own HLS)",
      details: { url: ENDPOINTS.youtubeHandle, status },
    };
  }
  return {
    id: "platform/youtube",
    group: "external",
    status: status === 200 ? "ok" : "warn",
    summary: `@officenoun HTTP ${status}`,
    details: { url: ENDPOINTS.youtubeHandle, status },
  };
}

/** Evaluate public Twitch channel existence (read-only). */
export function evaluateTwitch({ status, text, error }) {
  if (error) {
    return {
      id: "platform/twitch",
      group: "external",
      status: "warn",
      summary: `lookup unavailable (${error})`,
      details: { url: ENDPOINTS.twitchIdLookup },
    };
  }
  const clean = String(text ?? "").trim();
  if (status === 200 && /^\d+$/.test(clean)) {
    return {
      id: "platform/twitch",
      group: "external",
      status: "ok",
      summary: `account officenoun exists (id ${clean})`,
      details: { url: ENDPOINTS.twitchIdLookup, status, twitchId: clean },
    };
  }
  if (status === 400 || /not found|invalid/i.test(clean)) {
    return {
      id: "platform/twitch",
      group: "external",
      status: "off",
      summary: "no officenoun Twitch account found",
      details: { url: ENDPOINTS.twitchIdLookup, status },
    };
  }
  return {
    id: "platform/twitch",
    group: "external",
    status: "warn",
    summary: `unexpected lookup response (HTTP ${status})`,
    details: { url: ENDPOINTS.twitchIdLookup, status },
  };
}

async function fetchTimed(fetchImpl, url, { timeoutMs = 10_000, headers = { "user-agent": UA }, method = "GET" } = {}) {
  const t0 = performance.now();
  try {
    const res = await fetchImpl(url, { method, headers, redirect: "follow", signal: AbortSignal.timeout(timeoutMs) });
    const buf = method === "HEAD" ? new Uint8Array(0) : new Uint8Array(await res.arrayBuffer());
    return { ok: res.ok, status: res.status, headers: res.headers, bytes: buf, ms: performance.now() - t0, error: null };
  } catch (err) {
    return { ok: false, status: null, headers: null, bytes: new Uint8Array(0), ms: performance.now() - t0, error: String(err?.message || err).slice(0, 120) };
  }
}

const decode = (bytes) => new TextDecoder().decode(bytes);

async function probeHls(fetchImpl, id, playlistUrl, { checkClock = false, timeoutMs = 10_000, nowMs }) {
  const pl = await fetchTimed(fetchImpl, playlistUrl, { timeoutMs });
  if (pl.error || pl.status !== 200) {
    return evaluateHls({ id, playlistUrl, playlistStatus: pl.status, playlistError: pl.error, nowMs, checkClock });
  }
  const playlistText = decode(pl.bytes);
  const parsed = parseM3u8(playlistText, playlistUrl);
  if (!parsed.valid || !parsed.lastSegment) {
    return evaluateHls({ id, playlistUrl, playlistStatus: pl.status, playlistText, nowMs, checkClock });
  }
  const seg = await fetchTimed(fetchImpl, parsed.lastSegment, { timeoutMs });
  return evaluateHls({
    id,
    playlistUrl,
    playlistStatus: pl.status,
    playlistText,
    segStatus: seg.status,
    segBytes: seg.bytes,
    segMs: seg.ms,
    segError: seg.error,
    xNumbers: seg.headers?.get?.("x-numbers") ?? null,
    checkClock,
    nowMs,
  });
}

async function defaultGitRevList() {
  const { stdout } = await execFileAsync("git", ["rev-list", "--left-right", "--oneline", "origin/live...origin/live-next"], { timeout: 5000 });
  return stdout;
}

/** Run the full 24/7 health check suite. Supports injected fetch/git/nowMs for offline testing. */
export async function runChecks({
  fetchImpl = globalThis.fetch,
  gitExec = defaultGitRevList,
  nowMs = Date.now(),
  skipGit = false,
  timeoutMs = 10_000,
} = {}) {
  const [
    officeHls,
    floorHls,
    wallsHls,
    liveRes,
    tvRes,
    guideRes,
    nowRes,
    floorCheckRes,
    gitRes,
    pumpRes,
    ytRes,
    twitchRes,
  ] = await Promise.all([
    probeHls(fetchImpl, "hls/office", ENDPOINTS.officeHls, { checkClock: true, timeoutMs, nowMs }),
    probeHls(fetchImpl, "hls/floor", ENDPOINTS.floorHls, { checkClock: true, timeoutMs, nowMs }),
    probeHls(fetchImpl, "hls/walls", ENDPOINTS.wallsHls, { checkClock: false, timeoutMs, nowMs }),
    fetchTimed(fetchImpl, ENDPOINTS.livePage, { timeoutMs }),
    fetchTimed(fetchImpl, ENDPOINTS.tvM3u, { timeoutMs }),
    fetchTimed(fetchImpl, ENDPOINTS.guideXml, { timeoutMs }),
    fetchTimed(fetchImpl, ENDPOINTS.liveNow, { timeoutMs }),
    fetchTimed(fetchImpl, ENDPOINTS.floorCheck, { timeoutMs }),
    skipGit
      ? Promise.resolve({ skipped: true })
      : gitExec().then((stdout) => ({ stdout }), (err) => ({ error: String(err?.message || err).split("\n")[0].slice(0, 120) })),
    fetchTimed(fetchImpl, ENDPOINTS.pumpApi, { timeoutMs, headers: { "user-agent": BROWSER_UA } }),
    fetchTimed(fetchImpl, ENDPOINTS.youtubeHandle, { timeoutMs, method: "HEAD" }),
    fetchTimed(fetchImpl, ENDPOINTS.twitchIdLookup, { timeoutMs }),
  ]);

  let nowJson = null;
  let nowParseErr = nowRes.error;
  if (!nowParseErr && nowRes.status === 200) {
    try { nowJson = JSON.parse(decode(nowRes.bytes)); } catch (e) { nowParseErr = e.message; }
  }

  let floorCheckJson = null;
  let floorCheckErr = floorCheckRes.error;
  if (!floorCheckErr && floorCheckRes.status === 200) {
    try { floorCheckJson = JSON.parse(decode(floorCheckRes.bytes)); } catch (e) { floorCheckErr = e.message; }
  }

  let pumpJson = null;
  let pumpEmpty = false;
  let pumpParseErr = pumpRes.error;
  if (!pumpParseErr && pumpRes.status === 200) {
    const rawPump = decode(pumpRes.bytes).trim();
    if (!rawPump) {
      pumpEmpty = true;
    } else {
      try { pumpJson = JSON.parse(rawPump); } catch (e) { pumpParseErr = e.message; }
    }
  }

  let thumbRes = null;
  if (pumpJson?.isLive && typeof pumpJson.thumbnail === "string" && pumpJson.thumbnail.startsWith("https://")) {
    const bust = `${pumpJson.thumbnail}${pumpJson.thumbnail.includes("?") ? "&" : "?"}t=${Math.floor(nowMs / 1000)}`;
    thumbRes = await fetchTimed(fetchImpl, bust, { timeoutMs, headers: { "user-agent": BROWSER_UA } });
  }

  const checks = [
    officeHls,
    floorHls,
    wallsHls,
    ...evaluateLiveSurface({
      liveStatus: liveRes.status,
      liveHtml: decode(liveRes.bytes),
      liveError: liveRes.error,
      tvStatus: tvRes.status,
      tvText: decode(tvRes.bytes),
      tvError: tvRes.error,
      guideStatus: guideRes.status,
      guideXml: decode(guideRes.bytes),
      guideError: guideRes.error,
    }),
    evaluateSchedule({ status: nowRes.status, json: nowJson, error: nowParseErr, nowMs }),
    evaluateFloorNumbers({ status: floorCheckRes.status, json: floorCheckJson, error: floorCheckErr }),
    evaluateBranchParity(gitRes),
    evaluatePumpFun({
      apiStatus: pumpRes.status,
      apiJson: pumpJson,
      apiEmpty: pumpEmpty,
      apiError: pumpParseErr,
      thumbStatus: thumbRes?.status ?? null,
      thumbLastMod: thumbRes?.headers?.get?.("last-modified") ?? null,
      thumbBytes: thumbRes?.bytes?.length ?? null,
      thumbError: thumbRes?.error ?? null,
      nowMs,
    }),
    evaluateYoutube({ status: ytRes.status, error: ytRes.error }),
    evaluateTwitch({ status: twitchRes.status, text: decode(twitchRes.bytes), error: twitchRes.error }),
  ];

  const counts = { ok: 0, warn: 0, off: 0, fail: 0, skip: 0 };
  for (const c of checks) counts[c.status] = (counts[c.status] ?? 0) + 1;
  const coreOk = checks.filter((c) => c.group === "core").every((c) => c.status !== "fail");
  const strictOk = counts.fail === 0 && counts.warn === 0;

  return {
    checkedAt: new Date(nowMs).toISOString(),
    coreOk,
    strictOk,
    counts,
    checks,
  };
}

export function formatReport(report) {
  const tags = { ok: "OK  ", warn: "WARN", off: "OFF ", fail: "FAIL", skip: "SKIP" };
  const lines = [`Office Noun 24/7 Streams Health — ${report.checkedAt}`];
  for (const c of report.checks) {
    lines.push(`[${tags[c.status] ?? c.status}] ${c.id.padEnd(20)} ${c.summary}`);
  }
  const { ok, warn, off, fail, skip } = report.counts;
  lines.push(`Summary: ${ok} ok, ${warn} warn, ${off} off, ${fail} fail, ${skip} skip — core=${report.coreOk ? "PASS" : "FAIL"}`);
  return lines.join("\n");
}

async function cli(argv) {
  let jsonOut = false;
  let skipGit = false;
  let strict = false;
  let timeoutMs = 10_000;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") jsonOut = true;
    else if (a === "--no-git") skipGit = true;
    else if (a === "--strict") strict = true;
    else if (a === "--timeout" && argv[i + 1]) timeoutMs = Math.max(1000, Number(argv[++i]) || 10_000);
    else if (a === "-h" || a === "--help") {
      console.log("Usage: node scripts/streams/check.mjs [--json] [--no-git] [--strict] [--timeout <ms>]");
      return 0;
    }
  }
  const report = await runChecks({ skipGit, timeoutMs });
  console.log(jsonOut ? JSON.stringify(report, null, 2) : formatReport(report));
  return strict ? (report.strictOk ? 0 : 1) : report.coreOk ? 0 : 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = await cli(process.argv.slice(2));
}
