#!/usr/bin/env node
/**
 * Read-only, zero-dependency, strictly first-party 24/7 livestream health check for Office Noun.
 *
 *   node scripts/streams/check.mjs                          # check our own HLS, watch/IPTV/guide, schedule, and git parity
 *   node scripts/streams/check.mjs --relay-log /path/to.log # also inspect local relay.py log (zero third-party polling)
 *   node scripts/streams/check.mjs --json                   # machine-readable JSON report
 *   node scripts/streams/check.mjs --strict                 # also exit 1 on warnings (branch drift, slow segments, lag)
 *   node scripts/streams/check.mjs --no-git                 # skip origin/live vs origin/live-next git check
 *
 * Strictly first-party and read-only: contacts only Office Noun domains (officenoun.xyz and *.officenoun.pages.dev),
 * holds no secrets, never polls external platforms, and never starts or stops broadcasts.
 */
import { execFile } from "node:child_process";
import { constants } from "node:fs";
import { open } from "node:fs/promises";
import { parseArgs, promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);

export const CLOCK = Object.freeze({
  start: 1797940800, // 2026-12-22T12:00:00Z (4 am Pacific)
  seg: 6,
  wallsSeg: 30,
  serverCutoffPieces: 200, // live-lib/floor.js returns 404 when seq < now - 200 (20 minutes)
});

export const THRESHOLDS = Object.freeze({
  segmentWarnMs: 2500, // warn well before 6s segment duration (catches 7s blocking lookups)
  segmentFailMs: 5500, // >= 5.5s for a 6s piece risks starvation
  clockDriftWarnSec: 30,
  scheduleFlatWarnHours: 18, // >= 18h unbroken single title signals a schedule cliff
  relayHeartbeatStaleSec: 900, // relay logs a heartbeat every 10 minutes
  relayLagWarnSec: 900, // 15 min behind wall clock (approaching floor.js 20-min 404 cliff)
  relayLagFailSec: 1140, // 19 min behind wall clock
});

export const ENDPOINTS = Object.freeze({
  officeHls: "https://live.officenoun.pages.dev/live/office.m3u8",
  floorHls: "https://live.officenoun.pages.dev/live/floor.m3u8",
  floorNextHls: "https://live-next.officenoun.pages.dev/live/floor.m3u8",
  wallsHls: "https://walls-tv.officenoun.pages.dev/walls.m3u8",
  wallsPieces: "https://walls-tv.officenoun.pages.dev/pieces.json",
  livePage: "https://officenoun.xyz/live/",
  floorPage: "https://officenoun.xyz/live/floor/",
  floorCard: "https://officenoun.xyz/live/floor-card.png",
  tvM3u: "https://officenoun.xyz/tv.m3u",
  guideXml: "https://officenoun.pages.dev/guide.xml",
  liveNow: "https://live.officenoun.pages.dev/live/now",
  floorCheck: "https://live.officenoun.pages.dev/live/floor/check.json",
});

const UA = "office-streams-check/2";
const origins = new Set([
  "https://officenoun.xyz",
  "https://officenoun.pages.dev",
  "https://live.officenoun.pages.dev",
  "https://live-next.officenoun.pages.dev",
  "https://walls-tv.officenoun.pages.dev",
]);

/** Ensure a URL stays strictly on Office Noun's own HTTPS origins (never polls third-party platforms). */
export function isOwnEndpoint(rawUrl) {
  try {
    const u = new URL(rawUrl);
    return u.protocol === "https:" && !u.username && !u.password && origins.has(u.origin);
  } catch {
    return false;
  }
}

/** Parse an HLS media playlist and resolve its segment URLs against baseUrl. */
export function parseM3u8(text, baseUrl) {
  const lines = String(text ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let valid = lines[0] === "#EXTM3U" && !lines.includes("#EXT-X-ENDLIST");
  const directory = baseUrl === ENDPOINTS.officeHls ? "s" : baseUrl === ENDPOINTS.wallsHls ? "walls" : "floor";
  let mediaSequence = null;
  let targetDuration = null;
  let pendingDuration = false;
  let programDateTime = null;
  const segments = [];
  for (const line of lines) {
    if (line.startsWith("#EXT-X-MEDIA-SEQUENCE:")) {
      const v = Number(line.slice("#EXT-X-MEDIA-SEQUENCE:".length).trim());
      if (mediaSequence !== null || !/^#EXT-X-MEDIA-SEQUENCE:\d+$/.test(line) || !Number.isSafeInteger(v)) valid = false;
      else mediaSequence = v;
    } else if (line.startsWith("#EXT-X-TARGETDURATION:")) {
      const v = Number(line.slice("#EXT-X-TARGETDURATION:".length).trim());
      if (targetDuration !== null || !Number.isSafeInteger(v) || v <= 0) valid = false;
      else targetDuration = v;
    } else if (line.startsWith("#EXTINF:")) {
      // Both stations use fixed-length pieces. Each URL must have its own duration.
      const duration = /^#EXTINF:(\d+(?:\.\d+)?),/.exec(line);
      if (pendingDuration || !duration || Number(duration[1]) !== targetDuration) valid = false;
      pendingDuration = true;
    } else if (line.startsWith("#EXT-X-PROGRAM-DATE-TIME:") && !programDateTime) {
      programDateTime = line.slice("#EXT-X-PROGRAM-DATE-TIME:".length).trim();
    } else if (!line.startsWith("#")) {
      if (!pendingDuration) valid = false;
      pendingDuration = false;
      try {
        const segment = new URL(line, baseUrl);
        // These stations publish consecutive numbered pieces on the playlist origin.
        // Reject a bad entry even if another good piece follows it. Never log its URL.
        const expected = new URL(`${directory}/${mediaSequence + segments.length}.ts`, baseUrl);
        if (mediaSequence === null || !isOwnEndpoint(segment) || segment.href !== expected.href) {
          valid = false;
        } else {
          segments.push(segment.href);
        }
      } catch {
        valid = false;
      }
    }
  }
  const lastSegment = segments.at(-1) ?? null;
  const lastSeq = lastSegment ? mediaSequence + segments.length - 1 : null;
  if (!targetDuration || !segments.length || pendingDuration) valid = false;
  return { valid, mediaSequence, targetDuration, programDateTime, segments, lastSegment, lastSeq };
}

/** Validate raw MPEG-TS bytes: whole 188-byte packets with 0x47 sync bytes. */
export function isValidMpegTs(bytes) {
  if (!(bytes instanceof Uint8Array)) return false;
  if (bytes.length <= 188 || bytes.length % 188 !== 0) return false;
  for (let i = 0; i < bytes.length; i += 188) if (bytes[i] !== 0x47) return false;
  return true;
}

/** Evaluate one HLS feed (playlist + latest TS segment fetch). */
export function evaluateHls({
  id,
  group = "core",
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
      group,
      status: "fail",
      summary: `playlist ${playlistError ? `error (${playlistError})` : `HTTP ${playlistStatus}`}`,
      details: { playlistUrl, playlistStatus, playlistError: playlistError ?? null },
    };
  }
  const parsed = parseM3u8(playlistText, playlistUrl);
  if (!parsed.valid || !parsed.segments.length) {
    return {
      id,
      group,
      status: "fail",
      summary: "invalid live playlist or unexpected segment URL or sequence",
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
      group,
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
    // Walls lists the current 30-second piece. Office and Floor list the last completed one.
    const walls = playlistUrl === ENDPOINTS.wallsHls;
    const seg = walls ? CLOCK.wallsSeg : CLOCK.seg;
    const expectedLast = Math.floor((nowMs / 1000 - CLOCK.start) / seg) - (walls ? 0 : 1);
    clockDriftPieces = expectedLast - parsed.lastSeq;
    if (parsed.targetDuration !== seg || Math.abs(clockDriftPieces * seg) > THRESHOLDS.clockDriftWarnSec) {
      if (status === "ok") status = "warn";
      if (parsed.targetDuration !== seg) warnings.push(`unexpected target duration ${parsed.targetDuration}s`);
      if (clockDriftPieces) warnings.push(`clock drift ${clockDriftPieces} pieces (${clockDriftPieces * seg}s)`);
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
    group,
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

/** The separate artist catalogue can include clips awaiting a slot in the film. */
export function evaluateWallsPieces({ status, json, error }) {
  if (error || status !== 200 || !json || !Array.isArray(json.pieces)) {
    return {
      id: "walls/pieces",
      group: "core",
      status: "fail",
      summary: error ? `error (${error})` : `invalid pieces.json (HTTP ${status})`,
      details: { url: ENDPOINTS.wallsPieces, status },
    };
  }
  const count = json.pieces.length;
  const missingBy = json.pieces.filter((p) => typeof p?.by !== "string" || !p.by.trim()).length;
  if (count === 0) {
    return {
      id: "walls/pieces",
      group: "core",
      status: "fail",
      summary: "empty artist catalogue",
      details: { url: ENDPOINTS.wallsPieces, count, missingBy },
    };
  }
  return {
    id: "walls/pieces",
    group: "core",
    status: missingBy > 0 ? "warn" : "ok",
    summary: missingBy ? `${count} pieces, ${missingBy} missing artist credit` : `${count} pieces with artist credits`,
    details: { url: ENDPOINTS.wallsPieces, count, missingBy },
  };
}

// Read the UTC timestamps emitted by functions/guide.xml.js. The guide is cached
// for 10 minutes, so allow that interval plus a minute for delivery and clock skew.
function guideCoverage(xml, channel, nowMs) {
  const utc = (s) => Date.parse(s?.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d) \+0000$/, "$1-$2-$3T$4:$5:$6Z"));
  let count = 0, through = nowMs, invalid = false;
  for (const [tag] of xml.matchAll(/<programme\b[^>]*>/g)) {
    if (!tag.includes(`channel="${channel}.officenoun"`)) continue;
    count++;
    const start = utc(/\bstart="([^"]+)"/.exec(tag)?.[1]);
    const stop = utc(/\bstop="([^"]+)"/.exec(tag)?.[1]);
    if (!(start < stop) || start > through) invalid = true;
    else through = Math.max(through, stop);
  }
  return { count, through: new Date(through).toISOString(), complete: !invalid && through >= nowMs + 86_400_000 - 660_000 };
}

/** Check the published HTML and fixed first-party image without following links in the page. */
export function evaluateFloorWatch(page, card) {
  const html = decode(page.bytes);
  const hasPlayer = html.includes('id="ch-floor" aria-pressed="true"') && html.includes(ENDPOINTS.floorHls);
  const hasPreview = html.includes(`property="og:url" content="${ENDPOINTS.floorPage}"`) &&
    html.includes(`property="og:image" content="${ENDPOINTS.floorCard}"`);
  const image = Buffer.from(card.bytes ?? []);
  const hasCard = !card.error && card.status === 200 && image.length > 32 &&
    image.toString("hex", 0, 8) === "89504e470d0a1a0a" && image.toString("ascii", 12, 16) === "IHDR" &&
    image.readUInt32BE(16) === 1200 && image.readUInt32BE(20) === 630 &&
    image.subarray(-8, -4).toString("ascii") === "IEND";
  const missing = [!hasPlayer && "Floor player", !hasPreview && "preview metadata", !hasCard && "1200×630 card"].filter(Boolean);
  const unavailable = page.error || page.status !== 200;
  return {
    id: "surface/floor", group: "core",
    status: unavailable ? "fail" : missing.length ? "warn" : "ok",
    summary: unavailable ? "watch link unavailable" : missing.length ? "missing " + missing.join(", ") : "Floor player and share card present",
    details: { url: ENDPOINTS.floorPage, status: page.status, hasPlayer, hasPreview, hasCard },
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
  nowMs = Date.now(),
}) {
  const checks = [];

  if (liveError || liveStatus !== 200) {
    checks.push({
      id: "surface/live",
      group: "core",
      status: "fail",
      summary: liveError ? `error (${liveError})` : `HTTP ${liveStatus}`,
      details: { url: ENDPOINTS.livePage, status: liveStatus },
    });
  } else {
    const hasOffice = liveHtml.includes(ENDPOINTS.officeHls);
    const hasWalls = liveHtml.includes(ENDPOINTS.wallsHls);
    const hasFloor = liveHtml.includes(ENDPOINTS.floorHls) && liveHtml.includes('id="ch-floor"');
    const hasTv = liveHtml.includes(ENDPOINTS.tvM3u);
    const missing = [!hasOffice && "office.m3u8", !hasWalls && "walls.m3u8", !hasFloor && "floor feed or selector", !hasTv && "tv.m3u"].filter(Boolean);
    checks.push({
      id: "surface/live",
      group: "core",
      status: missing.length ? "warn" : "ok",
      summary: missing.length ? `HTTP 200, missing refs: ${missing.join(", ")}` : "HTTP 200 (office, walls, floor, tv.m3u linked)",
      details: { url: ENDPOINTS.livePage, hasOffice, hasWalls, hasFloor, hasTv },
    });
  }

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
    const hasGuide = text.includes(ENDPOINTS.guideXml);
    const addresses = text.split(/\r?\n/).map((line) => line.trim());
    const hasOffice = addresses.includes(ENDPOINTS.officeHls);
    const hasWalls = addresses.includes(ENDPOINTS.wallsHls);
    const missing = [!okHeader && "#EXTM3U", !hasGuide && "guide.xml", !hasOffice && "office.m3u8", !hasWalls && "walls.m3u8"].filter(Boolean);
    checks.push({
      id: "surface/tv-m3u",
      group: "core",
      status: !okHeader || !hasOffice ? "fail" : missing.length ? "warn" : "ok",
      summary: missing.length ? `missing ${missing.join(", ")}` : "2 channels + XMLTV guide linked",
      details: { url: ENDPOINTS.tvM3u, okHeader, hasGuide, hasOffice, hasWalls },
    });
  }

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
    const hasTvRoot = /<tv[\s>]/.test(xml) && xml.includes("</tv>");
    const office = guideCoverage(xml, "office", nowMs);
    const walls = guideCoverage(xml, "walls", nowMs);
    const officeProgs = office.count, wallsProgs = walls.count;
    const total = officeProgs + wallsProgs;
    const short = [!office.complete && "office", !walls.complete && "walls"].filter(Boolean);
    const status = !hasTvRoot || total === 0 ? "fail" : short.length ? "warn" : "ok";
    checks.push({
      id: "surface/guide-xml",
      group: "core",
      status,
      summary: `${total} programmes (office=${officeProgs}, walls=${wallsProgs})` +
        (short.length ? `, incomplete 24h coverage for ${short.join(", ")}` : ""),
      details: { url: ENDPOINTS.guideXml, hasTvRoot, officeProgs, wallsProgs, total, office, walls },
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
    .filter(Boolean)
    .map((g) => ({ atMs: Date.parse(g.at), at: g.at, local: g.local, title: String(g.title ?? "").trim() }))
    .filter((g) => Number.isFinite(g.atMs) && g.atMs < horizonEnd && g.title);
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
  const statusVal = !hasState || shy || !okSources ? "warn" : "ok";
  const parts = [
    hasState ? "live state present" : "state null (film fallback)",
    shy ? "shy=true (upstream rate-limited)" : null,
    who.length ? `sources ${okSources}/${who.length} ok` : "no source diagnostics",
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

// Only accept the relay's own messages. Never echo user-supplied log lines or paths.
const HEARTBEAT_RE = /^up (\d+) minutes, piece (\d+)(?: \((\d+) s behind\))? and (\d+) in hand\. slowest piece (\d+(?:\.\d+)?) s\. (\d+) went round again$/;
const ENDED_RE = /^the other end (?:hung up|stopped listening) after \d+ minutes\. (dialing again\.|not dialing again\.|that's enough for one hour\. stopping\.|nobody's answering\. stopping\.)$/;

/** Report local sender evidence only. A successful write to ffmpeg cannot prove public playback. */
export function evaluateRelayLog({ text, mtimeMs, error, nowMs = Date.now() }) {
  const result = (status, summary, details = {}) => ({ id: "relay/log", group: "advisory", status, summary, details });
  if (error) return result("warn", "cannot read relay log");
  if (!text?.trim()) return result("warn", "relay log is empty");

  let state = "unknown", heartbeat = null, jumps = 0, redials = 0, attempts = null, replaying = false;
  let reason = "";
  for (const line of text.split(/\r?\n/)) {
    const msg = /^\d{2}:\d{2}:\d{2} (.*)$/.exec(line)?.[1];
    if (!msg) continue;
    const end = ENDED_RE.exec(msg);
    const hb = HEARTBEAT_RE.exec(msg);
    if (msg === "on air") {
      // The relay announces this before handing ffmpeg its first piece.
      state = "starting";
      heartbeat = null;
      jumps = redials = 0;
      attempts = null;
      replaying = false;
    } else if (/^reconnect attempt \d+$/.test(msg)) {
      // Older versions reported only successful reconnections.
      attempts = (attempts ?? 0) + 1;
      state = "reconnecting";
      heartbeat = null;
    } else if (end?.[1] === "dialing again.") {
      state = "reconnecting";
      heartbeat = null;
    } else if (end || /^stopped after \d+ minutes\.$/.test(msg)) {
      state = "stopped";
      reason = end?.[1] ?? "operator stop";
    } else if (msg.startsWith("they picked up again.")) {
      state = "reconnected";
      heartbeat = null;
      redials++;
    } else if (msg.startsWith("nothing in hand after piece ")) {
      replaying = true;
    } else if (msg.startsWith("back to the show at piece ")) {
      replaying = false;
    } else if (/^fell \d+ seconds behind - jumping from piece /.test(msg)) {
      jumps++;
    } else if (hb && state !== "stopped" && state !== "reconnecting") {
      state = "heartbeat";
      heartbeat = {
        upMin: Number(hb[1]), piece: Number(hb[2]), lagSec: hb[3] === undefined ? null : Number(hb[3]),
        held: Number(hb[4]), slowestSec: Number(hb[5]), repeats: Number(hb[6]),
      };
    }
  }

  const ageSec = Number.isFinite(mtimeMs) ? Math.round((nowMs - mtimeMs) / 1000) : null;
  const details = { state, heartbeat, jumps, redials, attempts, replaying, ageSec };
  if (state === "stopped") return result("off", "relay stopped (" + reason + ")", details);
  if (state === "unknown") return result("warn", "no relay heartbeat or start found", details);
  if (!heartbeat) return result("warn", state + ", awaiting relay heartbeat", details);

  const { piece, lagSec, held, repeats } = heartbeat;
  const warnings = [];
  // relay.py computes lag from the absolute piece time. This remains reliable across
  // midnight, log copies and subsequent diagnostic writes, unlike the file mtime.
  const pieceAge = Math.floor(nowMs / 1000) - (CLOCK.start + piece * CLOCK.seg);
  const heartbeatAge = lagSec === null ? ageSec : pieceAge - lagSec;
  details.heartbeatAgeSec = heartbeatAge;
  if (ageSec > THRESHOLDS.relayHeartbeatStaleSec) warnings.push("log stale");
  if (heartbeatAge === null || heartbeatAge < -5) warnings.push("cannot verify heartbeat time");
  if (heartbeatAge > THRESHOLDS.relayHeartbeatStaleSec) warnings.push("stale heartbeat");
  if (lagSec === null && pieceAge > THRESHOLDS.relayHeartbeatStaleSec + CLOCK.serverCutoffPieces * CLOCK.seg) {
    warnings.push("legacy heartbeat reports an old piece");
  }
  if (replaying) warnings.push("repeating buffered footage");
  if (lagSec >= THRESHOLDS.relayLagWarnSec) warnings.push("lag " + lagSec + "s, near the 20m cutoff");
  const status = lagSec >= THRESHOLDS.relayLagFailSec ? "fail" : warnings.length ? "warn" : "ok";
  const summary = [
    "last local heartbeat" + (heartbeatAge === null ? "" : " " + heartbeatAge + "s ago"),
    "piece " + piece + (lagSec === null ? "" : " (" + lagSec + "s behind)"),
    held + " in hand", "repeats=" + repeats, "jumps=" + jumps, "redials=" + redials,
    ...(attempts === null ? [] : ["attempts=" + attempts]), ...warnings,
  ].join(", ");
  return result(status, summary, details);
}

async function fetchTimed(fetchImpl, url, { timeoutMs = 10_000 } = {}) {
  if (!isOwnEndpoint(url)) {
    return { status: null, ms: 0, error: "blocked non-first-party URL" };
  }
  const t0 = performance.now();
  try {
    // Validate before sending. Checking res.url after fetch follows a redirect is too late.
    const res = await fetchImpl(url, { headers: { "user-agent": UA }, redirect: "error", signal: AbortSignal.timeout(timeoutMs) });
    const bytes = new Uint8Array(await res.arrayBuffer());
    return { status: res.status, headers: res.headers, bytes, ms: performance.now() - t0, error: null };
  } catch (err) {
    return { ok: false, status: null, headers: null, bytes: new Uint8Array(0), ms: performance.now() - t0, error: String(err?.message || err).slice(0, 120) };
  }
}

const decode = (bytes) => new TextDecoder().decode(bytes);

async function probeHls(fetchImpl, id, playlistUrl, { group = "core", checkClock = false, timeoutMs = 10_000, nowMs }) {
  const pl = await fetchTimed(fetchImpl, playlistUrl, { timeoutMs });
  if (pl.error || pl.status !== 200) {
    return evaluateHls({ id, group, playlistUrl, playlistStatus: pl.status, playlistError: pl.error, nowMs, checkClock });
  }
  const playlistText = decode(pl.bytes);
  const parsed = parseM3u8(playlistText, playlistUrl);
  if (!parsed.valid || !parsed.lastSegment) {
    return evaluateHls({ id, group, playlistUrl, playlistStatus: pl.status, playlistText, nowMs, checkClock });
  }
  const seg = await fetchTimed(fetchImpl, parsed.lastSegment, { timeoutMs });
  return evaluateHls({
    id,
    group,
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
  const { stdout } = await execFileAsync("git", ["rev-list", "--left-right", "--oneline", "origin/live...origin/live-next"], {
    timeout: 5000, env: { ...process.env, GIT_NO_LAZY_FETCH: "1" },
  });
  return stdout;
}

export async function readRelayTail(path) {
  // A 24/7 log can be very large. Read one bounded tail from one file even during rotation.
  const file = await open(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const info = await file.stat();
    if (!info.isFile()) throw new Error("expected a regular log file");
    // Read one extra byte so a line starting exactly at the boundary survives.
    const start = Math.max(0, info.size - 64 * 1024 - 1);
    const buffer = Buffer.alloc(info.size - start);
    const { bytesRead } = await file.read(buffer, 0, buffer.length, start);
    const tail = buffer.toString("utf8", 0, bytesRead);
    return { text: info.size > 64 * 1024 ? tail.replace(/^[^\n]*(?:\n|$)/, "") : tail, mtimeMs: info.mtimeMs };
  } finally {
    await file.close();
  }
}

/** Run the full first-party 24/7 health check suite. Supports injected I/O for offline testing. */
export async function runChecks({
  fetchImpl = globalThis.fetch,
  gitExec = defaultGitRevList,
  relayLogPath = null,
  readRelayLog = readRelayTail,
  nowMs = Date.now(),
  skipGit = false,
  timeoutMs = 10_000,
} = {}) {
  const [
    officeHls,
    floorHls,
    floorNextHls,
    wallsHls,
    wallsPiecesRes,
    liveRes,
    floorPageRes,
    floorCardRes,
    tvRes,
    guideRes,
    nowRes,
    floorCheckRes,
    gitRes,
    relayLogRes,
  ] = await Promise.all([
    probeHls(fetchImpl, "hls/office", ENDPOINTS.officeHls, { group: "core", checkClock: true, timeoutMs, nowMs }),
    probeHls(fetchImpl, "hls/floor", ENDPOINTS.floorHls, { group: "core", checkClock: true, timeoutMs, nowMs }),
    probeHls(fetchImpl, "hls/floor-next", ENDPOINTS.floorNextHls, { group: "advisory", checkClock: true, timeoutMs, nowMs }),
    probeHls(fetchImpl, "hls/walls", ENDPOINTS.wallsHls, { group: "core", checkClock: true, timeoutMs, nowMs }),
    fetchTimed(fetchImpl, ENDPOINTS.wallsPieces, { timeoutMs }),
    fetchTimed(fetchImpl, ENDPOINTS.livePage, { timeoutMs }),
    fetchTimed(fetchImpl, ENDPOINTS.floorPage, { timeoutMs }),
    fetchTimed(fetchImpl, ENDPOINTS.floorCard, { timeoutMs }),
    fetchTimed(fetchImpl, ENDPOINTS.tvM3u, { timeoutMs }),
    fetchTimed(fetchImpl, ENDPOINTS.guideXml, { timeoutMs }),
    fetchTimed(fetchImpl, ENDPOINTS.liveNow, { timeoutMs }),
    fetchTimed(fetchImpl, ENDPOINTS.floorCheck, { timeoutMs }),
    skipGit
      ? Promise.resolve({ skipped: true })
      : gitExec().then((stdout) => ({ stdout }), (err) => ({ error: String(err?.message || err).split("\n")[0].slice(0, 120) })),
    relayLogPath ? readRelayLog(relayLogPath).catch(() => ({ error: true })) : null,
  ]);

  const parseJson = (res) => {
    if (res.error || res.status !== 200) return { json: null, error: res.error };
    try { return { json: JSON.parse(decode(res.bytes)), error: null }; } catch (e) { return { json: null, error: e.message }; }
  };
  const wallsPieces = parseJson(wallsPiecesRes);
  const nowParsed = parseJson(nowRes);
  const floorCheckParsed = parseJson(floorCheckRes);

  const checks = [
    officeHls,
    floorHls,
    floorNextHls,
    wallsHls,
    evaluateWallsPieces({ status: wallsPiecesRes.status, json: wallsPieces.json, error: wallsPieces.error }),
    evaluateFloorWatch(floorPageRes, floorCardRes),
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
      nowMs,
    }),
    evaluateSchedule({ status: nowRes.status, json: nowParsed.json, error: nowParsed.error, nowMs }),
    evaluateFloorNumbers({ status: floorCheckRes.status, json: floorCheckParsed.json, error: floorCheckParsed.error }),
    evaluateBranchParity(gitRes),
  ];

  if (relayLogRes) {
    checks.push(evaluateRelayLog({ ...relayLogRes, nowMs }));
  }

  const counts = { ok: 0, warn: 0, off: 0, fail: 0, skip: 0 };
  for (const c of checks) counts[c.status] = (counts[c.status] ?? 0) + 1;
  const coreOk = checks.filter((c) => c.group === "core").every((c) => c.status !== "fail");
  const strictOk = counts.fail === 0 && counts.warn === 0 && counts.off === 0;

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

const usage = "Usage: node scripts/streams/check.mjs [--json] [--no-git] [--strict] [--relay-log <path>] [--timeout <ms>]";

async function cli(argv) {
  let options;
  try {
    options = parseArgs({ args: argv, options: {
      json: { type: "boolean" }, strict: { type: "boolean" }, "no-git": { type: "boolean" },
      "relay-log": { type: "string" }, timeout: { type: "string", default: "10000" },
      help: { type: "boolean", short: "h" },
    } }).values;
  } catch {
    console.error(usage);
    return 2;
  }
  if (options.help) {
    console.log(usage);
    return 0;
  }
  const timeoutMs = Number(options.timeout);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 2_147_483_647 || options["relay-log"] === "") {
    console.error(usage);
    return 2;
  }
  const report = await runChecks({ skipGit: options["no-git"], relayLogPath: options["relay-log"], timeoutMs });
  console.log(options.json ? JSON.stringify(report, null, 2) : formatReport(report));
  return (options.strict ? report.strictOk : report.coreOk) ? 0 : 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = await cli(process.argv.slice(2));
}
