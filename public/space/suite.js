// Which offices there are, who's in them, and how one travels in a link. No drawing in here, so it can be tested by itself.
import { ORDER, mark } from '../no-peeking/noun.js';
import { clean } from '../no-peeking/link.js';

export const PER = 4, SIGN = 22, BACK = 44, DOOR = 140, HERE = 'https://officenoun.xyz/space/', ROOM = '#offices';
export const WALLS = [['butter', '#ffd98a'], ['peach', '#ffb89c'], ['mint', '#a9e2ca'], ['sky', '#a3c9ff'], ['lilac', '#cdb8ff'], ['paper', '#f7ecd6'], ['tomato', '#f0705a'], ['pine', '#3f8d7c']];
export const THINGS = ['plant', 'lamp', 'fish', 'mug', 'radio', 'trophy', 'cake', 'cat', 'papers', 'phone'];
/** What the last people left behind, and what we'd say about it. */
export const LEFT = [
  ['chair', 'The last people left a chair.'], ['box', 'There’s a box in here. We haven’t opened it.'], ['cat', 'The cat doesn’t come with it. The cat won’t leave, either.'], ['plant', 'The plant’s had better years.'],
  ['ladder', 'Somebody was halfway through painting it.'], ['phone', 'The phone rings sometimes. It’s never for us.'], ['mop', 'It’s been mopped. That’s as much as we can say.'], ['blind', 'Good light in the mornings. The blind sticks.'],
];

// ---- the building ----------------------------------------------------------------------------------------------------
/** Ten floors of four, and it gets taller before it fills up. */
export const floorsFor = (taken) => Math.max(10, Math.ceil((taken + 10) / PER));
/** The lobby's the first floor, and there's no thirteenth. */
export const floorName = (i) => (i + 2 < 13 ? i + 2 : i + 3);
export const suitesOn = (floors) => Array.from({ length: floors * PER }, (_, k) => floorName(Math.floor(k / PER)) * 100 + (k % PER) + 1);
export const real = (n) => Number.isInteger(n) && n % 100 >= 1 && n % 100 <= PER && n >= 200 && n < 10000 && Math.floor(n / 100) !== 13;
const seed = (n) => { let h = n * 2654435761 >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
export const left = (n) => LEFT[(Math.floor(n / 100) * 3 + (n % 100) * 5 + (seed(n) % 2)) % LEFT.length];

// ---- one office ------------------------------------------------------------------------------------------------------
/** A web address we'd be willing to look at, written out in full, or ''. It still has to be looked at by one of us before it opens. */
export function door(text) {
  let t = String(text || '').trim(); if (/^@\w{1,15}$/.test(t)) t = 'https://x.com/' + t.slice(1); // somebody's put their name on X
  t = t.replace(/^http:/i, 'https:'); if (!t || t.length > DOOR || /[\s<>"'`\\]/.test(t)) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) t = 'https://' + t;
  let u; try { u = new URL(t); } catch { return ''; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port || !/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z][a-z0-9-]{1,}$/i.test(u.hostname) || u.href.length > DOOR) return '';
  return u.href;
}
export const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };

const pack = (s) => encodeURIComponent(s).replace(/[~!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
/** { suite, picks, wall, thing, sign, back, door } → "1.304.k3x2.9ab1.00zz.1c4d.27~soup%20news~we're%20in~https%3A%2F%2F…" */
export function write(o) {
  return ['1.' + o.suite + ORDER.map((k) => '.' + mark(o.picks[k])).join('') + '.' + o.wall + o.thing, pack(clean(o.sign, SIGN)), pack(clean(o.back, BACK)), pack(door(o.door))].join('~').replace(/~+$/, '');
}
/** Gives null for anything that isn't one of ours. */
export function read(text, parts) {
  const t = String(text || '').replace(/^#/, ''); if (!t || t.length > 900) return null;
  const [look, ...rest] = t.split('~'), c = look.split('.'); if (c.length !== 7 || c[0] !== '1') return null;
  const suite = Number(c[1]); if (!/^\d{3,4}$/.test(c[1]) || !real(suite)) return null;
  const picks = {}; for (let i = 0; i < 4; i += 1) { const n = parts.code[ORDER[i]].get(c[i + 2]); if (!n) return null; picks[ORDER[i]] = n; }
  if (!/^\d\d$/.test(c[6]) || !WALLS[+c[6][0]] || !THINGS[+c[6][1]]) return null;
  const say = (s, n) => { try { return clean(decodeURIComponent(s || ''), n); } catch { return ''; } };
  let to = ''; try { to = door(decodeURIComponent(rest[2] || '')); } catch { /* no door, then */ }
  return { suite, picks, wall: +c[6][0], thing: +c[6][1], sign: say(rest[0], SIGN), back: say(rest[1], BACK), door: to };
}
/** The same office, whichever room it ended up in. */
export const same = (a, b) => write({ ...a, suite: 201 }) === write({ ...b, suite: 201 });
/** What's wrong with it, in words, or ''. */
export function wrong(o) {
  if (!clean(o.sign, SIGN)) return 'It needs a sign. One word’s fine.';
  if (String(o.door || '').trim() && !door(o.door)) return 'That address doesn’t look right. It should look like yoursite.com.';
  return '';
}
export const note = (o) => `suite ${o.suite} is taken. the sign says “${clean(o.sign, SIGN)}”.\n${HERE}#${write(o)}`;

// ---- who's in --------------------------------------------------------------------------------------------------------
/** The ones we've looked at come first and keep their numbers. Everybody else is moving in, in the order they came; if a room's gone they get the next one up. */
export function tenants(book, messages, parts) {
  const all = new Map(), done = new Set(book.gone || []);
  for (const t of book.in || []) { const o = read(t.look, parts); if (!o) continue; if (t.from) done.add(t.from); all.set(o.suite, { ...o, open: true, ours: !!t.ours, id: t.from || '' }); }
  const twice = new Set();
  for (const m of [...(messages || [])].sort((a, b) => a.seq - b.seq)) {
    if (done.has(m.id)) continue;
    const hit = /officenoun\.xyz\/space\/#(\S{20,900})/.exec(m.body || ''), o = hit && read(hit[1], parts); if (!o || twice.has(hit[1])) continue;
    twice.add(hit[1]); let list = suitesOn(floorsFor(all.size)), at = list.indexOf(o.suite), n = o.suite;
    if (all.has(n) || at < 0) { n = 0; for (let k = 1; k <= list.length; k += 1) { const s = list[(Math.max(at, 0) + k) % list.length]; if (!all.has(s)) { n = s; break; } } }
    if (n) all.set(n, { ...o, suite: n, wanted: o.suite, open: false, ours: false, id: m.id });
  }
  return all;
}
/** The door either side of this one: the next office along that's open and leads somewhere else. */
export function beside(all, suite, way = 1) {
  const list = [...all.values()].filter((o) => o.open && o.door).sort((a, b) => a.suite - b.suite), me = all.get(suite), mine = me && host(me.door);
  const order = way > 0 ? [...list.filter((o) => o.suite > suite), ...list.filter((o) => o.suite < suite)] : [...list.filter((o) => o.suite < suite).reverse(), ...list.filter((o) => o.suite > suite).reverse()];
  return order.find((o) => host(o.door) !== mine) || null;
}
