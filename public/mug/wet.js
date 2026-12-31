/* How coffee dries, worked out on a grid of one-pixel squares.
   The edge stays where it landed. More of it evaporates at the edge than in the middle, so coffee has to flow outward to make up for it, and it takes the grounds along (Deegan and others, 1997). The shallower it gets, the faster that has to go, so at the end they run (Marín and others, 2011). */
const { sin, cos, sqrt, min, max, abs, PI, floor, ceil, hypot, atan2, exp, round } = Math, TAU = PI * 2;
export const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* a wobble that joins up when it's gone all the way round */
const wobble = (r, from, to, fall = .7) => { const w = []; for (let k = from; k <= to; k++) w.push([k, r() * TAU, (r() * .6 + .7) * (k / from) ** -fall]); const s = sqrt(w.reduce((n, x) => n + x[2] * x[2], 0) / 2); return (th) => { let v = 0; for (const [k, p, a] of w) v += a * sin(k * th + p); return v / s; }; };
const table = (f) => { const t = Float32Array.from({ length: 1025 }, (_, i) => f(i / 1024 * TAU - PI)); return (th) => { const x = (th + PI) / TAU * 1024, i = min(1023, max(0, floor(x))); return t[i] + (t[i + 1] - t[i]) * (x - i); }; };
/* a rough surface: smooth noise on a lattice */
const rough = (r, step) => { const n = 64, g = Float32Array.from({ length: n * n }, () => r() * 2 - 1); return (x, y) => { x = x / step + 640; y = y / step + 640; const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, o) => g[((j + o) & 63) * n + ((i + p) & 63)]; return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; }; };

/* where the coffee is when the mug's been lifted. tilt: null for the whole ring, or the way it leaned */
export function print({ kind = "ring", r = 105, seed = 1, tilt = null }) {
  const R = rng(seed + 11), grit = rough(R, 3.1), grit2 = rough(R, 9), pad = kind === "ring" ? 34 : 40, half = ceil(r + pad), w = half * 2 + 1, mask = new Uint8Array(w * w), put = (x, y) => { if (x >= 0 && y >= 0 && x < w && y < w) mask[y * w + x] = 1; };
  if (kind === "ring") {
    const line = table(wobble(R, 2, 9)), fat = table(wobble(R, 1, 7, .4)), fine = table(wobble(R, 9, 40, .3)), pool = R() * TAU, second = pool + 1.8 + R() * 2, base = 2.5 + r * .022, away = (a, b) => abs(atan2(sin(a - b), cos(a - b)));
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const dx = x - half, dy = y - half, d = hypot(dx, dy); if (abs(d - r) > 26) continue; const th = atan2(dy, dx), p = exp(-((away(th, pool) / .34) ** 2)), p2 = exp(-((away(th, second) / .2) ** 2));
      let wd = base * (1 + .42 * fat(th) + .13 * fine(th)) + p * base * 1.5 + p2 * base * .7, mid = r + line(th) * .9 + p * base * .8;
      if (tilt !== null) wd = wd * ease(1.5, .85, away(th, tilt)) * 1.15 - ease(1.05, 1.6, away(th, tilt)) * 6;
      if (abs(d - mid) < wd + grit(x, y) * 1.1 + grit2(x, y) * .7 && wd > base * .42) put(x, y);
    }
    const drops = floor(R() * R() * 5); for (let i = 0; i < drops; i++) { const a = tilt === null ? R() * TAU : tilt + (R() - .5) * 1.6, q = r + 13 + R() * 15, s = 1.7 + R() * R() * 4.2; blob(q * cos(a) + half, q * sin(a) + half, s, .1); }
  } else { blob(half, half, r, .085); const n = r < 17 ? 0 : 1 + floor(R() * 4); for (let i = 0; i < n; i++) { const a = R() * TAU, q = r * 1.12 + 5 + R() * 24, s = 2 + R() * R() * 7; blob(half + q * cos(a), half + q * sin(a), s, .1); } }
  function blob(cx, cy, s, k) { const f = table(wobble(R, 2, 8, .9)); for (let y = floor(cy - s * 1.5 - 3); y <= cy + s * 1.5 + 3; y++) for (let x = floor(cx - s * 1.5 - 3); x <= cx + s * 1.5 + 3; x++) { const dx = x - cx, dy = y - cy; if (hypot(dx, dy) < s * (1 + k * f(atan2(dy, dx))) + (s > 6 ? grit(x, y) * 1.1 : 0)) put(x, y); } }
  return { w, half, mask, ring: kind === "ring" };
}

const DEEP = 13; /* how far coffee stands up before its own weight flattens it, in pixels */
/* one shape can be several puddles, and each one dries on its own */
export function puddles({ w, half, mask, ring }, { seed = 1 } = {}) {
  const seen = new Int32Array(w * w).fill(-1), out = [], R = rng(seed + 77);
  for (let s = 0; s < w * w; s++) if (mask[s] && seen[s] < 0) {
    const cells = [s]; seen[s] = 0; for (let i = 0; i < cells.length; i++) { const c = cells[i], x = c % w; for (const n of [x > 0 ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w]) if (n >= 0 && n < w * w && mask[n] && seen[n] < 0) { seen[n] = cells.length; cells.push(n); } }
    if (cells.length < 5) continue; out.push(puddle(cells, seen, mask, w, half, R, ring && cells.length > 400));
  }
  return out;
}
function puddle(cells, at, mask, w, half, R, ring) {
  const n = cells.length, near = new Int32Array(n * 4), h = new Float64Array(n), J = new Float64Array(n), psi = new Float64Array(n), qx = new Float32Array(n), qy = new Float32Array(n), T = new Float32Array(n);
  for (let i = 0; i < n; i++) { const c = cells[i], x = c % w; near[i * 4] = x > 0 && mask[c - 1] ? at[c - 1] : -1; near[i * 4 + 1] = x < w - 1 && mask[c + 1] ? at[c + 1] : -1; near[i * 4 + 2] = c >= w && mask[c - w] ? at[c - w] : -1; near[i * 4 + 3] = c + w < w * w && mask[c + w] ? at[c + w] : -1; }
  /* how deep it stands: flat in the middle of a big spill, round on top of a thin line */
  const k = 1 / (DEEP * DEEP), D = 4 + k; for (let it = 0; it < 90; it++) { let most = 0; for (let i = 0; i < n; i++) { let s = 1; for (let j = 0; j < 4; j++) { const q = near[i * 4 + j]; if (q >= 0) s += h[q]; } const v = h[i] + 1.7 * (s / D - h[i]); most = max(most, abs(v - h[i])); h[i] = max(.02, v); } if (most < .004) break; }
  let top = 0; for (let i = 0; i < n; i++) top = max(top, h[i]);
  /* it leaves fastest where it's thinnest */
  for (let i = 0; i < n; i++) J[i] = (h[i] / top + .035) ** -.5;
  /* how long each bit has got: thin stretches of a ring go first, a spill goes all together */
  const bins = ring ? 72 : 1, A = new Float64Array(bins), B = new Float64Array(bins), spot = new Float32Array(n);
  for (let i = 0; i < n; i++) { spot[i] = bins === 1 ? 0 : (atan2(floor(cells[i] / w) - half, cells[i] % w - half) / TAU + .5) * bins; const b = min(bins - 1, floor(spot[i])); A[b] += h[i]; B[b] += J[i]; }
  const last = new Float64Array(bins); for (let b = 0; b < bins; b++) { let u = 0, v = 0; for (let d = -2; d <= 2; d++) { const q = (b + d + bins) % bins, m = 3 - abs(d); u += A[q] * m; v += B[q] * m; } last[b] = u / (v || 1); }
  let long = 0; for (let i = 0; i < n; i++) { if (bins === 1) T[i] = last[0]; else { const f = spot[i] - .5, b = floor(f), u = f - b; T[i] = last[(b + bins) % bins] * (1 - u) + last[(b + 1) % bins] * u; } long = max(long, T[i]); }
  const takes = 4 + 11 * top / (top + 55), speed = long / takes; for (let i = 0; i < n; i++) { T[i] /= speed; J[i] *= speed; } long = takes;
  /* and so which way it has to flow */
  const goes = min(240, 50 + ceil(sqrt(n) * 1.4)); for (let it = 0; it < goes; it++) for (let i = 0; i < n; i++) { let s = h[i] / T[i] - J[i], m = 0; for (let j = 0; j < 4; j++) { const q = near[i * 4 + j]; if (q >= 0) { s += psi[q]; m++; } } if (m) psi[i] += 1.82 * (s / m - psi[i]); }
  for (let i = 0; i < n; i++) { const l = near[i * 4], r = near[i * 4 + 1], u = near[i * 4 + 2], d = near[i * 4 + 3]; qx[i] = -((r >= 0 ? psi[r] : psi[i]) - (l >= 0 ? psi[l] : psi[i])) / ((r >= 0) + (l >= 0) || 1); qy[i] = -((d >= 0 ? psi[d] : psi[i]) - (u >= 0 ? psi[u] : psi[i])) / ((d >= 0) + (u >= 0) || 1); }
  /* the grounds: more of them where it's deeper. some of them are us */
  let sum = 0; const run = new Float64Array(n); for (let i = 0; i < n; i++) run[i] = sum += min(h[i], 40) + .8;
  const us = n < 60 ? 0 : round(n / (SEAT * SEAT) * .72), count = us + round(min(12000, n * 1.35 + 40)), X = new Float32Array(count), Y = new Float32Array(count), size = new Float32Array(count), stuck = new Uint8Array(count), side = ceil(w / SEAT), seats = new Uint8Array(side * side);
  const some = () => { const v = R() * sum; let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (run[m] < v) lo = m + 1; else hi = m; } return lo; };
  for (let i = 0; i < count; i++) { let c = cells[some()], tries = 0; if (i < us) while (tries++ < 12) { const q = floor(floor(c / w) / SEAT) * side + floor(c % w / SEAT); if (!seats[q]) { seats[q] = 1; break; } c = cells[some()]; } X[i] = c % w + (R() - .5) * (i < us ? .3 : 1); Y[i] = floor(c / w) + (R() - .5) * (i < us ? .3 : 1); size[i] = .35 + R() * R() * (i < us ? 1.5 : 3.4); }
  seats.fill(0); return { n, w, half, cells, at, mask, h, T, qx, qy, top, long, t: 0, us, count, X, Y, size, stuck, left: count, seats, side, tx: new Float32Array(us), ty: new Float32Array(us), late: 0, over: false, done: false };
}
export const SEAT = 3; /* one of us is three pixels across */
/* where a seat is: staggered rows, and nobody stands quite straight */
const frac = (v) => v - floor(v), place = (n, side) => { const row = floor(n / side); return [(n % side + (row % 2 ? .78 : .28)) * SEAT + (frac(sin(n * 12.9898) * 43758.5453) - .5) * 1.5, (row + .5) * SEAT + (frac(sin(n * 78.233) * 12543.123) - .5) * 1.3]; };
/* the nearest empty one, so everybody ends up shoulder to shoulder */
function sit(p, i) {
  const { w, at, cells, seats, side } = p, a = floor(p.X[i] / SEAT), b = floor(p.Y[i] / SEAT); let best = -1, far = 1e9;
  for (let r = 0; r < 7 && best < 0; r++) for (let y = b - r; y <= b + r; y++) for (let x = a - r; x <= a + r; x++) { if (max(abs(x - a), abs(y - b)) !== r || x < 0 || y < 0 || x >= side || y >= side || seats[y * side + x]) continue; const [mx, my] = place(y * side + x, side); const c = min(w - 1, max(0, round(my))) * w + min(w - 1, max(0, round(mx))); if (cells[at[c]] !== c) continue; /* that's somebody else's puddle */ const d = hypot(mx - p.X[i], my - p.Y[i]); if (d < far) { far = d; best = y * side + x; } }
  if (best < 0) { p.tx[i] = p.X[i]; p.ty[i] = p.Y[i]; return; } seats[best] = 1; [p.tx[i], p.ty[i]] = place(best, side);
}
/* let some time go by. landed(i) is called for everybody who stops */
export function dry(p, dt, landed, R) {
  if (p.done) return; const { w, at, mask, h, T, qx, qy, X, Y, size, stuck, count, us, tx, ty } = p, steps = max(1, ceil(dt / .034)), s = dt / steps, rest = (i) => { stuck[i] = 1; p.left--; landed(i); }, stop = (i) => { if (i < us) { sit(p, i); stuck[i] = 2; p.late++; } else rest(i); };
  for (let k = 0; k < steps; k++) {
    p.t += s; if (p.t >= p.long && !p.over) { for (let i = 0; i < count; i++) if (!stuck[i]) stop(i); p.over = true; }
    /* the ones who've stopped floating still have to find somewhere to stand */
    for (let i = 0; i < us; i++) if (stuck[i] === 2) { const dx = tx[i] - X[i], dy = ty[i] - Y[i], d = hypot(dx, dy), v = (8 + (i % 7)) * s; if (d <= v) { X[i] = tx[i]; Y[i] = ty[i]; p.late--; rest(i); } else { X[i] += dx / d * v; Y[i] += dy / d * v; } }
    if (p.over) { if (!p.late) { p.done = true; return; } continue; }
    for (let i = 0; i < count; i++) {
      if (stuck[i]) continue; const x = X[i], y = Y[i], c = round(y) * w + round(x), q = mask[c] ? at[c] : -1; if (q < 0) { stop(i); continue; }
      const deep = h[q] * (1 - p.t / T[q]); if (deep < size[i]) { stop(i); continue; }
      let vx = qx[q] / deep, vy = qy[q] / deep; const v = hypot(vx, vy), most = i < us ? 15 : 60; if (v > most) { vx *= most / v; vy *= most / v; } const j = (i < us ? .1 : .22) * sqrt(s * 50), nx = x + vx * s + (R() - .5) * j, ny = y + vy * s + (R() - .5) * j, c2 = round(ny) * w + round(nx); if (mask[c2]) { X[i] = nx; Y[i] = ny; }
    }
  }
}
export const depth = (p, q) => max(0, p.h[q] * (1 - p.t / p.T[q]));
