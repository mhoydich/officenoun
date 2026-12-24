/* the presents' sums, shared by the page, the build and the tests. pure: nothing here touches the page.
   the matching is the team photo's (public/photo/rules.js on the branch team-photo), copied so it stands alone. */
import { bad } from "../clock/rules.js";

export const SITE = "https://officenoun.xyz/presents/";
export const CHRISTMAS = "2026-12-25";
export const NAME_MAX = 24;
export const SPARES = 64;

const ODD = { "ø": "o", "đ": "d", "ł": "l", "ß": "ss", "æ": "ae", "œ": "oe", "ı": "i" };
/* capitals, accents and full-width letters don't matter. only latin accents come off: a japanese voicing mark is part of the letter. */
export const fold = (s) => String(s).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase().replace(/[øđłßæœı]/g, (c) => ODD[c]).trim();
const squash = (s) => s.replace(/[\s._\-'’"/]+/g, "");

export const keyOf = (p) => (p.spare ? `for=${p.name}` : p.n ? String(p.n) : squash(fold(p.name)) || p.name);
const decodeSafe = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
export const byKey = (list, key) => {
  const k = squash(fold(decodeSafe(key)));
  return (k && list.find((p) => squash(fold(keyOf(p))) === k)) || null;
};

export function match(query, list, max = 8) {
  const q = fold(query).replace(/^@/, ""), qs = squash(q);
  if (!q) return [];
  const num = /^(?:no\.?\s*|#\s*)?(\d+)\.?$/.exec(q)?.[1];
  const found = [];
  for (const p of list) {
    const name = fold(p.name), ns = squash(name);
    let score = 99;
    if (num && p.n === Number(num)) score = 0;
    else if (name === q || (qs && ns === qs)) score = 1;
    else if (name.startsWith(q)) score = 2;
    else if (name.split(/[\s._\-/]+/).some((w) => w.startsWith(q))) score = 3;
    else if (num && p.n && String(p.n).startsWith(num)) score = 4;
    else if (name.includes(q)) score = 5;
    else if (qs && ns.includes(qs)) score = 6;
    if (score < 99) found.push({ p, score });
  }
  return found.sort((a, b) => a.score - b.score || (a.score === 4 ? 0 : a.p.name.length - b.p.name.length) || (a.p.n || 0) - (b.p.n || 0)).slice(0, max).map((f) => f.p);
}

/* ---- the date ---- */
/* the date somewhere, as 2026-12-25. no zone means wherever the viewer is. */
export function dayOf(t, timeZone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
export const isOpen = (day) => day >= CHRISTMAS;
/* ?today=2026-12-25 pretends. real is what the calendar says, shown is what the page acts like. */
export function today(search, t = Date.now(), timeZone) {
  const real = dayOf(t, timeZone);
  const asked = new URLSearchParams(search).get("today") || "";
  const ok = /^\d{4}-\d\d-\d\d$/.test(asked) && !Number.isNaN(Date.parse(asked));
  return { real, shown: ok ? asked : real, pretending: ok && asked !== real };
}
/* whole hours until the viewer's own christmas morning */
export const hoursToGo = (t = Date.now()) => Math.max(0, Math.ceil((new Date(2026, 11, 25).getTime() - t) / 36e5));
export function toGo(h) { return h < 1 ? "any minute now." : h === 1 ? "1 hour to go." : `${h} hours to go.`; }

export const SHAKES = [
  "it's not a sock.",
  "careful.",
  "it's got snow in it. forget we said that.",
  "this way up.",
  "the calculator wrapped this one. it's very even.",
  "it's not till christmas."
];

/* ---- the same number always looks the same ---- */
export function hash(s) {
  let h = 2166136261;
  for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13;
  return h >>> 0;
}
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SHAPES = ["box", "flat", "tube", "round", "bicycle"];
export const PAPERS = ["stripes", "dots", "checks", "stars", "moons", "kraft"];
export const BICYCLE = 88;
/* paper: ground, pattern */
const COLOURS = [["#c92c12", "#ffeecb"], ["#1f5a4c", "#79d3bd"], ["#ffeecb", "#c92c12"], ["#ffb81f", "#c92c12"], ["#79d3bd", "#13204d"], ["#ff9fb0", "#fbf8f0"], ["#33488f", "#ffeecb"], ["#fbf8f0", "#1f5a4c"], ["#13204d", "#ffb81f"]];
const RIBBONS = ["#ffb81f", "#c92c12", "#ffeecb", "#79d3bd", "#ff9fb0", "#1f5a4c"];

export function looks(p) {
  const r = random(hash(p.n ? `no.${p.n}` : `name:${squash(fold(p.name))}`));
  const pick = (a) => a[Math.floor(r() * a.length)];
  const k = r();
  const shape = p.n === BICYCLE ? "bicycle" : k < 0.52 ? "box" : k < 0.72 ? "flat" : k < 0.85 ? "tube" : "round";
  const paper = pick(PAPERS);
  const [ground, mark] = paper === "kraft" ? ["#c99a5f", "#8a6137"] : pick(COLOURS);
  let ribbon = paper === "kraft" ? pick(["#fbf8f0", "#c92c12"]) : pick(RIBBONS);
  while (ribbon === ground) ribbon = RIBBONS[(RIBBONS.indexOf(ribbon) + 1) % RIBBONS.length];
  return { shape, paper, ground, mark, ribbon, size: shape === "bicycle" ? 1.15 : 0.82 + r() * 0.36, tilt: (r() - 0.5) * 0.09 };
}

/* ---- the spare ---- */
/* what somebody typed or what came in an address. trust nothing: it only ever goes on as text. */
export function checkName(raw) {
  const s = String(raw ?? "").replace(/\s+/g, " ").trim().normalize("NFC");
  const name = [...s].slice(0, NAME_MAX).join("").trim();
  if (!name) return { name, why: "the tag needs a name on it." };
  return { name, why: bad(s) ? "that won't go on a tag. try another." : "" };
}
export const spareIndex = (name) => hash(`spare:${squash(fold(name)) || name}`) % SPARES;
export const spare = (name) => ({ name, spare: true, i: spareIndex(name) });
/* #47, #sk, #for=somebody */
export function fromHash(h, list) {
  const s = String(h).replace(/^#/, "");
  if (!s) return null;
  if (s.startsWith("for=")) {
    const { name, why } = checkName(decodeSafe(s.slice(4).replace(/\+/g, " ")));
    return why ? null : spare(name);
  }
  return byKey(list, s);
}
export const hashOf = (p) => (p.spare ? `#for=${encodeURIComponent(p.name).replace(/'/g, "%27")}` : `#${encodeURIComponent(keyOf(p))}`);
export const address = (p) => SITE + hashOf(p);

export const WORDS = { open: "there was one for me.", shut: "there's one for me. i'm not allowed to open it." };
export const composeUrl = (p, open) => `https://x.com/intent/post?text=${encodeURIComponent(open ? WORDS.open : WORDS.shut)}&url=${encodeURIComponent(address(p))}`;
export const tagName = (p) => p.name;
/* "SK's", for reading out */
export const who = (p) => (p.n ? `no. ${p.n}, ${p.name}` : p.spare ? `${p.name}, a spare` : p.name);
