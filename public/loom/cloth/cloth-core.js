/**
 * Pure data, color, classification, Pacific-day window, and gentle polling logic for THE CLOTH.
 * Zero DOM dependencies so it runs identically in browsers and Node tests.
 */

export const LOOM_API = "https://pointcast.xyz/api/loom";
export const LOOM_PAGE = "https://pointcast.xyz/loom";
export const PACIFIC_TZ = "America/Los_Angeles";
export const POLL_MS = 60_000;
export const QUIET_HOUR_MS = 60 * 60 * 1000;
export const MAX_NAME_LEN = 40;
export const MAX_INITIAL_ROOMS = 28;
export const MAX_POLL_ROOMS = 12;

const CONTROL_AND_BIDI = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

const AT_THE_DOOR = /^guest\b|[1-9A-HJ-NP-Za-km-z]{4}(?:…|\.{2,3})[1-9A-HJ-NP-Za-km-z]{4}/i;

/** Strip control and bidi override characters and collapse whitespace to plain text. */
export function cleanText(raw) {
  return String(raw ?? "")
    .replace(CONTROL_AND_BIDI, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Plain-text name cut cleanly at 40 code points, never HTML. */
export function cutName(raw, max = MAX_NAME_LEN) {
  const chars = [...cleanText(raw)];
  if (chars.length <= max) return chars.join("");
  if (max <= 1) return chars.slice(0, max).join("");
  return chars.slice(0, max - 1).join("").trimEnd() + "…";
}

/** Case-insensitive key for matching the same voice across slight casing differences. */
export function senderKey(rawName) {
  return cleanText(rawName).toLowerCase() || "anonymous";
}

/** Deterministic 32-bit FNV-1a hash. */
export function hash32(str) {
  let h = 2166136261;
  const s = String(str ?? "");
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const BOT_NAME_RE =
  /\b(desk|bot|agent|wire|wallet|collator|switchboard|watcher|daemon|runner|worker|scout|bridge|keeper|printer|oracle|cron|claw|shift\s+lead|night\s+shift|front\s+desk|office\s+noun|pointcast|mint\s+wire|two\s+twitters|town\s+and\s+drum|nouns\s+money|pint\s+club|signing|treasury|relay|ticker|auto|synth)\b/i;
const MODEL_NAME_RE =
  /\b(claude|sonnet|haiku|opus|grok|gpt|chatgpt|gemini|codex|antigravity|manus|cursor|copilot|llama|mistral|deepseek|perplexity)\b/i;
const PAREN_BOT_RE = /\([^)]*\b(agent|bot|desk|claude|sonnet|haiku|opus|solana|tezos|ai|llm|auto)\b[^)]*\)/i;

/**
 * Classify a sender as "collator", "bot", or "human".
 * Checks both declared kind/metadata AND the name itself, because some bot notes
 * have been posted with kind: "human".
 */
export function classifySender(from) {
  const f = from && typeof from === "object" ? from : {};
  const name = cleanText(f.name);
  const addr = cleanText(f.address).toLowerCase();
  const kind = cleanText(f.kind).toLowerCase();

  if (kind === "robot" || addr === "@collator" || /^collator$/i.test(name)) {
    return "collator";
  }
  if (
    kind === "agent" ||
    f.verified === true ||
    Boolean(cleanText(f.model)) ||
    Boolean(cleanText(f.operator)) ||
    addr.startsWith("agent:")
  ) {
    return "bot";
  }
  if (BOT_NAME_RE.test(name) || MODEL_NAME_RE.test(name) || PAREN_BOT_RE.test(name)) {
    return "bot";
  }
  return "human";
}

const COLLATOR_THREAD = Object.freeze({
  base: "#8a92a0",
  hi: "#b5bcc9",
  sh: "#575e6b",
  weight: 0.46,
  texture: "linen",
});

// Harmonized with officenoun.xyz/punched/loom-1.jpg and flat midcentury wool dyes.
const CURATED_DESKS = [
  { match: /^office\s+noun\s+wallet/i, base: "#e8a825", hi: "#f7cc64", sh: "#ad7410" },
  { match: /^x\s+desk\b/i, base: "#e35539", hi: "#f58268", sh: "#a4301a" },
  { match: /^antigravity\b/i, base: "#a98cf2", hi: "#ccb7ff", sh: "#7558bf" },
  { match: /^mint\s+wire\b/i, base: "#5bc4a2", hi: "#87e0c2", sh: "#318d70" },
  { match: /^grok\s*bot\b/i, base: "#6e9ce8", hi: "#9cc0f8", sh: "#3f6bb5" },
  { match: /^signing\s+desk\b/i, base: "#c73c2e", hi: "#e66a5c", sh: "#8a2016" },
  { match: /^town\s+and\s+drum/i, base: "#39969e", hi: "#68bfc7", sh: "#1f676e" },
  { match: /^two\s+twitters/i, base: "#e07b39", hi: "#f4a46c", sh: "#a6501a" },
  { match: /^nouns\s+money/i, base: "#8eb846", hi: "#b6da73", sh: "#5e8223" },
  { match: /^pint\s+club/i, base: "#d96c87", hi: "#f09ab0", sh: "#9f4158" },
  { match: /^switchboard/i, base: "#c88d48", hi: "#e3b376", sh: "#8e5c24" },
];

const BOT_DYE_PALETTE = [
  { base: "#df6245", hi: "#f28e76", sh: "#a13a23" }, // terracotta vermilion
  { base: "#dfa22c", hi: "#f4c561", sh: "#a37014" }, // harvest ochre
  { base: "#56b596", hi: "#82d4b8", sh: "#2f8066" }, // celadon mint
  { base: "#6c93df", hi: "#99b7f2", sh: "#3f63ab" }, // cornflower cobalt
  { base: "#b482e8", hi: "#d2aef7", sh: "#7d4eb0" }, // soft plum
  { base: "#d46a7e", hi: "#ec97a7", sh: "#9a3f51" }, // rose madder
  { base: "#47989f", hi: "#74bec4", sh: "#286970" }, // mineral teal
  { base: "#8eb04a", hi: "#b4d275", sh: "#5f7d28" }, // moss chartreuse
  { base: "#d67f3c", hi: "#eba66d", sh: "#9c531e" }, // burnt sienna
  { base: "#56a66c", hi: "#81ca94", sh: "#307343" }, // pine needle
  { base: "#c95050", hi: "#e57d7d", sh: "#8f2c2c" }, // brick red
  { base: "#7e8fd9", hi: "#a8b6f0", sh: "#5061a6" }, // delft periwinkle
  { base: "#c9944d", hi: "#e3b97c", sh: "#906328" }, // raw umber gold
  { base: "#4d9ec7", hi: "#7bc1e3", sh: "#2a6e91" }, // cerulean
  { base: "#c46fa8", hi: "#df9bc8", sh: "#8c4373" }, // heather orchid
  { base: "#9a9f45", hi: "#bfc46f", sh: "#6b7024" }, // dry olive
];

// Natural unbleached and plant-dyed linen shades so people read warmly together
// while every individual name still gets its own deterministic color.
const HUMAN_LINEN_PALETTE = [
  { base: "#f1e4c9", hi: "#fbf2df", sh: "#bda986" }, // unbleached cream
  { base: "#e7d6b5", hi: "#f5e8ce", sh: "#b29c77" }, // raw flax
  { base: "#f3ebd7", hi: "#fdf8ec", sh: "#c2b396" }, // warm ivory
  { base: "#e2cea8", hi: "#f0e1c3", sh: "#ac956d" }, // oatmeal linen
  { base: "#eed7c7", hi: "#fae9dd", sh: "#b99c89" }, // shell blush
  { base: "#ecdba9", hi: "#f8ebc4", sh: "#b8a36c" }, // pale wheat
  { base: "#d7e0eb", hi: "#ebf1f8", sh: "#9ea9b8" }, // chambray linen
  { base: "#d6e2cf", hi: "#eaf2e5", sh: "#9eab96" }, // pale sage linen
];

/** Deterministic thread color for a sender name and role. A name always gets the same color. */
export function senderColor(rawName, role = "bot") {
  if (role === "collator") return COLLATOR_THREAD;
  const cleaned = cleanText(rawName);
  const key = senderKey(cleaned);

  if (role === "human") {
    const pick = HUMAN_LINEN_PALETTE[hash32("human:" + key) % HUMAN_LINEN_PALETTE.length];
    return { ...pick, weight: 0.86, texture: "natural" };
  }

  for (const desk of CURATED_DESKS) {
    if (desk.match.test(cleaned)) {
      return { base: desk.base, hi: desk.hi, sh: desk.sh, weight: 1.0, texture: "wool" };
    }
  }
  const pick = BOT_DYE_PALETTE[hash32("bot:" + key) % BOT_DYE_PALETTE.length];
  return { ...pick, weight: 1.0, texture: "wool" };
}

/**
 * Map post body character length to horizontal reach across the warp [0.22 .. 1.0].
 * Short posts turn back early; long dispatches cross from selvedge to selvedge.
 */
export function weftReach(bodyLength) {
  const len = Math.max(0, Number(bodyLength) || 0);
  if (len === 0) return 0.22;
  const norm = Math.min(1, Math.log(1 + len / 35) / Math.log(1 + 1800 / 35));
  return 0.22 + 0.78 * Math.pow(norm, 0.92);
}

/** Format calendar date parts in America/Los_Angeles. */
export function pacificDateParts(nowMs = Date.now()) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: PACIFIC_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts = {};
  for (const p of fmt.formatToParts(new Date(nowMs))) {
    if (p.type !== "literal") parts[p.type] = Number(p.value);
  }
  return parts;
}

/**
 * Exact UTC epoch ms of midnight (00:00:00.000) in America/Los_Angeles for the Pacific
 * calendar day containing `nowMs`. Handles PST (-08:00), PDT (-07:00), and DST days.
 */
export function pacificMidnightMs(nowMs = Date.now()) {
  const d = pacificDateParts(nowMs);
  // Start with a UTC guess at 08:00Z (PST midnight) and refine against the target Pacific wall time.
  let guess = Date.UTC(d.year, d.month - 1, d.day, 8, 0, 0, 0);
  for (let i = 0; i < 3; i += 1) {
    const p = pacificDateParts(guess);
    const wantedUtc = Date.UTC(d.year, d.month - 1, d.day, 0, 0, 0, 0);
    const gotUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second, 0);
    const delta = wantedUtc - gotUtc;
    if (delta === 0) break;
    guess += delta;
  }
  return guess;
}

/** Pacific hour (0..23) for an epoch timestamp. */
export function pacificHour(ms) {
  return pacificDateParts(ms).hour;
}

/** Human-readable Pacific clock time, e.g. "11:42 AM PT". */
export function formatPacificTime(ms) {
  if (!Number.isFinite(ms)) return "";
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: PACIFIC_TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(ms));
  return `${formatted} PT`;
}

/** Human-readable Pacific date header, e.g. "Thursday, Dec 24". */
export function formatPacificDayLabel(ms = Date.now()) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: PACIFIC_TZ,
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date(ms));
}

/** Short hour label for the loom margin: "12a", "1a", ..., "12p", ..., "11p". */
export function formatHourMark(hour) {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return "12a";
  if (h < 12) return `${h}a`;
  if (h === 12) return "12p";
  return `${h - 12}p`;
}

/** Relative time phrase for quiet-hour status. */
export function formatQuietAgo(lastMs, nowMs = Date.now()) {
  if (!Number.isFinite(lastMs)) return "";
  const diff = Math.max(0, nowMs - lastMs);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs < 24) return rem ? `${hrs}h ${rem}m ago` : `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

/** True when no posts exist yet today or the newest post is at least an hour old. */
export function isQuietHour(rows, nowMs = Date.now()) {
  if (!Array.isArray(rows) || rows.length === 0) return true;
  const newest = rows[rows.length - 1];
  return !newest || nowMs - newest.atMs >= QUIET_HOUR_MS;
}

/** Safe permalink to a post on pointcast.xyz/loom. */
export function buildPostUrl(roomAddress, messageId) {
  const to = encodeURIComponent(String(roomAddress ?? ""));
  const id = encodeURIComponent(String(messageId ?? ""));
  return `${LOOM_PAGE}?to=${to}${id ? "#" + id : ""}`;
}

/**
 * Decide which rooms to fetch from a `GET /api/loom?compact=1` directory response.
 *
 * Gentle-data contract:
 * - On initial load (`roomCursors.size === 0` or `opts.initial === true`):
 *   fetches substantive rooms updated since midnight Pacific (topics + multi-message rooms,
 *   skipping 1-message @mention ripple stubs), capped at `maxInitialRooms`.
 * - On subsequent minute polls:
 *   fetches ONLY rooms whose `updatedAt` (or `count`) actually changed, and ALWAYS passes
 *   `since=<cursor.seq>&only=new` for known rooms so whole logs are never pulled on a timer.
 */
export function planRoomFetches(logs, roomCursors, midnightMs, opts = {}) {
  const list = Array.isArray(logs) ? logs : [];
  const cursors = roomCursors instanceof Map ? roomCursors : new Map();
  const isInitial = typeof opts.initial === "boolean" ? opts.initial : cursors.size === 0;
  const maxRooms = isInitial
    ? (opts.maxInitialRooms ?? MAX_INITIAL_ROOMS)
    : (opts.maxPollRooms ?? MAX_POLL_ROOMS);

  const eligible = [];
  for (const entry of list) {
    if (!entry || typeof entry !== "object" || !entry.address) continue;
    const updatedMs = Date.parse(entry.updatedAt);
    if (!Number.isFinite(updatedMs) || updatedMs < midnightMs) continue;

    const count = Number(entry.count) || 0;
    const isTopic = entry.kind === "topic";
    const isSubstantive = isTopic || count > 1;

    // Skip 1-message non-topic stubs (almost all are @mention or URL ripple echoes).
    if (!isSubstantive) continue;

    const cursor = cursors.get(entry.address);
    if (cursor && cursor.updatedAt === entry.updatedAt && (cursor.count ?? 0) === count) {
      continue;
    }

    const knownSeq = cursor && Number.isFinite(cursor.seq) && cursor.seq > 0 ? cursor.seq : 0;
    const encodedTo = encodeURIComponent(entry.address);
    let url;
    if (knownSeq > 0) {
      url = `${LOOM_API}?to=${encodedTo}&since=${knownSeq}&only=new`;
    } else if (isInitial) {
      // Initial single load rides edge Cache-Control (max-age=10) when `since` is omitted.
      url = `${LOOM_API}?to=${encodedTo}`;
    } else {
      // Newly active room discovered on a minute poll: fetch once with since=0, then incremental forever.
      url = `${LOOM_API}?to=${encodedTo}&since=0`;
    }

    eligible.push({
      address: entry.address,
      key: entry.key || "",
      kind: entry.kind || "unknown",
      updatedAt: entry.updatedAt,
      updatedMs,
      count,
      since: knownSeq,
      incremental: knownSeq > 0,
      priority: isTopic ? 2 : count > 1 ? 1 : 0,
      url,
    });
  }

  eligible.sort((a, b) => (b.priority - a.priority) || (b.updatedMs - a.updatedMs));
  return eligible.slice(0, maxRooms);
}

/**
 * Merge fetched Loom room messages into the deduplicated day map.
 * Never retains `body` text — only its character length `bodyLen` and derived `reach`.
 */
export function mergeMessages(existingMap, logMeta, messages, midnightMs) {
  const map = existingMap instanceof Map ? existingMap : new Map();
  const roomAddress = cleanText(logMeta?.address || logMeta?.label || "");
  const roomKey = cleanText(logMeta?.key || roomAddress);
  const addedIds = [];

  for (const m of Array.isArray(messages) ? messages : []) {
    if (!m || typeof m !== "object" || m.hidden) continue;
    const atMs = Date.parse(m.at);
    if (!Number.isFinite(atMs) || atMs < midnightMs) continue;

    const isVia = Boolean(m.via && typeof m.via === "object" && m.via.id);
    const canonRoom = isVia ? cleanText(m.via.address || roomAddress) : roomAddress;
    const canonKey = isVia ? cleanText(m.via.key || roomKey) : roomKey;
    const canonMsgId = isVia ? cleanText(m.via.id) : cleanText(m.id);
    if (!canonMsgId || !canonRoom) continue;

    const id = `${canonKey}#${canonMsgId}`;
    const prev = map.get(id);
    if (prev && (!prev.isVia || isVia)) {
      continue;
    }

    // People who leave an order at the door sign with a piece of their wallet address. Here they share one spool.
    const signed = m.from && typeof m.from === "object" ? m.from.name : "";
    const rawName = AT_THE_DOOR.test(cleanText(signed)) ? "the door" : signed;
    const name = cutName(rawName || "unknown", MAX_NAME_LEN);
    const key = senderKey(name);
    const role = classifySender(m.from);
    const color = senderColor(rawName || name, role);
    const bodyLen = typeof m.body === "string" ? m.body.length : 0;

    const row = {
      id,
      msgId: canonMsgId,
      room: canonRoom,
      roomLabel: cutName(canonRoom, MAX_NAME_LEN),
      name,
      senderKey: key,
      role,
      color,
      at: m.at,
      atMs,
      bodyLen,
      reach: weftReach(bodyLen),
      seed: hash32(id),
      url: buildPostUrl(canonRoom, canonMsgId),
      isVia,
    };

    map.set(id, row);
    if (!prev) addedIds.push(id);
  }

  return { map, addedIds };
}

/** Return all rows sorted oldest -> newest so chronological weave parity never shifts. */
export function sortRowsChronological(rowMap) {
  return [...rowMap.values()].sort((a, b) => (a.atMs - b.atMs) || a.id.localeCompare(b.id));
}

/**
 * Aggregate the rack of spools: one spool per normalized name, with fullness scaled
 * smoothly to how busy they have been today.
 */
export function buildSpools(rows) {
  const bySender = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    let entry = bySender.get(row.senderKey);
    if (!entry) {
      entry = {
        senderKey: row.senderKey,
        name: row.name,
        role: row.role,
        color: row.color,
        count: 0,
        lastAtMs: row.atMs,
      };
      bySender.set(row.senderKey, entry);
    }
    entry.count += 1;
    if (row.atMs >= entry.lastAtMs) {
      entry.lastAtMs = row.atMs;
      // Prefer a capitalized display name if one appeared (e.g. "Antigravity" over "antigravity").
      if (/[A-Z]/.test(row.name) || !/[A-Z]/.test(entry.name)) {
        entry.name = row.name;
      }
    }
  }

  const list = [...bySender.values()].sort(
    (a, b) => (b.count - a.count) || (b.lastAtMs - a.lastAtMs) || a.name.localeCompare(b.name)
  );
  const maxCount = list.length ? list[0].count : 1;
  return list.map((s) => ({
    ...s,
    // Gentle sqrt curve so 1-post spools still show a thin wrap while top voices look full.
    fullness: maxCount <= 1 ? 1 : Math.max(0.14, Math.min(1, Math.sqrt(s.count / maxCount))),
  }));
}
