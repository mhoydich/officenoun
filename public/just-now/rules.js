/* what just-now takes, how it reads the room, how stitches sit on the cloth,
   and the "at the same time:" facts. pure: nothing here touches the DOM. */

import { heavy } from "../fire/careful.js";
import { check as fireCheck, SAY as FIRE_SAY, tidy, MAX } from "../fire/rules.js";
import { ad, unkind } from "./kind-words.js";
import { unsafe } from "./last-rules.js";
import { pacificParts, skyNow } from "./sky.js";

export { heavy, tidy, MAX, ad, unkind, unsafe };

export const HOME = "https://officenoun.xyz/just-now/";
export const ROOM = "#just-now";
export const API = "https://pointcast.xyz/api/loom";
export const TEN_MIN = 10 * 60 * 1000;

/* taken down by the desk, by message id */
export const HIDE = [];

export const SAY = {
  empty: FIRE_SAY.empty,
  person: FIRE_SAY.person,
  private: FIRE_SAY.private,
  coin: "no coins or wallets on the cloth.",
  ad: "that sounds like an ad. what just happened, though?",
  other: FIRE_SAY.other,
  long: "sixty letters or fewer. the stitch is only so big.",
  name: "that name's too long. twenty-four letters."
};

/* the first stitch never went through the room, so it lives right here */
export const FIRST_STITCH = Object.freeze({
  id: "first",
  day: "2026-12-25",
  at: Date.parse("2026-12-25T11:00:00-08:00"),
  minute: 660,
  words: "i just heard a beautiful bird",
  name: "",
  motif: "bird",
  col: 60,
  row: 55,
  color: "#ff5f3f",
  pinned: true
});

/** Order: heavy first, then unsafe, then the fire's check, then ad, then unkind — on both words and name. */
export function check(wordsRaw, nameRaw = "") {
  if (heavy(wordsRaw) || heavy(nameRaw)) {
    return { words: tidy(wordsRaw), name: tidy(nameRaw), why: "heavy" };
  }
  if (unsafe(wordsRaw) || unsafe(nameRaw)) {
    return { words: tidy(wordsRaw), name: tidy(nameRaw), why: "unsafe" };
  }
  const c = fireCheck(wordsRaw, nameRaw);
  if (c.why) return c;
  if (ad(wordsRaw) || ad(nameRaw)) {
    return { words: c.words, name: c.name, why: "ad" };
  }
  if (unkind(wordsRaw) || unkind(nameRaw)) {
    return { words: c.words, name: c.name, why: "other" };
  }
  return c;
}

/** The note sent to #just-now on the Loom. */
export function line(p) {
  return {
    to: ROOM,
    from: { name: p.name || "somebody", kind: "human" },
    kind: "note",
    body: `just now: ${p.words}\n${HOME}`
  };
}

/** Read #just-now messages back through the exact same check(), plus HIDE list and hide ops. */
export function read(room, hide = HIDE) {
  const messages = Array.isArray(room?.messages) ? room.messages : [];
  const ops = Array.isArray(room?.ops) ? room.ops : [];
  const down = new Set([...hide, ...ops.filter((o) => o?.op === "hide").map((o) => o.id)]);
  const seen = new Set();
  const out = [];

  for (const m of messages) {
    if (!m || m.hidden || m.via || m.parent || down.has(m.id) || seen.has(m.id)) continue;
    if ((m.from || {}).kind !== "human") continue;
    const words = (/^just now: (.+)$/m.exec(String(m.body || "")) || [])[1];
    if (!words) continue;
    const at = Date.parse(m.at);
    if (!Number.isFinite(at)) continue;
    const rawName = tidy(m.from?.name);
    const name = rawName.toLowerCase() === "somebody" ? "" : rawName;
    const c = check(words, name);
    if (c.why) continue;
    seen.add(m.id);
    const pac = pacificParts(at);
    out.push({
      id: String(m.id || `m_${at}`),
      day: pac.iso,
      at,
      minute: pac.minutesOfDay,
      words: c.words,
      name: c.name
    });
  }

  return out;
}

/** Combine room stitches with the permanent first stitch, deduplicated and chronological. */
export function mergeStitches(roomStitches, localStitches = [], hide = HIDE) {
  const down = new Set(hide);
  const byId = new Map();
  if (!down.has(FIRST_STITCH.id)) byId.set(FIRST_STITCH.id, { ...FIRST_STITCH });
  for (const s of roomStitches || []) {
    if (s && s.id && !down.has(s.id)) byId.set(s.id, s);
  }
  for (const s of localStitches || []) {
    if (!s || !s.id || down.has(s.id)) continue;
    // If the room already returned this same stitch (matching words + close time), prefer the room copy.
    const dup = [...byId.values()].some(
      (r) => r.id !== s.id && r.words === s.words && Math.abs(r.at - s.at) < 120_000
    );
    if (!dup && !byId.has(s.id)) byId.set(s.id, s);
  }
  return [...byId.values()].sort((a, b) => a.at - b.at || String(a.id).localeCompare(String(b.id)));
}

/** Simple deterministic hash for stitch placement and colors. */
export function hashStr(s) {
  let h = 2166136261;
  for (const ch of String(s)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}

/** Deterministic placement of all stitches for one day on the 96 x 144 cloth. */
export function placeDay(stitches, up, down, cloth, maxMinute = 1440) {
  const COLS = cloth.COLS;
  const ROWS = cloth.ROWS;
  const PER = cloth.PER;
  const MW = 13;
  const MH = 10;

  // Reserve the woven moon and sun landmarks so user stitches never land on top of them.
  const sunRow = Math.max(0, Math.min(ROWS - MH, Math.round(up / PER) - 5));
  const occupied = [
    { col: 66, row: 9, w: MW, h: MH },
    { col: 14, row: sunRow, w: MW, h: MH }
  ];

  const overlaps = (col, row) => occupied.some(
    (b) => col < b.col + b.w + 1 && col + MW + 1 > b.col && row < b.row + b.h + 1 && row + MH + 1 > b.row
  );

  // Reserve pinned stitches first (such as the Christmas 11:00 am bird at col 60, row 55)
  for (const s of stitches) {
    if (s.pinned && Number.isFinite(s.col) && Number.isFinite(s.row)) {
      occupied.push({ col: s.col, row: s.row, w: MW, h: MH });
    }
  }

  const maxRowLimit = Math.max(0, Math.min(ROWS - MH, Math.floor(maxMinute / PER) - MH));

  return stitches.map((s) => {
    if (s.pinned && Number.isFinite(s.col) && Number.isFinite(s.row)) {
      return {
        ...s,
        motif: s.motif || cloth.motif(s.words),
        color: s.color || cloth.ink(cloth.sky((s.row + 5) * PER, up, down), hashStr(s.id))
      };
    }

    const seed = hashStr(`${s.id}:${s.words}:${s.name}`);
    const kind = cloth.motif(s.words);
    // Align bottom of motif just above the stitch's minute (fell line), matching film's bird at row 55 for 11:00 am
    const idealRow = Math.max(0, Math.min(maxRowLimit, Math.floor(s.minute / PER) - MH - 1));
    const minCol = 3;
    const maxCol = COLS - MW - 3;
    const span = maxCol - minCol + 1;
    const baseCol = minCol + (seed % span);

    let bestCol = baseCol;
    let bestRow = idealRow;
    let placed = false;

    for (const dr of [0, -3, 3, -6, 6, -10, 10]) {
      const r = Math.max(0, Math.min(maxRowLimit, idealRow + dr));
      for (let step = 0; step < span; step += 2) {
        const c = minCol + ((baseCol - minCol + step) % span);
        if (!overlaps(c, r)) {
          bestCol = c;
          bestRow = r;
          placed = true;
          break;
        }
      }
      if (placed) break;
    }

    occupied.push({ col: bestCol, row: bestRow, w: MW, h: MH });
    const groundColor = cloth.sky((bestRow + 5) * PER, up, down);
    const color = cloth.ink(groundColor, seed);
    return { ...s, motif: kind, col: bestCol, row: bestRow, color };
  });
}

/** Find the race number and finish info closest before stitchAt (within 10 minutes). */
export function recentRaceWinner(stitchAt, raceMod, horses, hexByRace = {}) {
  if (!raceMod || !Array.isArray(horses) || !Number.isFinite(stitchAt)) return null;
  if (stitchAt < raceMod.EPOCH) return null;
  const cur = raceMod.raceNumber(stitchAt);
  for (const n of [cur, cur - 1, cur - 2]) {
    if (n < 1) continue;
    const hex = hexByRace[n];
    if (!raceMod.isNumber(hex)) continue;
    const res = raceMod.run(n, hex);
    const finishMs = raceMod.start(n) + (raceMod.AT.off + res.first) * 1000;
    const diff = stitchAt - finishMs;
    if (diff >= -30_000 && diff <= TEN_MIN) {
      const field = raceMod.field(n);
      const horseId = field.runs[res.order[0]];
      const horse = horses[horseId];
      if (!horse) continue;
      return { n, horse: horse.name, finishMs };
    }
  }
  return null;
}

/** Which race numbers could have finished within 10 minutes before stitchAt. */
export function candidateRaces(stitchAt, raceMod) {
  if (!raceMod || !Number.isFinite(stitchAt) || stitchAt < raceMod.EPOCH) return [];
  const cur = raceMod.raceNumber(stitchAt);
  const out = [];
  for (const n of [cur, cur - 1, cur - 2]) {
    if (n < 1) continue;
    // Rough finish is around start + 185s; include if its drand round is already in the past
    const roundMs = raceMod.roundTime(raceMod.round(n));
    if (roundMs <= stitchAt + 5000 && stitchAt - raceMod.start(n) <= TEN_MIN + 260_000) {
      out.push(n);
    }
  }
  return out;
}

/** Build up to 3 true "at the same time:" facts from the same ten minutes as stitch.at. */
export function sameTime(stitch, ctx = {}) {
  if (!stitch || !Number.isFinite(stitch.at)) return [];
  const t = stitch.at;
  const facts = [];

  // 1. What somebody else just wrote in #just-now within 10 minutes
  const others = (ctx.stitches || [])
    .filter((s) => s && s.id !== stitch.id && Number.isFinite(s.at) && Math.abs(s.at - t) <= TEN_MIN)
    .sort((a, b) => Math.abs(a.at - t) - Math.abs(b.at - t));
  if (others.length) {
    const o = others[0];
    const who = o.name ? o.name : "somebody else";
    facts.push(`${who} wrote "${o.words}"`);
  }

  // 2. Who won the last race on the track
  const winner = ctx.raceWinner || recentRaceWinner(t, ctx.race, ctx.horses, ctx.raceHex);
  if (winner) {
    facts.push(`${winner.horse} won race ${winner.n.toLocaleString("en-US")} at the track`);
  }

  // 3. Whether the robot hit its drum in the same 10 minutes (from /api/drum/signal recent[])
  const recentDrum = Array.isArray(ctx.drum?.recent) ? ctx.drum.recent : [];
  if (recentDrum.length) {
    const near = recentDrum.filter((e) => e && Number.isFinite(e.at) && Math.abs(e.at - t) <= TEN_MIN);
    const robotHits = near
      .filter((e) => e.app === "floor-bot" || e.kind === "agent")
      .reduce((sum, e) => sum + (Number(e.beats) || 1), 0);
    if (robotHits > 0) {
      facts.push(robotHits === 1 ? "the robot hit its drum once" : `the robot hit its drum ${robotHits} times`);
    } else if (near.length > 0) {
      const total = near.reduce((sum, e) => sum + (Number(e.beats) || 1), 0);
      facts.push(total === 1 ? "somebody hit the drum once" : `the drum took ${total} beats`);
    }
  }

  // 4. The newest strip on the paper chain in the same 10 minutes
  const strips = Array.isArray(ctx.paperChain?.strips) ? ctx.paperChain.strips : [];
  const nearStrips = strips
    .map((a) => Array.isArray(a)
      ? { n: a[0], at: a[1] * 1000, name: a[2], line: a[3], turned: a[5] === 1 }
      : a)
    .filter((s) => s && !s.turned && Number.isFinite(s.at) && Math.abs(s.at - t) <= TEN_MIN && !heavy(s.line) && !heavy(s.name))
    .sort((a, b) => Math.abs(a.at - t) - Math.abs(b.at - t));
  if (nearStrips.length) {
    const s = nearStrips[0];
    const cleanLine = tidy(s.line);
    const cleanName = tidy(s.name);
    if (cleanLine) {
      const who = cleanName ? `${cleanName} glued` : "somebody glued";
      facts.push(`${who} strip ${s.n} to the paper chain: "${cleanLine}"`);
    }
  }

  // 5. What the sun or moon was doing in El Segundo (our own sums)
  if (facts.length < 3 && ctx.includeSky !== false) {
    const sky = ctx.sky || skyNow(t);
    if (sky?.line) facts.push(sky.line);
  }

  return facts.slice(0, 3);
}

/** Build direct link to one stitch on its day. */
export function stitchUrl(stitch, base = HOME) {
  const u = new URL(base);
  if (stitch?.day) u.searchParams.set("day", stitch.day);
  if (stitch?.id) u.searchParams.set("stitch", stitch.id);
  return u.toString();
}
