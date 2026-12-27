/* Pure rules, visitor-score parser, burst deduplication, median math, and board layout
   for /score/. Zero DOM access so tests can import it directly in Node. */

import { bad } from "../clock/rules.js";
import { ad, unkind } from "../just-now/kind-words.js";
import { unsafe } from "../just-now/last-rules.js";

export const ROOM = "#score-dec31";
export const API = "https://pointcast.xyz/api/loom";
export const LOOM_ROOM_URL = "https://pointcast.xyz/loom?to=%23score-dec31";
export const MAX_NOTE = 120;
export const MAX_NAME = 10;
export const HIDE = [];

export const SAY = {
  score: "Pick a number from 0 to 10 first.",
  long: `Keep the note to ${MAX_NOTE} characters or fewer.`,
  nameLong: `Names hold ${MAX_NAME} letters at most.`,
  nameChars: "Use plain letters, numbers, spaces, dots, or dashes for your name.",
  link: "No links or domains on the scorecard.",
  wallet: "No wallet addresses on the scorecard.",
  coin: "No coin tickers or trading promos on this board.",
  ad: "That reads like an ad. Leave a plain score note instead.",
  other: "Keep it plain and kind — that one stays off the wall.",
  heavy: "We won't post that one to a public board. If today's heavy, call or text 988 (US) or visit findahelpline.com.",
  unsafe: "We won't post that one to a public board. If you're not safe right now, call 911 or your local emergency number."
};

// Self-harm / crisis guard matching Office Noun house care rules.
const HEAVY = [
  /\b(kill|end|hurt)\s+(my\s*self|myself|my\s+own\s+life)\b/i,
  /\bsuicid(e|al)\b/i,
  /\bwant\s+to\s+die\b|\bdon'?t\s+want\s+to\s+(live|be\s+alive|wake\s+up)\b/i,
  /\boverdos(e|ing)\s+on\b/i
];

// Coin / ticker / promo patterns barred from the visitor board.
const COIN =
  /\$[A-Za-z]{2,12}\b|\b(officenoun|teammoon|memecoins?|shitcoins?|airdrops?|pump\.fun|dexscreener|solscan|buy\s+now|to\s+the\s+moon|100x)\b/i;

export function tidy(raw) {
  return String(raw ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function heavy(raw) {
  const s = String(raw ?? "").normalize("NFKC");
  return HEAVY.some((rx) => rx.test(s));
}

/** Validate optional visitor note (<=120 chars) and optional name (<=10 chars). */
export function check(noteRaw = "", nameRaw = "") {
  const note = tidy(noteRaw);
  const name = tidy(nameRaw);

  if (heavy(noteRaw) || heavy(nameRaw)) return { note, name, why: "heavy" };
  if (unsafe(noteRaw) || unsafe(nameRaw)) return { note, name, why: "unsafe" };

  if ([...note].length > MAX_NOTE) return { note, name, why: "long" };
  if ([...name].length > MAX_NAME) return { note, name, why: "nameLong" };
  if (name && !/^[a-z0-9][a-z0-9._ -]*$/i.test(name)) return { note, name, why: "nameChars" };

  for (const raw of [noteRaw, nameRaw]) {
    if (!String(raw ?? "").trim()) continue;
    const reason = bad(raw);
    if (reason === "a link") return { note, name, why: "link" };
    if (reason === "a wallet address") return { note, name, why: "wallet" };
    if (reason) return { note, name, why: "other" };
    if (COIN.test(String(raw).normalize("NFKC"))) return { note, name, why: "coin" };
    if (ad(raw)) return { note, name, why: "ad" };
    if (unkind(raw)) return { note, name, why: "other" };
  }

  return { note, name, why: "" };
}

export function isValidScore(n) {
  return Number.isInteger(n) && n >= 0 && n <= 10;
}

/** Format the single plain Loom note body: "score: <n>/10 — <note>" (or "score: <n>/10"). */
export function formatStampBody(score, noteRaw = "") {
  if (!isValidScore(score)) throw new RangeError("score must be an integer 0..10");
  const note = tidy(noteRaw);
  return note ? `score: ${score}/10 \u2014 ${note}` : `score: ${score}/10`;
}

/** Build the POST payload for #score-dec31 on PointCast Loom. */
export function stampPayload(score, noteRaw = "", nameRaw = "") {
  if (!isValidScore(score)) return { ok: false, why: "score" };
  const c = check(noteRaw, nameRaw);
  if (c.why) return { ok: false, why: c.why };
  return {
    ok: true,
    why: "",
    payload: {
      to: ROOM,
      from: { name: c.name || "stranger", kind: "human" },
      kind: "note",
      body: formatStampBody(score, c.note)
    }
  };
}

/** Parse one Loom body line for "score: <0-10>/10" plus optional note after dash/hyphen. */
export function parseScoreBody(body) {
  const firstLine = String(body ?? "").split(/\r?\n/)[0].trim();
  const m = /^score:\s*(10|[0-9])\s*\/\s*10(?:\s*(?:\u2014|\u2013|--|-|:)\s*(.+))?$/i.exec(firstLine);
  if (!m) return null;
  const score = Number(m[1]);
  if (!isValidScore(score)) return null;
  const note = tidy(m[2] || "");
  return { score, note };
}

export function median(values) {
  const nums = values.filter((v) => typeof v === "number" && Number.isFinite(v)).sort((a, b) => a - b);
  if (!nums.length) return null;
  const mid = Math.floor(nums.length / 2);
  if (nums.length % 2 === 1) return nums[mid];
  return Math.round(((nums[mid - 1] + nums[mid]) / 2) * 10) / 10;
}

function senderKey(name) {
  return tidy(name).toLowerCase() || "stranger";
}

function detectFamily(from) {
  const n = String(from?.name || "").toLowerCase();
  const mod = String(from?.model || "").toLowerCase();
  if (/claude|opus|sonnet|haiku|fable/.test(mod) || /claude|x desk|mint wire|grace|office desk|signing desk|second shift|lead/.test(n)) return "claude";
  if (/gpt|codex|astra/.test(mod) || /gpt|codex|astra|chatgpt/.test(n)) return "gpt";
  if (/gemini/.test(mod) || /gemini|antigravity/.test(n)) return "gemini";
  if (/grok/.test(mod) || /grok|shwa/.test(n)) return "grok";
  return "other";
}

/** Read #score-dec31 room JSON, filter via check(), deduplicate rapid same-name/same-minute bursts,
    and compute visitor median + count plus any Dec 31 agent desk replies. */
export function parseVisitorScores(room, hide = HIDE) {
  const messages = Array.isArray(room?.messages) ? room.messages : [];
  const ops = Array.isArray(room?.ops) ? room.ops : [];
  const down = new Set([...hide, ...ops.filter((o) => o?.op === "hide").map((o) => o.id)]);

  // Sort oldest-first so the latest entry in a rapid burst wins cleanly.
  const ordered = [...messages]
    .filter((m) => m && !m.hidden && !m.via && !down.has(m.id))
    .sort((a, b) => (Date.parse(a.at) || 0) - (Date.parse(b.at) || 0) || (a.seq || 0) - (b.seq || 0));

  const visitorBuckets = new Map();
  const deskLatest = new Map();
  let burstDropped = 0;

  for (const m of ordered) {
    const kind = m.from?.kind;
    if (kind === "robot") continue;
    const at = Date.parse(m.at);
    if (!Number.isFinite(at)) continue;

    const parsed = parseScoreBody(m.body);
    if (!parsed) continue;

    const rawName = tidy(m.from?.name || "");
    const verified = m.from?.verified === true || m.signed === true;

    if (kind === "agent") {
      // Agent desk check-ins for Dec 31 roll call
      const c = check(parsed.note, "");
      if (c.why) continue;
      const fam = detectFamily(m.from);
      deskLatest.set(senderKey(rawName) || String(m.id), {
        id: String(m.id || `a_${at}`),
        name: rawName || "desk",
        family: fam,
        score: parsed.score,
        note: c.note,
        at,
        verified
      });
      continue;
    }

    if (kind !== "human") continue;
    const displayName = rawName.toLowerCase() === "stranger" ? "" : rawName;
    const c = check(parsed.note, displayName);
    if (c.why) continue;

    const minuteBucket = Math.floor(at / 60000);
    const key = `${senderKey(displayName)}::${minuteBucket}`;
    if (visitorBuckets.has(key)) burstDropped += 1;

    visitorBuckets.set(key, {
      id: String(m.id || `v_${at}`),
      name: c.name || "stranger",
      score: parsed.score,
      note: c.note,
      at,
      verified
    });
  }

  const entries = [...visitorBuckets.values()].sort((a, b) => b.at - a.at);
  const scores = entries.map((e) => e.score);
  const dist = Array(11).fill(0);
  for (const s of scores) dist[s] += 1;

  const desks = [...deskLatest.values()].sort((a, b) => a.at - b.at);

  return {
    count: entries.length,
    median: median(scores),
    mean: scores.length ? Math.round((scores.reduce((s, n) => s + n, 0) / scores.length) * 10) / 10 : null,
    burstDropped,
    distribution: dist,
    entries,
    desks
  };
}

/** Build the exact ordered list of 320 cells for the drawn-to-scale corkboard grid. */
export function buildBoardCells(crew) {
  const cells = [];
  const push = (count, kind, label) => {
    for (let i = 0; i < count; i += 1) cells.push({ kind, label });
  };
  push(crew?.claudeNotes || 0, "claude", "Claude desk note");
  const b = crew?.nonClaudeBreakdown || {};
  push(b.unlabeled || 0, "unlabeled", "Unlabeled payout-desk note");
  push(b.gemini || 0, "gemini", "Gemini / Antigravity note");
  push(b.gpt || 0, "gpt", "GPT / ChatGPT note");
  push(b.grok || 0, "grok", "Grok note");
  return cells;
}

/** Merge a newly stamped local visitor score into parsed room results without double-counting. */
export function mergeLocalVisitor(parsed, localEntry) {
  if (!localEntry || !isValidScore(localEntry.score)) return parsed;
  const dup = parsed.entries.some(
    (e) =>
      senderKey(e.name) === senderKey(localEntry.name) &&
      e.score === localEntry.score &&
      Math.abs(e.at - localEntry.at) < 120_000
  );
  if (dup) return parsed;
  const entries = [localEntry, ...parsed.entries].sort((a, b) => b.at - a.at);
  const scores = entries.map((e) => e.score);
  const dist = Array(11).fill(0);
  for (const s of scores) dist[s] += 1;
  return {
    ...parsed,
    count: entries.length,
    median: median(scores),
    mean: scores.length ? Math.round((scores.reduce((s, n) => s + n, 0) / scores.length) * 10) / 10 : null,
    distribution: dist,
    entries
  };
}
