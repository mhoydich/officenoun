/* A small painter. Give it a hill and a kind of light, and it paints the walk home, one brushstroke at a time.
   Everything is drawn here from numbers: no picture files, no model. CC0. */
export const W = 1080, H = 1350, SEA = 668;
const { min, max, sin, cos, exp, hypot, atan2, floor, PI, abs } = Math;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const rng = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function field(seed) {
  const r = rng(seed), p = new Float32Array(65536); for (let i = 0; i < 65536; i++) p[i] = r();
  const n = (x, y) => { const a = floor(x), b = floor(y), f = x - a, g = y - b, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (i, j) => p[((j & 255) << 8) | (i & 255)]; return mix(mix(q(a, b), q(a + 1, b), u), mix(q(a, b + 1), q(a + 1, b + 1), u), v); };
  return (x, y, o = 4) => { let s = 0, w = .5, t = 0; for (let i = 0; i < o; i++) { s += n(x + i * 17.3, y - i * 9.1) * w; t += w; x *= 2.03; y *= 2.03; w *= .5; } return s / t; };
}

/* six kinds of light. a bad day gets the best evening. */
export const LIGHT = {
  gold: { sky: ['#4f78b8', '#9fa9cf', '#f5b995', '#ffdf94'], sun: [.80, .455, 58, '#fff3c4', '#ffc46b'], cloud: ['#8f7fbb', '#ff9f8a', '#ffe3b8'], far: ['#8d86bd', '#6f6ea6'], sea: ['#7f97c4', '#ffcf8f'], field: ['#f0b545', '#c98f35', '#8f9148', '#5c6b50'], dark: '#3b3a5e', odd: ['#ff7a4d', '#b58ad0', '#ffe08a'], bloom: ['#ff5f3f', '#ff8a5c', '#fff0cf'], path: '#ffe9b8', wood: '#5a3b3e', ink: '#fff6df', wall: ['#fff0d2', '#d9a889'], roof: ['#c8503a', '#7d3140'], glow: '#ffd25e' },
  blue: { sky: ['#2f7fce', '#6fb6e6', '#bfe3ee', '#fdf0cf'], sun: [.79, .17, 50, '#fffbe6', '#ffe9a3'], cloud: ['#9db3dd', '#e9eef5', '#ffffff'], far: ['#86b5bd', '#5f9aa0'], sea: ['#2f86b5', '#bfe6ea'], field: ['#c4cf57', '#86b34c', '#4f944f', '#2f6f56'], dark: '#1f4a5a', odd: ['#f6de63', '#5bb7a0', '#e9f0a0'], bloom: ['#ff4f3a', '#ff6f52', '#fff6df'], path: '#fff0c9', wood: '#6a4a3c', ink: '#ffffff', wall: ['#ffffff', '#b9cde0'], roof: ['#e2573c', '#9c3a40'], glow: '#fff0a8' },
  rose: { sky: ['#6f78b8', '#b39fcb', '#efb9bd', '#ffe3bf'], sun: [.62, .40, 46, '#fff1d6', '#ffcfae'], cloud: ['#8d83b8', '#e7a9b9', '#ffe6d8'], far: ['#a690bd', '#8580ad'], sea: ['#8a9bc6', '#f6cdbf'], field: ['#cdb673', '#9fa766', '#748c62', '#54705f'], dark: '#3f4a63', odd: ['#e79a9a', '#a58fc4', '#e6e0a0'], bloom: ['#ffffff', '#ffd1d8', '#ff8fa0'], path: '#fff0d6', wood: '#5c454f', ink: '#fffaf0', wall: ['#fff3e2', '#c9a7b8'], roof: ['#a94c5a', '#5f3a55'], glow: '#ffdf8a' },
  storm: { sky: ['#3f5a78', '#6f8fa6', '#a9bfb9', '#f7e3a1'], sun: [.70, .445, 40, '#fffbe0', '#f6dc8c'], cloud: ['#2f4763', '#7b8fa8', '#e6e7dc'], far: ['#6d8b97', '#4d6d7e'], sea: ['#3f7486', '#e2dfae'], field: ['#a9c260', '#6fa15a', '#3f7f62', '#26594f'], dark: '#1c3a48', odd: ['#d8e27c', '#6fc3b0', '#f3efb8'], bloom: ['#ffc83d', '#ffe08a', '#ffffff'], path: '#f6ecc6', wood: '#4a3a3a', ink: '#ffffff', wall: ['#fff6e0', '#a9b9b8'], roof: ['#d8683c', '#7d3a3c'], glow: '#ffd65e' },
  dawn: { sky: ['#5fa9b8', '#a7d3c6', '#fbdcb4', '#ffb591'], sun: [.60, .425, 50, '#fff8dc', '#ffd08f'], cloud: ['#7fa7b8', '#ffc9a8', '#fff3df'], far: ['#7fb0b0', '#5c9399'], sea: ['#5aa3b0', '#ffd9b0'], field: ['#e3d36b', '#a8bf5e', '#64a06a', '#3c7668'], dark: '#21505e', odd: ['#ffb27a', '#79d3bd', '#fff0a8'], bloom: ['#ff7f6a', '#ffb39c', '#fff8e6'], path: '#fff2cf', wood: '#5f4a42', ink: '#ffffff', wall: ['#fffaf0', '#b9cfc9'], roof: ['#e0644a', '#9a4646'], glow: '#ffe07a' },
  night: { sky: ['#0e1547', '#1f2f7a', '#41539f', '#8b83bd'], sun: [.80, .165, 44, '#fffdf0', '#a9b6e6'], cloud: ['#1b2560', '#3f4f9a', '#8f97cf'], far: ['#33407f', '#253169'], sea: ['#1d2f70', '#b9c3ea'], field: ['#4f7f86', '#35616f', '#274a66', '#1a2f55'], dark: '#0f1a42', odd: ['#6f79c0', '#79d3bd', '#8a78b8'], bloom: ['#dfe6ff', '#9fb0ee', '#ffd98a'], path: '#b9c6e6', wood: '#141c40', ink: '#fff6df', wall: ['#8f9bd0', '#3b4a86'], roof: ['#4a3f7d', '#231f55'], glow: '#ffcf4d' },
};
for (const l of Object.values(LIGHT)) for (const k in l) l[k] = Array.isArray(l[k]) ? l[k].map((v) => (typeof v === 'string' ? hex(v) : v)) : k === 'ink' ? l[k] : hex(l[k]);

/* points: 0 (bottom of the hill) to 1 (top), left to right. rise: how much of the picture the hill may use, 0 to 1. */
export function hill(points, rise = 1) {
  const n = points.length, amp = mix(46, 400, clamp(rise)), base = 800 + amp / 2, END = .775 * W, last = points[n - 1];
  const raw = (x) => { if (x >= END) return last; const f = clamp(x / END) * (n - 1), i = min(n - 2, floor(f)); return mix(points[i], points[i + 1], f - i); };
  const smooth = (wide) => { const Y = new Float32Array(W + 1), step = max(2, wide / 6); for (let x = 0; x <= W; x++) { let s = 0, w = 0; for (let k = -wide * 2; k <= wide * 2; k += step) { const g = exp(-k * k / (wide * wide)); s += raw(clamp(x + k, 0, W)) * g; w += g; } Y[x] = base - (s / w) * amp; } return (x) => { x = clamp(x, 0, W); const i = min(W - 1, floor(x)); return mix(Y[i], Y[i + 1], x - i); }; };
  const at = smooth(17), soft = smooth(120);
  return { at, soft, slope: (x) => (at(x + 9) - at(x - 9)) / 18, end: END };
}

/* returns a list of small jobs; run them all for the finished picture, or a few each frame to watch it being painted. */
export function painting(ctx, ridge, light, seed) {
  const L = LIGHT[light], r = rng(seed), F = field(seed ^ 0x5bd1e995), jobs = [], sun = { x: L.sun[0] * W, y: L.sun[1] * H, r: L.sun[2] };
  const skyAt = (x, y) => {
    const t = clamp(y / SEA) * 3, i = min(2, floor(t)); let c = blend(L.sky[i], L.sky[i + 1], ease(0, 1, t - i));
    const d = hypot(x - sun.x, (y - sun.y) * 1.15); c = blend(c, L.sun[4], .85 * exp(-d / 210));
    const q = F(x / 330, y / 118), lit = clamp((q - F((x + (sun.x - x) * .07) / 330, (y + (sun.y - y) * .16 - 9) / 118)) * 5 + .5), m = ease(.5, .66, q) * (1 - .55 * exp(-d / 90));
    return blend(c, blend(L.cloud[0], blend(L.cloud[1], L.cloud[2], ease(.45, .95, lit)), ease(.12, .62, lit)), m * .92);
  };
  const farY = (k, x) => SEA - (k ? 18 : 40) - (k ? 74 : 120) * F(x / (k ? 210 : 330) + k * 40, 3.7 + k, 3) * (k ? ease(W * .95, W * .2, x) : ease(W * .1, W, x));
  const jig = (c, a) => { const l = (r() - .5) * 2 * a, w = (r() - .5) * a; return [c[0] + l * 255 + w * 90, c[1] + l * 250, c[2] + l * 235 - w * 90]; };
  /* one loaded brush: a handful of bristles, each a slightly different color, that run dry at different moments */
  const brush = (x, y, a, len, wid, c, bend = 0, dry = .75) => {
    const n = max(3, min(11, floor(wid / 2.6))), s = sin(a), k = cos(a), s2 = sin(a + bend), k2 = cos(a + bend); ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const o = ((i + .5) / n - .5) * wid + (r() - .5) * 1.6, b = jig(c, .035 + .05 * abs(i / n - .5)), u = (r() * .22) * len, e = len * (1 - r() * .3), ex = u + (e - u) / 2;
      ctx.strokeStyle = `rgba(${b[0] | 0},${b[1] | 0},${b[2] | 0},${dry + r() * .22})`; ctx.lineWidth = wid / n * (1.15 + r() * .7);
      const px = x - k * len / 2 - s * o, py = y - s * len / 2 + k * o; ctx.beginPath(); ctx.moveTo(px + k * u, py + s * u); ctx.quadraticCurveTo(px + k * ex, py + s * ex, px + k * ex + k2 * (e - ex), py + s * ex + s2 * (e - ex)); ctx.stroke();
    }
  };
  const over = (gap, x0, y0, x1, y1, f) => { const P = []; for (let y = y0; y < y1; y += gap) for (let x = x0; x < x1; x += gap) P.push([x + (r() - .5) * gap * 1.5, y + (r() - .5) * gap * 1.5]); for (let i = P.length - 1; i > 0; i--) { const j = floor(r() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; } for (let i = 0; i < P.length; i += 40) { const S = P.slice(i, i + 40); jobs.push(() => S.forEach(([x, y]) => f(x, y))); } };
  /* a thin wash goes on before each part, so the pencil shows until the paint gets there */
  const wash = (cols, y0, y1, below) => jobs.push(() => { const g = ctx.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), `rgb(${c.map((v) => v * .93 | 0)})`)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, ridge.at(0)); for (let x = 0; x <= W; x += 6) ctx.lineTo(x, ridge.at(x)); if (below) { ctx.lineTo(W, H); ctx.lineTo(0, H); } else { ctx.lineTo(W, y0); ctx.lineTo(0, y0); } ctx.closePath(); ctx.save(); ctx.clip(); ctx.fillRect(0, y0, W, y1 - y0); ctx.restore(); });
  wash(L.sky, 0, SEA + 6);
  /* sky */
  const wind = (x, y) => { const d = hypot(x - sun.x, y - sun.y), a = (F(x / 420 + 9, y / 260 + 4, 3) - .5) * 1.7, t = atan2(y - sun.y, x - sun.x) + PI / 2, w = exp(-d / 150); return mix(a, atan2(sin(t), cos(t)) , w * .9); };
  const under = (x, y) => y > ridge.at(x) + 26;
  for (const [gap, len, wid, pre] of [[54, 170, 46, 1], [31, 104, 23, 1], [19, 62, 12, .62]]) over(gap, -20, -20, W + 20, SEA + 20, (x, y) => { if (under(x, y) || r() > pre) return; brush(x, y, wind(x, y), len * (.7 + r() * .6), wid, r() < .05 ? blend(skyAt(x, y), L.odd[1], .35) : skyAt(x, y), (r() - .5) * .5); });
  if (light === 'night') jobs.push(() => { for (let i = 0; i < 90; i++) { const x = r() * W, y = r() ** 1.4 * SEA * .82, s = 2 + r() * 3.4; if (under(x, y)) continue; for (let k = 0; k < 3; k++) brush(x + (r() - .5) * 4, y + (r() - .5) * 4, r() * PI, s * 2.2, s * 1.5, L.sun[3], 0, .7); } });
  jobs.push(() => { for (let k = 0; k < 90; k++) { const a = r() * PI * 2, d = sun.r * (.95 + r() * .75); brush(sun.x + cos(a) * d, sun.y + sin(a) * d, a + PI / 2, 46, 10, blend(L.sun[4], skyAt(sun.x + cos(a) * d * 2, sun.y + sin(a) * d * 2), (d / sun.r - .95) * 1.1), .5, .5); } for (let k = 0; k < 70; k++) { const a = r() * PI * 2, d = sun.r * .82 * Math.sqrt(r()); brush(sun.x + cos(a) * d, sun.y + sin(a) * d, a + PI / 2, 34, 13, blend(L.sun[3], L.sun[4], d / sun.r * .35), .7, .85); } });
  /* far hills, then the sea */
  for (const k of [0, 1]) for (const [gap, len, wid] of [[22, 58, 17], [13, 34, 9]]) over(gap, -10, SEA - 170, W + 10, SEA + 8, (x, y) => { const top = farY(k, x); if (y < top || under(x, y)) return; const c = blend(L.far[k], skyAt(x, SEA - 30), .34 - k * .14 + .25 * ease(60, 0, y - top) * F(x / 60, y / 50, 2)); brush(x, y, (farY(k, x + 14) - farY(k, x - 14)) / 28 * .9 + (r() - .5) * .3, len, wid, c); });
  wash([blend(L.sea[0], L.sky[2], .3), blend(L.sea[0], L.dark, .4)], SEA, 1100);
  for (const [gap, len, wid] of [[19, 92, 13], [12, 50, 6]]) over(gap, -20, SEA + 4, W + 20, 1040, (x, y) => { if (under(x, y)) return; const deep = ease(SEA, 1010, y), shine = exp(-(((x - sun.x) / (60 + (y - SEA) * .75)) ** 2)) * (.45 + .55 * F(x / 34, y / 7, 2)); let c = blend(blend(L.sea[0], skyAt(x, 250), .22), L.dark, deep * .4); c = blend(c, L.sea[1], clamp(shine * 1.15 + (F(x / 90, y / 11, 2) > .63 ? .4 : 0))); brush(x, y, (r() - .5) * .07, len * (.6 + r() * .7), wid * (1 + deep * .6), c); });
  /* the hill he walks */
  const ground = (x, y) => {
    const top = ridge.at(x), d = y - top, far = y - mix(top, ridge.soft(x), ease(6, 130, d)), z = clamp(far / 560), patch = F(x / 240 + 3, (y + ridge.soft(x) * .4) / 130, 4), face = clamp(.5 + (sun.x - x) / W * ridge.slope(x) * -.9 * ease(150, 0, d));
    let v = clamp(z * 1.7 + (patch - .5) * 1.9 - (face - .5) * .5 + .2) * 3; const i = min(2, floor(v)); let c = blend(L.field[i], L.field[i + 1], v - i);
    c = blend(c, L.sun[4], .5 * exp(-d / 34) * (light === 'night' ? .5 : 1)); return blend(c, L.dark, ease(.45, 1.15, z) * .62);
  };
  const lay = (x, y) => { const d = y - ridge.at(x), a = atan2((ridge.soft(x + 30) - ridge.soft(x - 30)) / 60, 1); return mix(mix(atan2(ridge.slope(x), 1), a, ease(10, 90, d)), .28 * sin(x / 170 + seed % 7) + .1, ease(60, 360, d)); };
  wash([L.field[1], L.field[2], blend(L.field[3], L.dark, .5)], 560, H, true);
  for (const [gap, len, wid] of [[44, 130, 42], [26, 78, 21], [16, 42, 10]]) over(gap, -20, 520, W + 20, H + 20, (x, y) => { const d = y - ridge.at(x); if (d < wid * .35) return; const c = r() < .09 ? blend(ground(x, y), L.odd[floor(r() * 3)], .5) : ground(x, y); brush(x, y, lay(x, y) + (r() - .5) * .5, len * (.7 + r() * .6), min(wid, d * 1.5), c, (r() - .5) * .6); });
  over(15, -10, 560, W + 10, H + 10, (x, y) => { const d = y - ridge.at(x); if (d < 16 || r() < .3) return; const z = clamp(d / 520), h = mix(9, 40, z) * (.7 + r() * .7); brush(x, y - h * .3, -PI / 2 + (r() - .5) * .8, h, mix(3.4, 7, z), blend(ground(x, y), r() < .5 ? L.field[0] : L.dark, .3 + r() * .22), (r() - .5) * .7, .62); });
  jobs.push(() => { for (let i = 0; i < 26; i++) { const cx = r() * W, cy = mix(860, H, r() ** .7), n = 7 + r() * 16; for (let k = 0; k < n; k++) { const x = cx + (r() - .5) * 260, y = cy + (r() - .5) * 74, d = y - ridge.at(x); if (d < 46) continue; const s = mix(5, 17, clamp(d / 520)), c = L.bloom[floor(r() ** 1.6 * 3)]; for (let q = 0; q < 3; q++) brush(x + (r() - .5) * s * .7, y + (r() - .5) * s * .5, r() * PI, s, s * .62, jig(c, .05), .5, .8); } } });
  /* the path along the top */
  jobs.push(() => { for (let x = -10; x < W + 10; x += 7) { const a = atan2(ridge.slope(x), 1); brush(x, ridge.at(x) + 7 + r() * 5, a, 34, 9, blend(L.path, ground(x, ridge.at(x) + 40), r() * .3), 0, .8); } });
  return jobs;
}

/* a fence with a post for every hour, and the house he's going to */
export function furniture(ctx, ridge, light, seed, posts = 24) {
  const L = LIGHT[light], r = rng(seed ^ 77), rgb = (c, a = 1) => `rgba(${c.map((v) => v | 0)},${a})`, line = (x0, y0, x1, y1, w, c) => { for (let k = 0; k < 4; k++) { const b = c.map((v) => v + (r() - .5) * 46); ctx.strokeStyle = rgb(b, .85); ctx.lineWidth = w * (.4 + r() * .4); ctx.lineCap = 'round'; ctx.beginPath(); const j = () => (r() - .5) * w * .7; ctx.moveTo(x0 + j(), y0 + j()); ctx.lineTo(x1 + j(), y1 + j()); ctx.stroke(); } };
  const X = Array.from({ length: posts + 1 }, (_, i) => i / posts * ridge.end * .985);
  for (let i = 0; i < posts; i++) for (const h of [17, 33]) line(X[i], ridge.at(X[i]) - h, X[i + 1], ridge.at(X[i + 1]) - h, 5, L.wood);
  X.forEach((x) => { line(x, ridge.at(x) + 6, x + (r() - .5) * 4, ridge.at(x) - 45, 8, L.wood); line(x + 2, ridge.at(x) - 4, x + 2, ridge.at(x) - 42, 2.4, blend(L.wood, L.sun[4], .6)); });
  const X0 = ridge.end + 14, Y0 = ridge.at(W - 40) + 10, k0 = 1.34, x = 0, y = 0, w = 146, h = 118; ctx.save(); ctx.translate(X0, Y0); ctx.scale(k0, k0); const dab = (px, py, len, wid, a, c) => { for (let k = 0; k < 5; k++) { const b = c.map((v) => v + (r() - .5) * 34); ctx.strokeStyle = rgb(b, .8); ctx.lineWidth = wid * (.3 + r() * .35); ctx.lineCap = 'butt'; const o = (r() - .5) * wid * .8; ctx.beginPath(); ctx.moveTo(px - cos(a) * len / 2 - sin(a) * o, py - sin(a) * len / 2 + cos(a) * o); ctx.lineTo(px + cos(a) * len / 2 - sin(a) * o, py + sin(a) * len / 2 + cos(a) * o); ctx.stroke(); } };
  const poly = (P, c) => { ctx.fillStyle = rgb(c); ctx.beginPath(); P.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fill(); }, inside = (P, f) => { ctx.save(); ctx.beginPath(); P.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.clip(); f(); ctx.restore(); };
  const wall = [[x, y], [x, y - h], [x + w, y - h], [x + w, y]], roof = [[x - 17, y - h + 6], [x + 28, y - h - 74], [x + w - 22, y - h - 74], [x + w + 20, y - h + 6]], pot = [[x + 96, y - h - 58], [x + 96, y - h - 108], [x + 120, y - h - 108], [x + 120, y - h - 58]];
  poly(pot, L.roof[1]); inside(pot, () => { for (let i = 0; i < 14; i++) dab(x + 108, y - h - 108 + i * 5, 30, 6, 0, i % 3 ? L.roof[0] : L.roof[1]); });
  poly(wall, L.wall[1]); inside(wall, () => { for (let i = 0; i < 130; i++) dab(x + r() * w, y - r() * h, 34, 11, PI / 2 + (r() - .5) * .3, blend(L.wall[0], L.wall[1], clamp(r() * .9 + .1))); });
  poly(roof, L.roof[1]); inside(roof, () => { for (let i = 0; i < 120; i++) { const q = r(); dab(x - 17 + r() * (w + 36), y - h + 6 - q * 80, 38, 9, (r() - .5) * .14, blend(L.roof[0], L.roof[1], clamp(.9 - q + (r() - .5) * .5))); } });
  const door = [[x + 22, y], [x + 22, y - 74], [x + 60, y - 74], [x + 60, y]]; poly(door, L.wood); inside(door, () => { for (let i = 0; i < 26; i++) dab(x + 22 + r() * 38, y - r() * 74, 40, 7, PI / 2, blend(L.wood, L.odd[0], .25 + r() * .2)); });
  ctx.restore(); const put = (a, b) => [X0 + a * k0, Y0 + b * k0];
  return { door: put(41, 0), window: [...put(80, -84), 44 * k0, 42 * k0], pot: put(108, -h - 112) };
}

/* the varnish: the paint catches the light a little, and there's canvas underneath */
export function varnish(ctx, seed) {
  const im = ctx.getImageData(0, 0, W, H), d = im.data, L = new Float32Array(W * H), r = rng(seed ^ 991), grain = new Float32Array(4096); for (let i = 0; i < 4096; i++) grain[i] = (r() - .5) * 5;
  for (let i = 0, j = 0; i < d.length; i += 4, j++) L[j] = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const j = y * W + x, e = clamp((L[j + W + 1] - L[j - W - 1]) * -.2, -15, 15) + ((x & 3) < 2 === (y & 3) < 2 ? 1.6 : -1.6) + grain[(x * 7 + y * 131) & 4095]; const i = j * 4; d[i] += e; d[i + 1] += e; d[i + 2] += e * .92; }
  ctx.putImageData(im, 0, 0);
}
