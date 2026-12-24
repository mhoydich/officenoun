/* what somebody played, as letters for the end of a link. nothing's kept anywhere.
   "1", then three characters a move: how long since the last one (in fiftieths of a second, 12 bits),
   which drawer (5 bits, 20 is "everything"), and out or in (1 bit). */
import { N } from "./rules.js";
import { start, advance } from "./motion.js";

export const MOVES = 80, SECONDS = 90;
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

export function pack(events, now) {
  const list = events.filter((e) => e.t <= now).sort((a, b) => a.t - b.t);
  let from = Math.max(0, list.length - MOVES);
  while (from < list.length && list[from].t < now - SECONDS) from++;
  /* whatever was already out when the bit we're sending starts goes first, and counts towards the eighty */
  let out = [];
  while (from < list.length) {
    const t0 = list[from].t, was = advance(start(), list.slice(0, from), t0 - .001);
    out = was.fall ? [] : was.anim.flatMap((a, d) => (a.to > 0 ? [{ t: t0, d, on: 1 }] : []));
    const over = out.length + list.length - from - MOVES;
    if (over <= 0) break;
    from += over;
  }
  if (from >= list.length) return "";
  const moves = [...out, ...list.slice(from)];
  let last = moves[0].t, s = "1";
  for (const e of moves) {
    const gap = Math.min(4095, Math.max(0, Math.round((e.t - last) * 50)));
    last += gap / 50;
    const v = gap << 6 | (e.all !== undefined ? N : e.d) << 1 | (e.on > 0 ? 1 : 0);
    s += ABC[v >> 12 & 63] + ABC[v >> 6 & 63] + ABC[v & 63];
  }
  return s;
}
/* the events back, or null if it isn't one of ours */
export function unpack(s) {
  if (typeof s !== "string" || s.length > 1 + MOVES * 3 || !/^1(?:[A-Za-z0-9_-]{3})+$/.test(s)) return null;
  const out = []; let t = .3;
  for (let i = 1; i < s.length; i += 3) {
    const v = ABC.indexOf(s[i]) << 12 | ABC.indexOf(s[i + 1]) << 6 | ABC.indexOf(s[i + 2]);
    const gap = v >> 6, d = v >> 1 & 31, on = v & 1;
    if (d > N || (d === N && on)) return null;
    t += gap / 50;
    out.push(d === N ? { t, all: 0 } : { t, d, on });
  }
  return out;
}
