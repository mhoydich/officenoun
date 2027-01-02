/* a sheet of paper, folded the way they showed you in 1873 and your uncle showed you later. every crease goes through the nose,
   so every fold's only a turn about a line through one point, and a folded sheet is sixteen wedges that each know where they've got to */
const D = Math.PI / 180;
export const A = 4.25, LETTER = 11, A4 = 12.021; /* inches: half a sheet across, and the two lengths people have */
/* which bit, from what angle to what angle, is it wing, does the first fold turn it, does the second, and how deep in the pile */
const BITS = [[0, 11.25, 0, 0, 0, 0], [11.25, 22.5, 1, 0, 0, 0], [22.5, 33.75, 1, 0, 1, 3], [33.75, 45, 0, 0, 1, 3], [45, 56.25, 0, 1, 1, 2], [56.25, 67.5, 1, 1, 1, 2], [67.5, 78.75, 1, 1, 0, 1], [78.75, 90, 0, 1, 0, 1]];
/* which fold made each crease */
const MADE = { 0: 1, 45: 2, 22.5: 3, 67.5: 3, 11.25: 5, 33.75: 5, 56.25: 5, 78.75: 5 };
const edge = (q, H) => { const t = Math.tan(q * D); return q >= 90 ? [A, 0] : t * H <= A ? [t * H, H] : [A, A / t]; };
const wedge = (a, b, H) => { const c = Math.atan(A / H) / D; return [[0, 0], edge(a, H), ...(a < c && c < b ? [[A, H]] : []), edge(b, H)]; };
/* 3x3s, by rows */
const mul = (m, n) => m.map((r) => [0, 1, 2].map((j) => r[0] * n[0][j] + r[1] * n[1][j] + r[2] * n[2][j]));
const about = (kx, ky, q) => { const c = Math.cos(q), s = Math.sin(q), v = 1 - c; return [[c + kx * kx * v, kx * ky * v, ky * s], [kx * ky * v, c + ky * ky * v, -kx * s], [-ky * s, kx * s, c]]; };
const I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/* turn about the line at angle q from the middle, on one side (1 right, -1 left), towards whoever's folding */
const crease = (side, q, by) => about(side * Math.sin(q * D), Math.cos(q * D), -side * by * D);
/* the camera. spin it flat on the desk, tip it, turn it, and lean it */
export function view({ spin = 0, tip = 0, turn = 0, lean = 0, roll = 0 } = {}) {
  const z = (q) => { const c = Math.cos(q * D), s = Math.sin(q * D); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; }, x = (q) => { const c = Math.cos(q * D), s = Math.sin(q * D); return [[1, 0, 0], [0, c, -s], [0, s, c]]; }, y = (q) => { const c = Math.cos(q * D), s = Math.sin(q * D); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
  return mul(z(lean), mul(y(turn), mul(x(tip), mul(z(spin), y(roll)))));
}
/* how far along each fold is, from how far along the whole thing is: 0 flat, 1 creased down the middle, 2 corners in, 3 corners in again, 4 shut, 5 wings out */
const cl = (x) => Math.max(0, Math.min(1, x)), ez = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
export const pose = (f, been = f) => ({ been, one: 180 * ez(f - 1), two: 180 * ez(f - 2), half: f < 1 ? 78 * Math.sin(Math.PI * cl(f)) : 90 * ez(f - 3) - 11 * ez(f - 4), wing: 71 * ez(f - 4) });
/* the sixteen wedges, back to front: {poly, m, front, light, depth} */
export function wedges(p, V, H = LETTER) {
  const out = [], sides = [];
  for (const side of [1, -1]) {
    const one = crease(side, 45, p.one), two = crease(side, 22.5, p.two), wing = crease(side, 11.25, -p.wing), half = crease(side, 0, p.half), bits = BITS.map(([a, b, w, f1, f2, deep], i) => { let m = f1 ? one : I; if (f2) m = mul(two, m); if (w) m = mul(wing, m); m = mul(V, mul(half, m)); return { i, side, w, deep, poly: wedge(a, b, H).map(([x, y]) => [side * x, y]), m, front: m[2][2] > 0 }; });
    const at = (b) => { const k = b.poly.reduce((s, q) => [s[0] + q[0] / b.poly.length, s[1] + q[1] / b.poly.length], [0, 0]); return b.m[2][0] * k[0] + b.m[2][1] * k[1]; };
    const pile = p.two <= 0 ? [0, 1, 2, 3, 4, 5, 6, 7] : p.two < 90 ? [0, 1, 6, 7, 2, 3, 4, 5] : [0, 1, 6, 7, 4, 5, 2, 3], split = p.wing > .01;
    for (const w of split ? [0, 1] : [2]) { let l = pile.map((i) => bits[i]).filter((b) => w === 2 || b.w === w); const base = bits[w === 2 ? 1 : w]; if (!base.front) l = l.reverse(); sides.push({ d: at(base), l }); }
  }
  sides.sort((a, b) => a.d - b.d); for (const s of sides) out.push(...s.l); return out;
}
const L = (() => { const v = [-.42, -.74, .52], n = Math.hypot(...v); return v.map((q) => q / n); })();
/* draw it. sheet's a picture of the side you write on, k is pixels an inch, and x, y is where the nose goes */
export function paper(c, sheet, { p = pose(0), V = view(), x = 0, y = 0, k = 40, H = LETTER, white = [255, 253, 246], dark = [132, 138, 166], back = .07 } = {}) {
  for (const b of wedges(p, V, H)) {
    const m = b.m, s = b.front ? 1 : -1, n = [m[0][2] * s, m[1][2] * s, m[2][2] * s], lit = n[0] * L[0] + n[1] * L[1] + n[2] * L[2], g = Math.max(.12, Math.min(1, .46 + .62 * lit)); c.save(); c.transform(m[0][0] * k, m[1][0] * k, m[0][1] * k, m[1][1] * k, x, y); c.beginPath(); b.poly.forEach(([q, r], i) => i ? c.lineTo(q, r) : c.moveTo(q, r)); c.closePath();
    const col = `rgb(${white.map((v, i) => Math.round(dark[i] + (v - dark[i]) * g)).join(",")})`; c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 1.1 / k; c.lineJoin = "round"; c.fill(); c.stroke(); c.save(); c.clip(); c.globalAlpha *= b.front ? 1 : back; c.globalCompositeOperation = "multiply"; c.drawImage(sheet, -A, 0, 2 * A, H); c.restore(); c.strokeStyle = "rgba(40,48,80,.24)"; c.lineWidth = 1 / k; const B = BITS[b.i]; for (const q of [B[0], B[1]]) { if ((MADE[q] || 9) > p.been + .6) continue; const e = edge(q, H); c.beginPath(); c.moveTo(0, 0); c.lineTo(b.side * e[0], e[1]); c.stroke(); } c.restore();
  }
}
/* where a point on the sheet's got to */
export const where = (q, r, side, p, V, { x = 0, y = 0, k = 40, H = LETTER } = {}) => { const a = Math.atan2(Math.abs(q), r) / D, b = wedges(p, V, H).find((w) => w.side === side && BITS[w.i][0] <= a && a <= BITS[w.i][1]); return b ? [x + k * (b.m[0][0] * q + b.m[0][1] * r), y + k * (b.m[1][0] * q + b.m[1][1] * r)] : null; };
