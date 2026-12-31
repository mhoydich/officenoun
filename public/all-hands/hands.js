/* a hand held up against a wall, and ochre blown round it. it's sausages and a palm, in centimeters. CC0 */
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* knuckle, which way it points when it's relaxed, how long, how thick at the bottom and the top */
const FINGER = [[2.8, 2.9, .13, 8.4, 1.05, .86], [.75, 3.25, .02, 9.3, 1.07, .9], [-1.3, 2.8, -.1, 8.7, 1.02, .84], [-3.15, 1.8, -.25, 6.7, .9, .73]];
const cap = (ax, ay, bx, by, ra, rb) => ({ ax, ay, dx: bx - ax, dy: by - ay, l: 1 / ((bx - ax) ** 2 + (by - ay) ** 2 || 1), ra, rb });
/* the shape of one: how far the fingers are spread, how long each is (somebody's always got one tucked in), where the thumb's gone */
export function hand({ spread = 1, len = [1, 1, 1, 1, 1], bend = [0, 0, 0, 0], thumb = 0, wrist = 0 } = {}) {
  const C = []; for (let i = 0; i < 4; i++) { const [x, y, a, l, r0, r1] = FINGER[i], L = (l - r1) * len[i + 1], t = a * spread * 1.18 + bend[i] * .09 + .02, m = .47, k = t + bend[i] * .1, mx = x + Math.sin(t) * L * m, my = y + Math.cos(t) * L * m; C.push(cap(x, y, mx, my, r0, (r0 + r1) / 2 + .04)); C.push(cap(mx, my, mx + Math.sin(k) * L * (1 - m), my + Math.cos(k) * L * (1 - m), (r0 + r1) / 2 + .03, r1)); }
  const a = .62 + .3 * spread + thumb * .22, x = 2.5, y = -3.4, jx = x + Math.sin(a - .06) * 4.1, jy = y + Math.cos(a - .06) * 4.1, T = 4 * len[0]; C.push(cap(x, y, jx, jy, 1.75, 1.18), cap(jx, jy, jx + Math.sin(a - .16) * T, jy + Math.cos(a - .16) * T, 1.12, .84));
  for (const [i, px] of [1.9, .6, -.7, -1.95].entries()) C.push(cap(px, -4.6, FINGER[i][0] * .98, FINGER[i][1], 1.35, 1.12)); C.push(cap(.1, -2.2, .1, 1.2, 3.1, 2.7)); C.push(cap(wrist * -.4, -5, wrist * -3.2, -15, 2.75, 3.5)); return C;
}
/* how far a point is from it. less than nothing is inside */
export function far(C, x, y) { let d = 99; const K = .42; for (const c of C) { const px = x - c.ax, py = y - c.ay, h = Math.max(0, Math.min(1, (px * c.dx + py * c.dy) * c.l)), q = Math.hypot(px - c.dx * h, py - c.dy * h) - (c.ra + (c.rb - c.ra) * h), e = Math.max(0, K - Math.abs(d - q)) / K; d = Math.min(d, q) - e * e * K * .25; } return d; }
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
/* cheap noise for the spray */
export function grain(seed) { const n = 64, R = rng(seed), g = new Float32Array(n * n).map(() => R()); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, r) => g[(p & 63) + (r & 63) * n]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; }
/* where the mouth was: a few puffs round the edge of the hand. each is a place, a size and how much was in it */
export function puffs(seed, big = 1) { const R = rng(seed), P = [], n = 7 + Math.floor(R() * 4), o = R() * 6.28; for (let i = 0; i < n; i++) { const a = o + i / n * 6.28 * (R() < .5 ? 1 : -1) + R() * .5, up = Math.sin(a) > -.3; P.push({ x: Math.cos(a) * (6.2 + R() * 2.2), y: 2.6 + Math.sin(a) * (up ? 8.6 : 6.6) + R() * 1.4, s: (3.3 + R() * 1.7) * big, k: .75 + R() * .5 }); } P.push({ x: 0, y: 5, s: 7.4 * big, k: .5 }); return P; }
/* a breath of ochre, in so many stages: only how thick it is, see-through where the hand was. S: dots to a centimeter */
export const BOX = { x0: -16, x1: 16, y0: -14, y1: 21 };
export function breath({ S = 16, seed = 1, pose = {}, stages = 6, strong = 1.15 }) {
  const w = Math.round((BOX.x1 - BOX.x0) * S), h = Math.round((BOX.y1 - BOX.y0) * S), P = puffs(seed), n = P.length, C = hand(pose), G = grain(seed + 9), R = rng(seed + 77), out = Array.from({ length: stages }, () => new Uint8ClampedArray(w * h)), last = P.map((_, k) => Math.min(stages - 1, Math.floor(k / n * stages)));
  for (let j = 0; j < h; j++) { const y = BOX.y1 - (j + .5) / S; for (let i = 0; i < w; i++) { const x = BOX.x0 + (i + .5) / S, fleck = R(); let any = 0; for (const q of P) { const dx = x - q.x, dy = y - q.y; any = Math.max(any, 1 - (dx * dx + dy * dy) / (q.s * q.s * 6)); } if (any <= 0) continue; const g2 = G(x * 5.2, y * 5.2), d = far(C, x, y); if (d < -.3) continue; const edge = smooth(-.12, .2, d + (g2 - .5) * .22); if (!edge) continue; const g1 = G(x * 1.3 + 7, y * 1.3 + 3), rim = smooth(0, 3, Math.min(x - BOX.x0, BOX.x1 - x, y - BOX.y0, BOX.y1 - y)), m = (.55 + .75 * g1) * (.72 + .5 * g2) * (.62 + .5 * Math.exp(-Math.max(0, d) * .16)); let p = 0, k = 0;
      for (let s = 0; s < stages; s++) { while (k < n && last[k] <= s) { const q = P[k++], dx = x - q.x, dy = y - q.y, e = (dx * dx + dy * dy) / (q.s * q.s); if (e < 7) p += q.k * Math.exp(-e) * rim; } if (p < .012) continue; let a = (1 - Math.exp(-p * 1.75 * strong)) * m; if (a < .3 && fleck > .965) a += .34 * fleck * p * 3; out[s][j * w + i] = Math.min(1, a * (.86 + .28 * fleck) * edge) * 246; } } }
  return { w, h, S, out };
}
