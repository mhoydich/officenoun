/* somebody's given us a line. what is it? */
import { PW, PH, even, read, pen, hang, lay, rng } from "./line.js";
import { KEYED, ANY } from "./things.js";
const N = 48, KEY = KEYED.map((t) => { const k = pen(t.key).p, f = read(k); return { t, K: even(k, N), cross: f.cross, bend: f.bend, straight: f.straight }; });
/* does it all go on the paper? if it doesn't, everything has to budge up */
export function room(line, marks) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const see = ([x, y]) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }; line.forEach(see); for (const m of marks) if (!m.hide) m.p.forEach(see); const L = 24, T = 24, R = PW - 24, B = PH - 30, z = Math.min(1, (R - L) / (x1 - x0), (B - T) / (y1 - y0)), fix = (a, b, lo, hi) => { const cx = (a + b) / 2 * (1 - z), p = a * z + cx, q = b * z + cx; return cx + (p < lo ? lo - p : q > hi ? hi - q : 0); }; return { z, x: fix(x0, x1, L, R), y: fix(y0, y1, T, B) }; }
export const shift = (p, m) => p.map(([x, y]) => [x * m.z + m.x, y * m.z + m.y]);
/* everything it could be, best first */
export function all(raw, seed = 1) {
  const f = read(raw), out = [], r = rng(seed * 131 + 9), add = (t, marks, score) => { const m = room(raw, marks); if (m.z > .5) out.push({ name: t.name, say: t.say, marks, move: m, score: score - (1 - m.z) * .5 + r() * .16 }); };
  if (!f.dot && !f.mess) {
    const U = even(raw, N), V = U.slice().reverse(), ring = f.closed ? even([...raw, raw[0]], N + 1).slice(0, N) : null;
    for (const { t, K, cross, bend, straight } of KEY) {
      if (!!t.closed !== f.closed || Math.abs(cross - f.cross) > (cross > 3 ? 2 : 1) || !!cross !== !!f.cross) continue; let best = null;
      const go = (k, u, flip, wide = 1) => { const l = lay(k, u), s = l.off + (t.spin ? 0 : Math.max(0, Math.abs(l.turn) - .12) * .32) + Math.abs(Math.log(wide)) * .12; if ((t.spin || Math.abs(l.turn) < .75) && (!best || s < best.s)) best = { s, k, u, flip, wide }; };
      for (const wide of t.spin ? [1] : [1, .6, .72, .85, 1.18, 1.4, 1.65]) if (t.closed) { const k = even([...K.slice(0, -1), K[0]].map(([x, y]) => [x * wide, y]), N + 1).slice(0, N); for (const u of [ring, ring.slice().reverse()]) for (let i = 0; i < N; i++) go(k, [...u.slice(i), ...u.slice(0, i)], false, wide); } else for (const u of [U, V]) for (const m of [1, -1]) go(even(K.map(([x, y]) => [x * wide * m, y]), N), u, m < 0, wide);
      if (!best || (t.ok && !t.ok(f, best.s))) continue; if (!t.closed) best.s += Math.abs(bend - f.bend) * .09 + Math.abs(straight - f.straight) * .28; if (best.s > .36) continue;
      const at = hang(best.k, best.u); add(t, t.rest.map((q) => { const o = pen(q); return { ...o, p: o.p.map(([x, y]) => at([(best.flip ? -x : x) * best.wide, y])) }; }), 1.36 - best.s * 1.8);
    }
  }
  for (const t of ANY) { const q = t.fit(f); if (q) add(t, t.draw(f, rng(seed * 17 + 3)), q); }
  return out.sort((a, b) => b.score - a.score);
}
/* a very small one gets pulled up closer first */
const close = (raw) => { const f = read(raw); if (f.dot || f.D > 340) return raw; const z = 450 / f.D; return raw.map(([x, y]) => [PW / 2 + (x - f.cx) * z, PH / 2 + (y - f.cy) * z]); };
const done1 = (o, near, seed) => ({ name: o.name, say: o.say[seed % o.say.length], line: shift(near, o.move), marks: o.marks.map((m) => ({ ...m, p: shift(m.p, o.move), w: (m.w || 1) * Math.max(.8, Math.min(1, o.move.z)) })) });
/* the one she goes with. she doesn't like doing the same thing twice */
export function pick(raw, seed = 1, done = []) {
  const near = close(raw), o = all(near, seed).map((x) => { const i = done.lastIndexOf(x.name); return { ...x, score: x.score - (i < 0 ? 0 : .5 / (1 + (done.length - 1 - i) * .12)) }; }).sort((a, b) => b.score - a.score)[0];
  return o ? done1(o, near, seed) : null;
}
/* the same one again, for the fridge */
export const again = (raw, seed, name) => { const near = close(raw), o = all(near, seed).find((x) => x.name === name); return o ? done1(o, near, seed) : null; };
