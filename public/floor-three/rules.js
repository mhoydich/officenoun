/* floor three: the clerk's room, 16x16 RLE drawings, and closing time.
   pure module: nothing here touches the DOM or network. */

import { bad } from "../clock/rules.js";
import { ad, unkind } from "../just-now/kind-words.js";
import { unsafe } from "../just-now/last-rules.js";

export const API = "https://pointcast.xyz/api/loom";
export const POST_ROOM = "#floor-three";
export const READ_TASKS_ROOM = "#officenoun-tasks";
export const ARCHIVE_LIMIT = 600;
export const FALLBACK_SEQ = 585;
export const CLOSES_AT = Date.parse("2027-01-01T00:00:00-08:00");
export const GRID = 16;
export const PIXELS = GRID * GRID;
export const MAX_NAME = 10;
export const MAX_RLE_LEN = 320;
export const RLE_PREFIX = "floor3:v1:";
export const HIDE = [];

/* curated 8-color midnight office palette: index 0 is archival paper (blank/erase) */
export const PALETTE = Object.freeze([
  Object.freeze({ id: 0, hex: "#f7f0df", label: "paper" }),
  Object.freeze({ id: 1, hex: "#1c1a24", label: "midnight ink" }),
  Object.freeze({ id: 2, hex: "#c93b2b", label: "lamp red" }),
  Object.freeze({ id: 3, hex: "#e89c31", label: "warm amber" }),
  Object.freeze({ id: 4, hex: "#2f5d8c", label: "night blue" }),
  Object.freeze({ id: 5, hex: "#3a7a5c", label: "desk green" }),
  Object.freeze({ id: 6, hex: "#8a5638", label: "walnut" }),
  Object.freeze({ id: 7, hex: "#d97fa0", label: "rose" })
]);

/* official CC0 Nouns traits from public/office-traits.js for the clerk on floor three */
export const CLERK_TRAITS = Object.freeze({
  head: "head-calendar",
  body: "body-bluegrey",
  accessory: "accessory-pocket-pencil",
  glasses: "glasses-hip-rose"
});

const rot = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
const OFF_TOPIC = new RegExp(
  "(^|[^a-z])(" +
    [
      "pbva", "pbvaf", "gbxra", "gbxraf", "cevpr", "cevprf",
      "jnyyrg", "jnyyrgf", "gvpxre", "gvpxref", "grmbf", "fbynan",
      "pelcgb", "nveqebc", "zrzrpbva", "asg", "asgf", "bowxg",
      "chzc", "fuvyy", "ubqy", "jntzv", "ohl", "fryy", "tvirnjnl"
    ].map(rot).join("|") +
    ")(?![a-z])"
);
const CASH_TAG = /\$[a-z]{2,}/i;
const RLE_SHAPE = /^floor3:v1:(?:[a-h](?:[1-9]\d{0,2})?)+$/;
const RLE_RUN = /([a-h])([1-9]\d{0,2})?/g;
const TASK_ID = /^m_[a-z0-9]{6,20}$/;

export function isClosed(now = Date.now()) {
  const t = Number(now);
  return Number.isFinite(t) && t >= CLOSES_AT;
}

export function closingLine() {
  return "we told her we moved.";
}

export function tidy(raw) {
  return String(raw ?? "").replace(/\s+/g, " ").trim();
}

/** Optional 10-letter name check, filtered through house rules. */
export function check(nameRaw = "") {
  const raw = String(nameRaw ?? "");
  if (/[^\P{Cc}\t\n\r]|[^\P{Cf}\u200d]|[\u2028\u2029]|\p{M}{3,}/u.test(raw)) {
    return { name: "", why: "plain letters and numbers only." };
  }
  const name = tidy(raw);
  if (!name) return { name: "", why: "" };
  if ([...name].length > MAX_NAME) {
    return { name, why: "ten letters or fewer." };
  }
  const norm = name.normalize("NFKC").toLowerCase();
  if (bad(name) || ad(name) || unkind(name) || unsafe(name) || OFF_TOPIC.test(norm) || CASH_TAG.test(name)) {
    return { name, why: "the wall won't take that name. try another, or leave it blank." };
  }
  if (!/^[\p{L}\p{N} .'-]+$/u.test(name) || !/[\p{L}\p{N}]/u.test(name)) {
    return { name, why: "plain letters, numbers, spaces, dots or dashes only." };
  }
  return { name, why: "" };
}

/** Encode a 16x16 grid (length 256, integers 0..7) into deterministic floor3:v1:<rle>. */
export function encodeGrid(cells) {
  if (!cells || typeof cells.length !== "number" || cells.length !== PIXELS) return "";
  let out = RLE_PREFIX;
  let hasInk = false;
  let i = 0;
  while (i < PIXELS) {
    const v = cells[i];
    if (!Number.isInteger(v) || v < 0 || v >= PALETTE.length) return "";
    if (v !== 0) hasInk = true;
    let run = 1;
    while (i + run < PIXELS && cells[i + run] === v) run += 1;
    out += String.fromCharCode(97 + v) + (run > 1 ? String(run) : "");
    i += run;
  }
  if (!hasInk || out.length > MAX_RLE_LEN) return "";
  return out;
}

/** Strictly validate and decode floor3:v1:<rle> into a Uint8Array(256), or null. */
export function decodeGrid(raw) {
  if (typeof raw !== "string" || raw.length < RLE_PREFIX.length + 1 || raw.length > MAX_RLE_LEN) return null;
  if (!RLE_SHAPE.test(raw)) return null;
  const body = raw.slice(RLE_PREFIX.length);
  const out = new Uint8Array(PIXELS);
  let pos = 0;
  let hasInk = false;
  RLE_RUN.lastIndex = 0;
  for (let m = RLE_RUN.exec(body); m; m = RLE_RUN.exec(body)) {
    const color = m[1].charCodeAt(0) - 97;
    if (color < 0 || color >= PALETTE.length) return null;
    const count = m[2] ? Number(m[2]) : 1;
    if (!Number.isInteger(count) || count < 1 || count > PIXELS || pos + count > PIXELS) return null;
    if (color !== 0) hasInk = true;
    out.fill(color, pos, pos + count);
    pos += count;
  }
  if (pos !== PIXELS || !hasInk) return null;
  return out;
}

/** Build the public Loom POST payload targeting ONLY #floor-three. */
export function makeNote(cells, nameRaw = "", promptDay = null) {
  const rle = encodeGrid(cells);
  if (!rle) return { ok: false, why: "draw a little something first." };
  const checked = check(nameRaw);
  if (checked.why) return { ok: false, why: checked.why };
  const lines = [rle];
  if (Number.isInteger(promptDay) && promptDay >= 1 && promptDay <= 31) {
    lines.push(`day:${promptDay}`);
  }
  return {
    ok: true,
    rle,
    name: checked.name,
    day: Number.isInteger(promptDay) && promptDay >= 1 && promptDay <= 31 ? promptDay : null,
    payload: {
      to: POST_ROOM,
      from: { name: checked.name || "somebody", kind: "human" },
      kind: "note",
      body: lines.join("\n")
    }
  };
}

/** Read and validate visitor drawings posted to #floor-three. */
export function readWall(room, hide = HIDE) {
  const messages = Array.isArray(room?.messages) ? room.messages : [];
  const ops = Array.isArray(room?.ops) ? room.ops : [];
  const hiddenIds = new Set([...hide, ...ops.filter((o) => o?.op === "hide").map((o) => o.id)]);
  const seen = new Set();
  const out = [];

  for (const m of messages) {
    if (!m || m.hidden || m.via || m.parent || hiddenIds.has(m.id) || seen.has(m.id)) continue;
    if ((m.from || {}).kind !== "human") continue;
    const body = String(m.body ?? "");
    const rleMatch = /^(floor3:v1:[a-h0-9]+)$/m.exec(body);
    if (!rleMatch) continue;
    const pixels = decodeGrid(rleMatch[1]);
    if (!pixels) continue;
    const at = Date.parse(m.at);
    if (!Number.isFinite(at)) continue;
    const rawName = tidy(m.from?.name);
    const nameCandidate = rawName.toLowerCase() === "somebody" ? "" : rawName;
    const checked = check(nameCandidate);
    if (checked.why) continue;
    const dayMatch = /^day:([1-9]|[12]\d|3[01])$/m.exec(body);
    const day = dayMatch ? Number(dayMatch[1]) : null;
    seen.add(m.id);
    out.push({
      id: String(m.id || `d_${at}`),
      at,
      name: checked.name,
      day,
      rle: rleMatch[1],
      pixels
    });
  }

  return out.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
}

/** Parse read-only #officenoun-tasks counter honestly (PointCast rolls trimmed ops into archive at 600). */
export function parseTasksCounter(room, fallbackSeq = FALLBACK_SEQ) {
  const rawSeq = Number(room?.seq);
  const seq = Number.isInteger(rawSeq) && rawSeq > 0 ? rawSeq : fallbackSeq;
  const remaining = Math.max(0, ARCHIVE_LIMIT - seq);
  const rolled = seq >= ARCHIVE_LIMIT;
  const label = rolled
    ? "day 1 has rolled into the archive."
    : remaining === 1
      ? "1 post until day 1 rolls into the archive."
      : `${remaining} posts until day 1 rolls into the archive.`;
  return { seq, limit: ARCHIVE_LIMIT, remaining, rolled, label };
}

/** Safe validated permalink to a message inside #officenoun-tasks. */
export function taskLink(messageId) {
  const id = String(messageId ?? "").trim();
  if (!TASK_ID.test(id)) return "";
  return `https://pointcast.xyz/loom?to=%23officenoun-tasks#${id}`;
}

/** Decode one official Nouns RLE trait from OFFICE_TRAITS onto a 32x32 grid. */
function paintTrait(grid, trait, palette) {
  if (!trait || typeof trait.data !== "string" || trait.data.length < 12) return;
  const hexPairs = trait.data.slice(2).match(/../g);
  if (!hexPairs) return;
  const bytes = hexPairs.map((h) => parseInt(h, 16));
  const top = bytes[1];
  const right = bytes[2];
  const left = bytes[4];
  let x = left;
  let y = top;
  for (let i = 5; i < bytes.length; i += 2) {
    const run = bytes[i];
    const idx = bytes[i + 1];
    for (let n = 0; n < run; n += 1) {
      if (idx && palette[idx] && y >= 0 && y < 32 && x >= 0 && x < 32) {
        grid[y][x] = palette[idx];
      }
      x += 1;
      if (x >= right) {
        x = left;
        y += 1;
      }
    }
  }
}

/** Build the 32x32 whole pixel Noun grid for the third-floor clerk from OFFICE_TRAITS. */
export function buildClerkGrid(traits) {
  const grid = Array.from({ length: 32 }, () => new Array(32).fill(null));
  if (!traits || !Array.isArray(traits.palette)) return grid;
  const find = (list, filename) => (Array.isArray(list) ? list.find((item) => item.filename === filename) : null);
  const parts = [
    find(traits.bodies, CLERK_TRAITS.body),
    find(traits.accessories, CLERK_TRAITS.accessory),
    find(traits.heads, CLERK_TRAITS.head),
    find(traits.glasses, CLERK_TRAITS.glasses)
  ];
  for (const part of parts) paintTrait(grid, part, traits.palette);
  return grid;
}

export function wallCountLabel(n) {
  if (n === 0) return "0 drawings on her wall yet.";
  if (n === 1) return "1 drawing on her wall.";
  return `${n} drawings on her wall.`;
}
