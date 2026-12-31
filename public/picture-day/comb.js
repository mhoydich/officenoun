/* sorting, with a comb. the pixels under it get put in order along the way you
   pull, from not very hairy to very hairy. every change is two pixels trading
   places, so nothing's added to the picture and nothing's thrown away. CC0 */
export function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const HALF = 95, TOOTH = 12, GAP = .75;
const HAIRY = 128, RING = 256;

/* P is the picture, one number a pixel. o.hair and o.back are colors, or leave them out and it'll look where you start */
export function Comb(P, W, H, o = {}) {
  const N = W * H, K = new Uint8Array(N), R = o.half || HALF, n = Math.round(2 * R / GAP / TOOTH) * TOOTH;
  const path = new Int32Array(n * RING), m = new Int32Array(n), len = new Int32Array(n), off = new Float32Array(n), far = new Float32Array(n), dry = new Float32Array(n), r = rng(o.seed || 5);
  let x = 0, y = 0, a = null, on = false;
  /* how much like hair each pixel is: 70's the wall behind, 200's the hair */
  function tone(hair, back) { const X = hair[0] - back[0], Y = hair[1] - back[1], Z = hair[2] - back[2], q = X * X + Y * Y + Z * Z || 1; for (let i = 0; i < N; i++) { const c = P[i], t = (((c & 255) - back[0]) * X + ((c >> 8 & 255) - back[1]) * Y + ((c >> 16 & 255) - back[2]) * Z) / q; K[i] = Math.max(0, Math.min(255, 70 + t * 130)); } }
  function patch(cx, cy, h) { const s = [0, 0, 0]; let k = 0; for (let j = Math.max(0, cy - h); j <= Math.min(H - 1, cy + h); j += 2) for (let i = Math.max(0, cx - h); i <= Math.min(W - 1, cx + h); i += 2) { const c = P[j * W + i]; s[0] += c & 255; s[1] += c >> 8 & 255; s[2] += c >> 16 & 255; k++; } return s.map((v) => v / (k || 1)); }
  function guess(px, py) { const hair = patch(Math.round(px), Math.round(py), 14), L = patch(50, 60, 40), Q = patch(W - 50, 60, 40); let back = L.map((v, i) => (v + Q[i]) / 2); if (Math.hypot(...hair.map((v, i) => v - back[i])) < 40) { const g = (hair[0] * .3 + hair[1] * .59 + hair[2] * .11) < 118 ? 100 : -100; back = hair.map((v) => Math.max(0, Math.min(255, v + g))); } tone(hair, back); }
  if (o.hair) tone(o.hair, o.back);
  /* hair goes in locks, one to a gap in the comb, and neighbors do nearly the same thing */
  function locks() {
    let v = 0, w = 0, z = 0;
    for (let k = 0; k < n; k++) {
      if (k % TOOTH === 0) { v = r(); w = r(); z = r(); }
      const e = 1 - Math.pow(Math.abs(k / (n - 1) * 2 - 1), 4), c = Math.abs((k % TOOTH) / (TOOTH - 1) * 2 - 1);
      len[k] = Math.max(4, Math.min(240, (34 + 190 * v + r() * 8) * (.25 + .75 * e)));
      off[k] = -(w * 40) - c * c * 16 - (1 - e) * 34 - r() * 5;
      far[k] = Math.min(len[k] * .62, (110 * (.12 + z) + r() * 10) * (.3 + .7 * e) * (1 - .3 * c)); dry[k] = 1e9; m[k] = 0;
    }
  }
  const at = (k, i) => path[k * RING + (i & 255)];
  /* one more pixel for one hair: walk it back until it's behind something hairier */
  function add(k, q) {
    const c = m[k]; if (c && at(k, c - 1) === q) return;
    if (K[q] < HAIRY) { if (++dry[k] > far[k]) { m[k] = 0; return; } } else dry[k] = 0;   // it's run out, and slipped through the comb
    path[k * RING + (c & 255)] = q; m[k] = c + 1;
    const lo = Math.max(0, c - len[k]), p = P[q], h = K[q]; let i = c, to = q;
    while (i > lo) { const f = at(k, i - 1); if (K[f] <= h) break; P[to] = P[f]; K[to] = K[f]; to = f; i--; }
    P[to] = p; K[to] = h;
  }
  /* behind the teeth each lock gathers itself up, with the hairiest in the middle */
  function pair(u, v, age) { const i = m[u] - age, j = m[v] - age; if (i < 0 || j < 0) return; const p = at(u, i), q = at(v, j); if (p !== q && K[p] > K[q] && K[p] > HAIRY - 30) { const c = P[p], d = K[p]; P[p] = P[q]; K[p] = K[q]; P[q] = c; K[q] = d; } }
  function gather(b) { const h = TOOTH >> 1, age = len[b + h] + 2; for (let s = 0; s < 2; s++) { for (let j = 0; j < h - 1; j++) pair(b + j, b + j + 1, age); for (let j = TOOTH - 1; j > h; j--) pair(b + j, b + j - 1, age); } }
  return {
    get x() { return x; }, get y() { return y; }, get a() { return a; }, get on() { return on; },
    down(px, py) { x = px; y = py; a = null; on = true; if (!o.hair) guess(px, py); locks(); },
    to(px, py) {
      if (!on) return; let dx = px - x, dy = py - y; const d = Math.hypot(dx, dy); if (d < 1) return;
      const want = Math.atan2(dy, dx); if (a == null) a = want; const s = Math.ceil(d); dx /= s; dy /= s;
      for (let j = 0; j < s; j++) {
        x += dx; y += dy; let e = want - a; while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI; a += e * .06; const c = Math.cos(a), q = Math.sin(a);
        for (let k = 0; k < n; k++) { const l = -R + k * GAP, X = Math.round(x - q * l + c * off[k]), Y = Math.round(y + c * l + q * off[k]); if (X >= 0 && Y >= 0 && X < W && Y < H) add(k, Y * W + X); }
        for (let k = 0; k < n; k += TOOTH) gather(k);
      }
    },
    up() { on = false; }
  };
}

/* a smooth way through a few points, and how to walk along it */
export function curve(p, n = 20) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]; for (let k = 1; k <= n; k++) { const t = k / n, u = t * t, v = u * t, f = (j) => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * v); o.push([f(0), f(1)]); } } return o; }
export function walk(p) { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { d: L[L.length - 1], at(s) { let i = 1; while (i < L.length - 1 && L[i] < s) i++; if (p.length < 2) return p[0]; const k = Math.max(0, Math.min(1, (s - L[i - 1]) / (L[i] - L[i - 1] || 1))); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; } }; }
