/* the returns desk's sums. pure: nothing here touches the page.
   A return is { id, at, name, thing, points: [ids, best first], anyone }.
   The swapping is top trading cycles: Shapley and Scarf, 1974, credited to David Gale. */
import { tooPrivate, coiny } from "../commercials/commercials.js";
import { bad } from "../clock/rules.js";

export const HOME = "https://officenoun.xyz/returns/", ROOM = "#returns", API = "https://pointcast.xyz/api/loom";
/* taken down by the desk, by message id */
export const HIDE = [];
export const OPENS = Date.parse("2026-12-26T08:00:00-08:00");
export const MAX = { thing: 60, name: 24, points: 5 };

/* ---- the circles ---- */
const earlier = (a, b) => a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
/* everybody in order, and everybody's list as places in that order */
function prepare(list) {
  const people = [], at = new Map();
  for (const r of list.slice().sort(earlier)) if (!at.has(r.id)) { at.set(r.id, people.length); people.push(r); }
  return { people, at, wants: people.map((r, i) => places(at, r.points, i)), anyone: people.map((r) => !!r.anyone) };
}
function places(at, points, self) {
  const out = [], seen = new Set([self]);
  for (const id of points || []) { const j = at.get(id); if (j !== undefined && !seen.has(j)) { seen.add(j); out.push(j); } }
  return out;
}
/* For hints, hold one place open. Everybody else still points and settles in order. */
function run({ wants, anyone }, hold = -1) {
  const n = wants.length, here = new Uint8Array(n).fill(1), cur = new Int32Array(n), to = new Int32Array(n), first = new Int32Array(n), seen = new Int32Array(n);
  const circles = [], keeping = [];
  const sizes = hold >= 0 ? new Int32Array(n) : null;
  let walk = 0, changed = true, live = Array.from({ length: n }, (_, i) => i);
  while (changed) {
    changed = false;
    for (const i of live) { const w = wants[i]; let c = cur[i]; while (c < w.length && !here[w[c]]) c++; cur[i] = c; to[i] = c < w.length ? w[c] : -1; first[i] = -1; }
    if (hold >= 0) to[hold] = -1;
    /* who's been pointing at each of them longest, counting only real choices */
    for (const i of live) { const j = to[i]; if (j >= 0 && first[j] < 0) first[j] = i; }
    const gone = [];
    for (const i of live) if (to[i] < 0 && i !== hold) {
      if (!anyone[i]) { gone.push(i); continue; }
      to[i] = first[i];
      /* If I pointed here, would I be first in line for a direct swap? */
      if (sizes && (first[i] < 0 || hold < first[i])) sizes[i] = 2;
    }
    for (const i of gone) { here[i] = 0; keeping.push(i); changed = true; }
    const start = walk;
    for (const s of live) {
      const mine = ++walk; let i = s;
      while (i >= 0 && here[i] && seen[i] <= start) { seen[i] = mine; i = to[i]; }
      if (i >= 0 && here[i] && seen[i] === mine) {
        const ring = [i]; for (let j = to[i]; j !== i; j = to[j]) ring.push(j);
        let low = 0; for (let k = 1; k < ring.length; k++) if (ring[k] < ring[low]) low = k;
        circles.push(ring.slice(low).concat(ring.slice(0, low)));
        for (const j of ring) here[j] = 0; changed = true;
      }
    }
    live = live.filter((i) => here[i]);
  }
  return { circles, keeping, waiting: live, to, sizes };
}
export function circles(list) {
  const p = prepare(list), r = run(p), id = (i) => p.people[i].id;
  return { circles: r.circles.sort((a, b) => a[0] - b[0]).map((c) => c.map(id)), keeping: r.keeping.sort((a, b) => a - b).map(id), waiting: r.waiting.map(id) };
}
/* for every other thing: the size of the circle if `me` put it first and the desk closed now. 0: they wouldn't get it */
export function hints(list, me) {
  const p = prepare(list), i = p.at.get(me), out = {};
  if (i === undefined) return out;
  /* With my arrow missing, a chain that reaches me stays put. It can't
     join another circle or run out of choices. Pointing at any link
     closes exactly that part of the chain, regardless of my later picks. */
  const { waiting, to, sizes } = run(p, i);
  const behind = Array.from({ length: p.people.length }, () => []);
  for (const j of waiting) if (to[j] >= 0) behind[to[j]].push(j);
  const queue = [i];
  sizes[i] = 1;
  for (const j of queue) for (const k of behind[j]) {
    sizes[k] = sizes[j] + 1;
    queue.push(k);
  }
  p.people.forEach((person, j) => { if (j !== i) out[person.id] = sizes[j]; });
  return out;
}
/* where somebody stands: in a circle, or how far round it's got */
export function story(list, me) {
  const by = new Map(list.map((r) => [r.id, r])), mine = by.get(me);
  if (!mine) return { state: "none" };
  const done = circles(list), ring = done.circles.find((c) => c.includes(me));
  if (ring) { const i = ring.indexOf(me); return { state: "circle", circle: ring.slice(i).concat(ring.slice(0, i)) }; }
  const taken = new Set(done.circles.flat()), next = (id) => (by.get(id).points || []).find((x) => x !== id && by.has(x) && !taken.has(x));
  const picked = (mine.points || []).filter((x) => x !== me && by.has(x));
  if (!next(me)) return { state: picked.length ? "taken" : mine.anyone ? "waiting" : "nothing" };
  const chain = [me];
  for (let x = next(me); x && !chain.includes(x); x = next(x)) chain.push(x);
  return { state: "open", chain };
}
/* the longest run of first choices that hasn't come round, for the loose end of string */
export function loose(list) {
  const done = circles(list), taken = new Set(done.circles.flat()), by = new Map(list.map((r) => [r.id, r]));
  const next = (id) => (by.get(id).points || []).find((x) => x !== id && by.has(x) && !taken.has(x));
  let best = [];
  for (const r of list) {
    if (taken.has(r.id)) continue;
    const chain = [r.id], seen = new Set(chain);
    for (let x = next(r.id); x && !seen.has(x); x = next(x)) { seen.add(x); chain.push(x); }
    if (chain.length > best.length) best = chain;
  }
  return best.length > 1 ? best : [];
}

/* ---- words ---- */
const ONES = "no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "  twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
export const num = (n) => n < 20 ? ONES[n] : n < 100 ? TENS[n / 10 | 0] + (n % 10 ? "-" + ONES[n % 10] : "") : String(n);
export const circleOf = (n) => `a circle of ${num(n)}`;
export const tweet = (size, got) => `a circle of ${num(size)} at the returns desk. i got ${got.replace(/[.!?]+$/, "")}.`;
export const composeUrl = (size, got) => `https://x.com/intent/post?text=${encodeURIComponent(tweet(size, got))}&url=${encodeURIComponent(HOME)}`;

/* ---- what we take ---- */
export const tidy = (s) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().normalize("NFC");
const long = (s) => [...s].length;
/* what kind of thing we won't take, or "" */
export function kind(raw) {
  const s = String(raw ?? "").normalize("NFKC");
  if (/(^|[^\p{L}\p{N}._])@[\p{L}\p{N}_]{2,}/u.test(s)) return "handle";
  if (/\b(seed|secret|recovery) ?(phrase|words)\b|private ?key|mnemonic|\bedsk[1-9A-HJ-NP-Za-km-z]{20,}|^\s*([a-z]{3,8}\s+){11,}[a-z]{3,8}\s*$/i.test(s)) return "secret";
  const private_ = tooPrivate(s);
  if (private_) return private_ === "email address" ? "email" : "phone";
  if (coiny(s)) return "coin";
  const b = bad(s);
  return b === "a link" ? "link" : b ? "other" : "";
}
/* why it can't go on the shelf, or "" */
export function refuse(raw) {
  const k = kind(raw), why = (w) => `that looks like ${w}, and anybody can read the shelf.`;
  if (!k) return "";
  if (k === "coin") return "no coins, tokens or wallet addresses at this counter. things only.";
  if (k === "link") return "no links, please. say what the thing is.";
  if (k === "other") return "that won't go on the shelf. try other words.";
  return why({ handle: "a handle", secret: "a secret phrase", email: "an email address", phone: "a phone number" }[k]);
}
export function check(thingRaw, nameRaw) {
  const thing = tidy(thingRaw), name = tidy(nameRaw), no = (field, why) => ({ thing, name, field, why });
  if (long(thing) < 3) return no("thing", "say what you're handing in. three letters at least.");
  if (long(thing) > MAX.thing) return no("thing", "that's a lot of thing. sixty letters or fewer.");
  if (!long(name)) return no("name", "whose is it? a first name does.");
  if (long(name) > MAX.name) return no("name", "that name's too long for the label. twenty-four letters.");
  if (/^collator$/i.test(name)) return no("name", "that name's taken by the filing system.");
  for (const [field, raw] of [["thing", thingRaw], ["name", nameRaw]]) { const w = refuse(raw); if (w) return no(field, w); }
  return no("", "");
}

/* ---- the note on the loom ---- */
const ID = /^(s_[a-z]{2,20}|m_[0-9a-z]{4,24})$/;
export const words = (r) => [`returning: ${r.thing}`, ...(r.points?.length ? [`points at: ${r.points.slice(0, MAX.points).join(" ")}`] : []), ...(r.anyone ? ["not fussy: yes"] : []), HOME].join("\n");
export function read(messages, hide = HIDE) {
  const out = [];
  for (const m of Array.isArray(messages) ? messages : []) {
    if (!m || m.hidden || m.via || m.parent || hide.includes(m.id) || !ID.test(m.id || "") || (m.from || {}).kind !== "human") continue;
    const b = String(m.body || ""), line = (k) => (new RegExp(`^${k}: (.+)$`, "m").exec(b) || [])[1] || "", at = Date.parse(m.at);
    const c = check(line("returning"), m.from.name);
    if (c.why || !Number.isFinite(at)) continue;
    const points = [...new Set(line("points at").split(/\s+/).filter((x) => ID.test(x) && x !== m.id))].slice(0, MAX.points);
    out.push({ id: m.id, at, name: c.name, thing: c.thing, points, anyone: line("not fussy") === "yes" });
  }
  return out;
}
/* what we've saved (data/returns.json, `kept`) and what the room says now, one of each. the room's word wins:
   an edit replaces the saved one, and anything taken back or taken down comes out. a line the room has let go of stays */
export function merge(kept, room, hide = HIDE) {
  const messages = Array.isArray(room?.messages) ? room.messages : [], ops = Array.isArray(room?.ops) ? room.ops : [];
  const down = new Set([...hide, ...ops.filter((o) => o?.op === "hide").map((o) => o.id)]), said = new Set([...down, ...messages.map((m) => m?.id)]);
  return [...(kept || []).filter((k) => !said.has(k.id)), ...read(messages, hide).filter((r) => !down.has(r.id))].sort(earlier);
}
/* ids of visitors who've already swapped, so they're off the shelf. our own things are restocked */
export const swapped = (days) => new Set((days || []).flatMap((d) => d.circles.flat().map((x) => x.id)).filter((id) => !id.startsWith("s_")));

/* ---- everybody's noun, from their id ---- */
export const BANNED = ["void", "bomb", "chainsaw", "beer", "wine", "wine-barrel", "weed", "pill", "pipe", "peyote", "scorpion", "undead", "skeleton-hat", "trashcan", "toiletpaper-full", "goldcoin", "glasses-big"];
const NOT_WORN = /blood|zombie|money|dollar|^eth$|cow$/i;
export const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); h = Math.imul(h ^ h >>> 16, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); return (h ^ h >>> 16) >>> 0; };
/* staff is window.OfficeStaffData: the official parts, as [name, data] */
export function pools(staff) {
  const names = (k) => staff.images[k].map((x) => x[0]);
  return {
    head: names("heads").filter((h) => !BANNED.includes(h.replace(/ /g, "-"))),
    body: names("bodies"),
    accessory: names("accessories").filter((a) => !NOT_WORN.test(a)),
    glasses: names("glasses")
  };
}
export const nounFor = (pool, id) => Object.fromEntries(Object.entries(pool).map(([k, list]) => [k, list[hash(`${k}:${id}`) % list.length]]));
