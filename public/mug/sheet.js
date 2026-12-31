/* a sheet of paper that coffee can land on. nothing here touches the page, so the film and the tests can use it too */
import { print, puddles, dry, depth, rng } from "./wet.js";
const { exp, floor, min, max, round, sqrt, abs, sin, cos, PI } = Math;
const BROWN = [.60, 1.10, 1.92], INK = 1 / 64, MOST = 640; /* how much light coffee takes out of the paper: least of the red, most of the blue */
const FADE = BROWN.map((k) => Float32Array.from({ length: MOST + 1 }, (_, i) => exp(-k * i * INK)));

export function paper(W, H, seed = 5) {
  const R = rng(seed), lay = (step) => { const w = floor((W + H) / step) + 3, h = floor((W + H) / step) + 3, g = Float32Array.from({ length: w * h }, () => R() * 2 - 1); return (x, y) => { const u = x / step, v = y / step, i = floor(u), j = floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), k = j * w + i; return (g[k] * (1 - p) + g[k + 1] * p) * (1 - q) + (g[k + w] * (1 - p) + g[k + w + 1] * p) * q; }; };
  const raw = Float32Array.from({ length: W * H }, () => R() * 2 - 1), b = lay(4.3), c = lay(11), d = lay(90), up = new Float32Array(W * H), at = (i) => raw[i] || 0;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) up[i] = (at(i) * 4 + (at(i - 1) + at(i + 1) + at(i - W) + at(i + W)) * 2 + at(i - W - 1) + at(i - W + 1) + at(i + W - 1) + at(i + W + 1)) / 16 * .95 + b(x * .8 + y * .6, abs(y * .8 - x * .6)) * .3 + c(x, y) * .16;
  /* fibers */
  for (let n = W * H / 420; n > 0; n--) { let x = R() * W, y = R() * H, t = R() * PI * 2; const m = (R() - .42) * .5, long = 8 + R() * 22; for (let s = 0; s < long; s++) { const i = floor(y) * W + floor(x); if (x >= 0 && y >= 0 && x < W && y < H) up[i] += m * (1 - s / long); t += (R() - .5) * .5; x += cos(t); y += sin(t); } }
  const base = new Float32Array(W * H); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const l = i > 0 ? up[i - 1] : 0, u = i >= W ? up[i - W] : 0; base[i] = 1 + ((up[i] - l) + (up[i] - u)) * .021 + d(x, y) * .008 + up[i] * .006; }
  return { up, base };
}

export class Sheet {
  constructor(W = 900, H = 1125, { seed = 5, tint = [250, 245, 233], print: put = null } = {}) {
    Object.assign(this, { W, H, tint, ...paper(W, H, seed) }); const n = W * H; this.D = new Float32Array(n); this.S = new Float32Array(n); this.L = new Float32Array(n); this.ink = put; this.got = new Uint8Array(n); this.px = new Uint8ClampedArray(n * 4); this.wet = []; this.dried = []; this.luck = rng(seed + 9); this.dirty = [0, 0, W, H]; for (let i = 0; i < n; i++) this.dot(i, false);
  }
  /* one pixel: paper, what's printed on it, coffee, water */
  dot(i, wet) {
    const { W, S, D, L, px, up, base, tint, ink } = this; let r = i < W || i >= D.length - W ? 0 : D[i] * .52 + (D[i - 1] + D[i + 1] + D[i - W] + D[i + W]) * .12, s = 0, nx = 0, ny = 0, l = 0;
    if (wet) { l = L[i]; if (l > 0) { s = S[i] * .4 + (S[i - 1] + S[i + 1] + S[i - W] + S[i + W]) * .15; nx = (L[i - 1] - L[i + 1]) * .5; ny = (L[i - W] - L[i + W]) * .5; } }
    const grain = 1 - up[i] * (l > 0 ? .1 : .42), k = min(MOST, max(0, (r * grain + s) / INK)), f = floor(k), u = k - f, g = min(MOST, f + 1), damp = l > 0 ? .955 - .03 * min(1, l / 12) : 1, b = base[i] * damp; let shine = 0;
    if (l > .05) { /* the window, bent in the coffee */
      const m = 1 / sqrt(nx * nx * .011 + ny * ny * .011 + 1), ax = nx * .105 * m, ay = ny * .105 * m, rz = 2 * m * m - 1, rx = 2 * m * ax / max(.05, rz), ry = 2 * m * ay / max(.05, rz), X = (rx + 1.02) / .62, Y = (ry + 1.02) / .74; if (rz > .05 && X > 0 && X < 1 && Y > 0 && Y < 1) { const e = min(X, 1 - X, Y, 1 - Y) * 9; shine = min(1, e) * (abs(X - .5) < .055 || abs(Y - .46) < .05 ? .12 : .8); } shine += max(0, ax + ay) * .16; }
    for (let c = 0; c < 3; c++) { const t = FADE[c][f] * (1 - u) + FADE[c][g] * u, v = tint[c] * b * t * (ink && ink[i * 4 + 3] ? 1 - ink[i * 4 + 3] / 255 * (1 - ink[i * 4 + c] / 255) * .94 : 1); px[i * 4 + c] = v + (255 - v) * shine; } px[i * 4 + 3] = 255;
  }
  /* put something down. x and y are its middle */
  land(spec) {
    const p = print(spec), ox = round(spec.x) - p.half, oy = round(spec.y) - p.half, { W, H } = this;
    for (let y = 0; y < p.w; y++) for (let x = 0; x < p.w; x++) if (ox + x < 3 || oy + y < 3 || ox + x > W - 4 || oy + y > H - 4) p.mask[y * p.w + x] = 0;
    const all = puddles(p, { seed: spec.seed }); for (const q of all) {
      q.ox = ox; q.oy = oy; q.x0 = 1e9; q.y0 = 1e9; q.x1 = q.y1 = 0; const see = [], got = this.got; for (const c of q.cells) { const x = c % q.w + ox, y = floor(c / q.w) + oy; q.x0 = min(q.x0, x - 2); q.y0 = min(q.y0, y - 2); q.x1 = max(q.x1, x + 2); q.y1 = max(q.y1, y + 2); const i = y * W + x; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const k = i + b * W + a; if (!got[k]) { got[k] = 1; see.push(k); } } }
      for (const k of see) got[k] = 0;
      q.see = Int32Array.from(see); q.now = new Float32Array(q.n); q.on = Int32Array.from(q.cells, (c) => (floor(c / q.w) + oy) * W + c % q.w + ox); q.spec = spec; this.wet.push(q);
      for (let i = 0; i < q.n; i++) this.D[q.on[i]] += .085 * min(1, .35 + q.h[i] / 14);
    }
    return all;
  }
  splat(A, x, y, m) { const { W } = this, i = floor(x), j = floor(y), u = x - i, v = y - j, q = j * W + i; A[q] += m * (1 - u) * (1 - v); A[q + 1] += m * u * (1 - v); A[q + W] += m * (1 - u) * v; A[q + W + 1] += m * u * v; }
  step(dt) {
    if (!this.wet.length) return false; const { S, L, D } = this;
    for (const q of this.wet) for (let i = 0; i < q.see.length; i++) S[q.see[i]] = L[q.see[i]] = 0;
    for (const q of this.wet) {
      let sum = 0; dry(q, dt, (i) => this.splat(D, q.X[i] + q.ox, q.Y[i] + q.oy, i < q.us ? .34 : .24), this.luck); if (q.done) continue;
      for (let c = 0; c < q.n; c++) { const d = depth(q, c); q.now[c] = d; sum += d; } const deep = q.left * .25 / max(1, sum); for (let c = 0; c < q.n; c++) { const i = q.on[c], d = q.now[c]; if (d > L[i]) L[i] = d; S[i] = max(S[i], min(2.6, d * deep * 1.5)); }
    }
    const box = this.dirty; for (const q of this.wet) { for (let i = 0; i < q.see.length; i++) this.dot(q.see[i], true); box[0] = min(box[0], q.x0); box[1] = min(box[1], q.y0); box[2] = max(box[2], q.x1); box[3] = max(box[3], q.y1); }
    for (const q of this.wet) if (q.done) { q.X = q.X.slice(0, q.us); q.Y = q.Y.slice(0, q.us); q.cells = q.h = q.T = q.qx = q.qy = q.size = q.stuck = q.now = q.see = q.on = q.seats = q.at = q.mask = q.tx = q.ty = null; this.dried.push(q); } this.wet = this.wet.filter((q) => !q.done); return true;
  }
  paint(c) { const [a, b, x, y] = this.dirty; if (x <= a) return; this.img ??= new ImageData(this.px, this.W, this.H); c.putImageData(this.img, 0, 0, max(0, a), max(0, b), x - a, y - b); this.dirty = [1e9, 1e9, 0, 0]; }
  /* let everything dry without watching */
  finish(step = .05) { while (this.wet.length) this.step(step); }
}
