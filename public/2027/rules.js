/* 2027, so far: the sums. pure, no DOM. every hour comes from world.json; `world` is that file */
import { kind, tidy, pools, nounFor } from "../returns/rules.js";
export { tidy, pools, nounFor };
export const HOME = "https://officenoun.xyz/2027/", ROOM = "#so-far", API = "https://pointcast.xyz/api/loom";
/* taken down by the desk, by message id */
export const HIDE = [];
export const MAX = { name: 24, where: 30, note: 80 };
export const MINUTE = 60000, HOUR = 3600000, DAY = 86400000;

/* where the world's got to at time t. a midnight has happened on its own second */
export function now(t, world) {
  const zones = world.zones;
  let n = 0;
  while (n < zones.length && Date.parse(zones[n].at) <= t) n++;
  const last = n ? zones[n - 1] : null;
  return { happened: n, last, next: zones[n] || null, share: last ? last.sofar : 0, everybody: n === zones.length, nobody: n === 0 };
}

/* the big word. "a few" under a tenth of a percent; never "100%" while somebody's still waiting */
export function big(state) {
  const s = state.share;
  if (state.nobody) return { word: "nobody" };
  if (state.everybody) return { word: "everybody" };
  if (s < 0.1) return { word: "afew" };
  return { percent: s < 1 ? Math.round(s * 10) / 10 : s < 99 ? Math.round(s) : Math.min(99.9, Math.floor(s * 10) / 10) };
}

const UNITS = [["day", DAY], ["hour", HOUR], ["minute", MINUTE], ["second", 1000]];
const SAY = {
  en: { one: (u) => `1 ${u}`, many: (n, u) => `${n} ${u}s`, and: ", " },
  zh: { one: (u) => ZH[u].replace("{n}", 1), many: (n, u) => ZH[u].replace("{n}", n), and: "" }
};
const ZH = { day: "{n}天", hour: "{n}小时", minute: "{n}分钟", second: "{n}秒" };
/* one unit, rounded down, never nought. two when asked: "7 days, 3 hours" */
export function howLong(ms, lang = "en", two = false) {
  const say = SAY[lang] || SAY.en, left = Math.max(1000, Math.floor(ms) || 0);
  const word = (n, u) => n === 1 ? say.one(u) : say.many(n, u);
  const i = UNITS.findIndex(([, size]) => left >= size), [unit, size] = UNITS[i], n = Math.floor(left / size);
  if (!two || i === UNITS.length - 1) return word(n, unit);
  const [next, small] = UNITS[i + 1], m = Math.floor(left % size / small);
  return m ? word(n, unit) + say.and + word(m, next) : word(n, unit);
}

/* the square for a browser's time zone. `offset`, in hours, is for names nobody's heard of */
export function spotOf(zoneName, offset, world) {
  const spot = (name) => Object.prototype.hasOwnProperty.call(world.spots, name) ? world.spots[name] : null;
  const named = String(zoneName || ""), old = Object.prototype.hasOwnProperty.call(world.old, named) ? world.old[named] : "";
  let found = spot(named) || spot(old);
  if (!found) {
    const near = Number.isFinite(offset) ? offset : 0;
    /* the first place in that offset's midnight, or in the nearest one there is */
    const zone = world.zones.reduce((a, z) => Math.abs(z.offset - near) < Math.abs(a.offset - near) ? z : a);
    const here = Object.values(world.spots).filter((s) => s[2] === zone.offset);
    found = here.find((s) => zone.places.includes(s[3])) || here[0];
  }
  const [column, row, off, town] = found;
  return { column, row, offset: off, town };
}

/* the moment a place with this offset gets to 2027, by the file */
export const midnight = (offset, world) => { const z = world.zones.find((x) => x.offset === offset); return z ? Date.parse(z.at) : Date.UTC(2027, 0, 1) - offset * HOUR; };

/* which zone a letter in world.rows means: A is the first midnight, a is the 27th */
export const zoneOf = (letter) => letter === "." ? -1 : letter <= "Z" ? letter.charCodeAt(0) - 65 : letter.charCodeAt(0) - 97 + 26;

/* a zone's squares, in the order they light up: east to west. past the date line counts as further east */
export function sweep(world, index) {
  const cells = [], far = world.zones[index].offset >= 12;
  world.rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (zoneOf(row[x]) === index) cells.push([x, y]); });
  const east = ([x]) => far && x < 40 ? x + world.cols : x;
  return cells.sort((a, b) => east(b) - east(a) || a[1] - b[1]);
}

/* ---- what we take ---- */
const long = (x) => [...x].length;
/* { name, where, note, field, why }. why is "" or a key for the page to say. `note` only if one's asked for */
export function check(nameRaw, whereRaw, noteRaw) {
  const name = tidy(nameRaw).replace(/, in /g, " in "), where = tidy(whereRaw), note = noteRaw === undefined ? "" : tidy(noteRaw);
  const no = (field, why) => ({ name, where, note, field, why });
  if (!long(name) || /^collator$/i.test(name)) return no("name", "name_short");
  if (long(name) > MAX.name) return no("name", "name_long");
  if (long(where) < 2 || long(where) > MAX.where) return no("where", "where_bad");
  if (noteRaw !== undefined && (long(note) < 2 || long(note) > MAX.note)) return no("note", "note_bad");
  for (const [field, raw] of [["name", nameRaw], ["where", whereRaw], ["note", noteRaw]]) { const k = raw === undefined ? "" : kind(raw); if (k) return no(field, k === "email" || k === "phone" ? "private" : k); }
  return no("", "");
}

/* ---- the line in the room ---- */
const squareFor = (name, world) => { const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined; return own(world.spots, name) || own(world.spots, own(world.old, name)); };
/* a name we have a square for: theirs, or one that keeps the same hours */
export function zoneFor(zoneName, offset, world) {
  if (squareFor(zoneName, world)) return zoneName;
  const spot = spotOf(zoneName, offset, world);
  return Object.keys(world.spots).find((k) => world.spots[k][0] === spot.column && world.spots[k][1] === spot.row && world.spots[k][2] === spot.offset);
}
export const words = (p, inIt) => [`${inIt ? "in 2027" : "waiting for 2027"}: ${p.name}, in ${p.where}`, `time zone: ${p.zone}`, ...(inIt && p.note ? [`what it's like: ${p.note}`] : []), HOME].join("\n");

/* the room's lines, made into people, as of time t. a note only counts if the room got it after their midnight:
   you can't write from 2027 while you're in 2026. `pool` is returns' pools(), for their Nouns */
export function read(lines, t, world, pool, hide = HIDE) {
  const out = [], seen = new Set();
  for (const m of Array.isArray(lines) ? lines : []) {
    if (!m || m.hidden || m.via || m.parent || hide.includes(m.id) || seen.has(m.id) || !/^m_[0-9a-z]{4,24}$/.test(m.id || "") || (m.from || {}).kind !== "human") continue;
    const body = String(m.body || ""), line = (k) => (new RegExp(`^${k}: (.+)$`, "m").exec(body) || [])[1] || "";
    const head = /^(in|waiting for) 2027: (.+?), in (.+)$/m.exec(body), at = Date.parse(m.at), zone = line("time zone").trim();
    if (!head || !Number.isFinite(at) || !/^[\w+\/-]{2,40}$/.test(zone)) continue;
    const note = head[1] === "in" ? line("what it's like") : "", c = check(head[2], head[3], note ? note : undefined);
    if (c.why) continue;
    /* a zone nobody's heard of could be anywhere, so it waits for the last midnight there is */
    const known = squareFor(zone, world), offset = known ? known[2] : world.zones[world.zones.length - 1].offset;
    const when = Date.parse(m.editedAt || m.at), mid = midnight(offset, world);
    /* ten minutes' grace for a clock that's slow. anything later than that hasn't happened yet */
    const counts = !!c.note && when >= mid && when <= t + 10 * MINUTE;
    seen.add(m.id);
    out.push({ id: m.id, at, name: c.name, where: c.where, zone, offset, note: counts ? c.note : "", noteAt: counts ? when : 0, noun: pool ? nounFor(pool, m.id) : null });
  }
  return out;
}

/* what we've saved (data/2027.json) and what the room says now, one of each. the room's word wins:
   edits replace, anything taken back or taken down comes out, and a line the room has let go of stays */
export function merge(kept, room, hide = HIDE) {
  const messages = Array.isArray(room?.messages) ? room.messages : [], ops = Array.isArray(room?.ops) ? room.ops : [];
  const down = new Set([...hide, ...ops.filter((o) => o?.op === "hide").map((o) => o.id)]), said = new Set([...down, ...messages.map((m) => m?.id)]);
  return [...(kept || []).filter((k) => !said.has(k.id)), ...messages.filter((m) => !down.has(m?.id) && !m?.hidden)].sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || String(a.id).localeCompare(String(b.id)));
}

/* ---- words ---- */
export const percent = (s) => (s < 1 ? s.toFixed(1) : s < 99 ? String(Math.round(s)) : String(Math.floor(Math.min(99.9, s) * 10) / 10)) + "%";
/* the line to say for a midnight: the first, then the second from halfway to the next one */
export function aside(t, lines, lang, world) {
  const s = now(t, world); if (s.nobody) return "";
  const say = lines[String(s.last.offset)]?.[lang] || [], since = Date.parse(s.last.at);
  return (say[1] && s.next && t >= (since + Date.parse(s.next.at)) / 2 ? say[1] : say[0]) || "";
}
export const composeUrl = (text) => `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(HOME)}`;
