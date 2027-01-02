/* Five poaches. Each one is a single point, shown all at once: where the ball was, where everybody ran, and what order it
   happened in. Measurements are in feet from the middle of the net. Minus is the far side. The ball obeys the net. CC0. */
export const W = 2000, H = 2500, S = 46, CX = 1000, NY = 1358, UP = 0.85, PX = 10;
const ORDER = ["pickle", "baseball", "sandwich", "volleyball", "couch", "fox", "duck", "microwave", "toaster", "crab", "egg", "milk", "rabbit", "taxi", "chicken", "owl"];
/* a shot: when it starts and ends, from and to (x, y, height), how much it arcs, and the number chalked where it was hit */
const s = (t0, t1, a, b, arc, n, at) => ({ t0, t1, a, b, arc, n, at });

export const SCENES = [
  {
    id: "centerfield", sun: [-0.95, -0.42], ball: "#eaff3b", end: 4.4,
    shots: [
      s(0.3, 1.2, [5.6, 22.9, 2.4], [-6.4, -19.6, 0], 3.6, 1, [-3.5, 1.1]), s(1.2, 1.5, [-6.4, -19.6, 0], [-7, -23, 2.5], 0.5),
      s(1.5, 2.75, [-7, -23, 2.5], [3.1, 12.4, 0], 9, 2, [-2.4, 2.2]), s(2.75, 3.3, [3.1, 12.4, 0], [1.9, 18.4, 2.7], 1.5),
      s(3.3, 4, [1.9, 18.4, 2.7], [0.7, -13.4, 0], 3, 3, [3.2, -1.4]), s(4, 4.35, [0.7, -13.4, 0], [0.3, -20.5, 1.6], 1),
    ],
    who: [
      { n: "duck", at: [[0, -5.6, -23.6], [1.6, -5.6, -23.6], [3.2, -4.6, -14.6], [4.4, -4.4, -13.6]], hit: [1.5] },
      { n: "microwave", at: [[0, 5.4, -7.8], [4.4, 5.2, -7.9]], hit: [] },
      { n: "baseball", hero: 1, at: [[0, -5.6, 22.7], [1.7, -5.6, 22.7], [3.1, 0, 19.7], [4.4, 0, 19.1]], hit: [3.3], ghosts: [1.75, 2.15, 2.55] },
      { n: "pickle", at: [[0, 4.4, 23.3], [1.4, 4.6, 23.3], [2.9, 7, 23.1], [4.4, 7, 23.1]], hit: [0.3] },
    ],
  },
  {
    id: "simple", sun: [0.3, -0.24], ball: "#ffe81f", end: 2.7,
    shots: [
      s(0.2, 1.05, [-4.6, -20.4, 2.6], [2.6, 12.6, 0], 7.5, 2, [-4.1, 1.6]), s(1.05, 1.55, [2.6, 12.6, 0], [1.9, 18.2, 2.7], 1.4),
      s(1.55, 2.15, [1.9, 18.2, 2.7], [-3.1, -11.3, 0], 2.9, 3, [3.2, -1.2]), s(2.15, 2.6, [-3.1, -11.3, 0], [-4.5, -20.6, 0.7], 0.5),
    ],
    who: [
      { n: "toaster", at: [[0, -5.4, -21], [0.4, -5.4, -21], [2.1, -4.6, -11.9], [2.7, -4.6, -11.6]], hit: [0.2], ghosts: [0.75, 1.35] },
      { n: "crab", at: [[0, 5.4, -7.8], [2.7, 5.2, -7.9]], hit: [] },
      { n: "sandwich", hero: 1, at: [[0, -4.6, 22.2], [0.35, -4.6, 22.2], [1.4, 0, 19.5], [2.7, 0, 19]], hit: [1.55], ghosts: [0.4, 0.85] },
      { n: "pickle", at: [[0, 5.2, 23.2], [1.4, 7, 23.1], [2.7, 7, 23.1]], hit: [] },
    ],
  },
  {
    id: "spike", sun: [0.9, -0.5], ball: "#eaff3b", end: 3.1,
    shots: [
      s(0.2, 0.75, [0.9, 18.4, 2.6], [3.9, -7.9, 2.7], 2.1, 3, [3.3, 1.9]), s(0.75, 2.1, [3.9, -7.9, 2.7], [1.9, 7.6, 5.2], 7.4, 4, [4.9, 1.2]),
      s(2.1, 2.42, [1.9, 7.6, 5.2], [0.2, -11.4, 0], 0.55, 5, [2.4, 1.2]), s(2.42, 3.05, [0.2, -11.4, 0], [-1.5, -23.6, 6.4], 1.6),
    ],
    who: [
      { n: "egg", at: [[0, -4.8, -8], [3.1, -4.6, -8.3]], hit: [] },
      { n: "milk", at: [[0, 5.2, -7.9], [3.1, 4.9, -8.2]], hit: [0.75] },
      { n: "volleyball", hero: 1, at: [[0, -0.9, 19.2], [0.4, -0.9, 19.2], [1.9, 0, 8.4], [3.1, 0, 8.3]], hit: [0.2, 2.1], ghosts: [0.45, 0.95, 1.4] },
      { n: "pickle", at: [[0, 6.4, 22.6], [0.5, 6.4, 22.6], [2.2, 6.6, 10.4], [3.1, 6.6, 10]], hit: [] },
    ],
  },
  {
    id: "lazy", sun: [1.75, -0.5], ball: "#fff23a", end: 4,
    shots: [
      s(0.2, 1.65, [-3.1, -22.6, 2.3], [1, 7.7, 4.2], 9.5, 4, [-4.2, 2.4]), s(1.65, 2.75, [1, 7.7, 4.2], [4.6, -3.2, 0], 2.9, 5, [1.9, 1.4]),
      s(2.75, 3.3, [4.6, -3.2, 0], [5.9, -4.9, 0], 1.25), s(3.3, 3.65, [5.9, -4.9, 0], [6.7, -5.9, 0], 0.5), s(3.65, 3.85, [6.7, -5.9, 0], [7.1, -6.5, 0], 0.15),
    ],
    who: [
      { n: "rabbit", at: [[0, -4.3, -22.9], [2.1, -4.3, -22.9], [4, -1.6, -13.8]], hit: [0.2] },
      { n: "taxi", at: [[0, 5.2, -22.9], [2, 5.2, -22.9], [4, 6, -12.6]], hit: [], ghosts: [2.05, 2.9] },
      { n: "couch", hero: 1, at: [[0, -1.1, 8.6], [4, -1.1, 8.6]], hit: [1.65] },
      { n: "pickle", at: [[0, 6.3, 9.3], [4, 6.3, 9.1]], hit: [] },
    ],
  },
  {
    id: "fake", sun: null, lamps: [[330, 330], [1670, 330], [330, 2180], [1670, 2180]], ball: "#ffffff", end: 4.2,
    shots: [
      s(0.2, 1.55, [6.7, 21.2, 2.5], [3.3, -4.3, 0], 8.6, 3, [-2.9, 1.4]), s(1.55, 1.95, [3.3, -4.3, 0], [3.2, -6.6, 1.9], 1.3),
      s(1.95, 2.8, [3.2, -6.6, 1.9], [-5, 7.9, 3], 2.3, 4, [5, -0.6]), s(2.8, 3.3, [-5, 7.9, 3], [0.3, -15.4, 0], 1.7, 5, [1.7, -2.3]),
      s(3.3, 3.8, [0.3, -15.4, 0], [1.6, -23.6, 3], 1.2),
    ],
    who: [
      { n: "chicken", at: [[0, 4.9, -7.9], [4.2, 4.9, -7.9]], hit: [1.95] },
      { n: "owl", at: [[0, -5.1, -8], [4.2, -4.9, -8.2]], hit: [] },
      { n: "fox", hero: 1, at: [[0, -6.7, 8.7], [1.05, -6.7, 8.7], [1.6, -1.1, 8.5], [1.8, -1.1, 8.5], [2.5, -6.9, 8.8], [4.2, -6.9, 8.8]], hit: [2.8], ghosts: [1.7, 1.32] },
      { n: "pickle", at: [[0, 5.2, 21.8], [0.5, 5.2, 21.8], [2.9, 5.7, 10.2], [4.2, 5.7, 10]], hit: [0.2] },
    ],
  },
];

const X = (x) => CX + x * S, Y = (y) => NY + y * S;
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
export function ballAt(sc, t) {
  for (const q of sc.shots) if (t >= q.t0 && t <= q.t1) { const u = (t - q.t0) / (q.t1 - q.t0); return [q.a[0] + (q.b[0] - q.a[0]) * u, q.a[1] + (q.b[1] - q.a[1]) * u, q.a[2] + (q.b[2] - q.a[2]) * u + 4 * q.arc * u * (1 - u)]; }
  return null;
}
export function manAt(p, t) {
  const k = p.at; if (t <= k[0][0]) return [k[0][1], k[0][2]];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const u = ease((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return [k[i - 1][1] + (k[i][1] - k[i - 1][1]) * u, k[i - 1][2] + (k[i][2] - k[i - 1][2]) * u]; }
  const e = k[k.length - 1]; return [e[1], e[2]];
}
/* how high the ball is as it crosses the net. a real one is 34 inches in the middle */
export const overNet = (sc) => sc.shots.filter((q) => q.a[1] * q.b[1] < 0).map((q) => { const u = q.a[1] / (q.a[1] - q.b[1]); return q.a[2] + (q.b[2] - q.a[2]) * u + 4 * q.arc * u * (1 - u); });

const PADDLES = { pickle: ["#1a1a1a", "#4ec5b6"], baseball: ["#1a1a1a", "#f3322c"], sandwich: ["#2b1a10", "#ffc110"], volleyball: ["#14213d", "#ffffff"], couch: ["#3a1f10", "#ff7fb0"], fox: ["#000000", "#b9f227"] };
function paddle(g, name) { /* the same pixels the Nouns are made of */
  const [edge, face] = PADDLES[name] ?? ["#222222", "#e9e2d0"], r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * PX, y * PX, w * PX, h * PX); };
  r(-2, -13, 5, 1, edge); r(-3, -12, 7, 7, edge); r(-2, -5, 5, 1, edge); r(-2, -12, 5, 7, face); r(-1, -13 + 1, 1, 7, "rgba(255,255,255,.22)"); r(0, -4, 1, 4, edge);
}
export function kit(img) { /* each Noun, its outline in paper, and its shadow */
  const out = {};
  ORDER.forEach((n, i) => {
    const c = document.createElement("canvas"); c.width = c.height = 34; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(img, i * 32, 0, 32, 32, 1, 1, 32, 32);
    const tint = (col) => { const k = document.createElement("canvas"); k.width = k.height = 34; const h = k.getContext("2d"); h.drawImage(c, 0, 0); h.globalCompositeOperation = "source-in"; h.fillStyle = col; h.fillRect(0, 0, 34, 34); return k; };
    const paper = tint("#f8f3e6"), rim = document.createElement("canvas"); rim.width = rim.height = 34; const h = rim.getContext("2d"); for (const [x, y] of [[-1, 0], [1, 0], [0, -1]]) h.drawImage(paper, x, y); h.drawImage(c, 0, 0);
    out[n] = { body: c, rim, dark: tint("#05070c") };
  });
  return out;
}
function standing(g, k, x, y, a = 1, img) { g.globalAlpha = a; g.drawImage(img, x - 17 * PX, y - 33 * PX, 34 * PX, 34 * PX); g.globalAlpha = 1; }
function shade(g, k, x, y, v, a) { g.save(); g.globalAlpha = a; g.transform(1, 0, -v[0], -v[1], x - 17 * PX + 33 * PX * v[0], y + 33 * PX * v[1]); g.drawImage(k.dark, 0, 0, 34 * PX, 34 * PX); g.restore(); }
function shades(g, sc, k, x, y, a) {
  if (sc.sun) return shade(g, k, x, y, sc.sun, 0.42 * a);
  for (const [lx, ly] of sc.lamps) { const d = Math.hypot(x - lx, y - ly) || 1, f = Math.min(1.15, 0.28 + d / 1900); shade(g, k, x, y, [((x - lx) / d) * f, ((y - ly) / d) * f * 0.8], 0.27 * a); }
}
const spot = (g, x, y, r, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };
function ball(g, sc, b, r, a) { const x = X(b[0]), y = Y(b[1]) - b[2] * S * UP; spot(g, x, y, r + 3.5, "#0a0f14", 0.55 * a); spot(g, x, y, r, sc.ball, a); if (r > 15) for (const [u, v] of [[-0.35, -0.3], [0.3, -0.38], [0, 0.08], [-0.45, 0.25], [0.42, 0.22], [0.02, 0.56]]) spot(g, x + u * r, y + v * r, r * 0.11, "#0a0f14", 0.5 * a); }
function net(g, sc) {
  const a = X(-11), b = X(11), h = 3 * S * UP;
  if (sc.sun) { g.fillStyle = "rgba(5,7,12,.16)"; g.beginPath(); g.moveTo(a, NY); g.lineTo(b, NY); g.lineTo(b + h * sc.sun[0], NY + h * sc.sun[1]); g.lineTo(a + h * sc.sun[0], NY + h * sc.sun[1]); g.fill(); }
  g.strokeStyle = "rgba(8,10,14,.5)"; g.lineWidth = 2; g.beginPath(); for (let x = a; x <= b + 1; x += 13) { g.moveTo(x, NY); g.lineTo(x, NY - h); } for (let y = NY - 8; y > NY - h; y -= 13) { g.moveTo(a, y); g.lineTo(b, y); } g.stroke();
  g.fillStyle = "rgba(8,10,14,.16)"; g.fillRect(a, NY - h, b - a, h); g.fillStyle = "#f8f5ea"; g.fillRect(a, NY - h - 9, b - a, 15); g.fillRect(CX - 5, NY - h, 10, h); g.fillStyle = "#14171c"; for (const x of [a - 8, b - 4]) g.fillRect(x, NY - h - 16, 12, h + 22);
}
let face = "700 150px 'Barlow Condensed',sans-serif"; export const setFace = (f) => { face = f; };
function number(g, n, x, y, a) { g.globalAlpha = a; g.font = face; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = "rgba(8,12,18,.62)"; g.lineWidth = 15; g.strokeText(n, x, y); g.fillStyle = "#fffaf0"; g.fillText(n, x, y); g.globalAlpha = 1; }

/* the whole picture at time t. it fills up as it goes, and it's finished at sc.end */
export function draw(g, sc, bg, K, t, { scale = 1, still = false } = {}) {
  g.setTransform(scale, 0, 0, scale, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(bg, 0, 0, W, H); g.imageSmoothingEnabled = false;
  const T = Math.min(t, sc.end), step = 0.066, won = sc.shots.filter((q) => q.n).pop(), far = [], near = [], later = [];
  const put = (y, f) => (y < 0 ? far : near).push([y, f]);
  /* on the ground: shadows first, then the ball's own */
  for (const p of sc.who) { const k = K[p.n]; for (const q of p.ghosts ?? []) if (q < T) { const [x, y] = manAt(p, q); shades(g, sc, k, X(x), Y(y), 0.34); } const [x, y] = manAt(p, T); shades(g, sc, k, X(x), Y(y), 1); }
  const trail = []; for (let u = sc.shots[0].t0; u <= T; u += step) { const b = ballAt(sc, u); if (b) { b.won = u >= won.t0 && u <= won.t1; trail.push(b); } }
  const bs = sc.sun ?? [0.25, -0.2];
  for (const b of trail) spot(g, X(b[0]) + b[2] * S * 0.5 * bs[0], Y(b[1]) + b[2] * S * 0.5 * bs[1], 8, "#05070c", 0.3);
  for (const q of sc.shots) if (q.a[2] === 0 && q.t0 <= T) { g.globalAlpha = 0.8; g.strokeStyle = "#fffaf0"; g.lineWidth = 5; g.beginPath(); g.ellipse(X(q.a[0]), Y(q.a[1]), 27, 15, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
  /* everything that stands up, far to near */
  for (const p of sc.who) {
    const k = K[p.n]; (p.ghosts ?? []).forEach((q) => { if (q < T - 0.06) { const [x, y] = manAt(p, q); put(y - 0.01, () => standing(g, k, X(x), Y(y), sc.sun ? 0.46 : 0.5, k.body)); } });
    const [x, y] = manAt(p, T); put(y, () => { standing(g, k, X(x), Y(y), 1, k.rim); let a = -0.32; for (const h of p.hit) { const u = (T - h + 0.16) / 0.34; if (u > 0 && u < 1) a = -1.5 + 2.5 * ease(u); } g.save(); g.translate(X(x) + 12 * PX, Y(y) - 4 * PX); g.rotate(a + 0.5); paddle(g, p.n); g.restore(); });
  }
  trail.forEach((b) => put(b[1] + 0.02, () => ball(g, sc, b, b.won ? 15 : 9, b.won ? 1 : 0.72)));
  const now = ballAt(sc, T) ?? trail[trail.length - 1]; if (now) put(now[1] + 0.03, () => ball(g, sc, now, 23, 1));
  const go = (l) => l.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]()); go(far); net(g, sc); go(near);
  for (const q of sc.shots) if (q.n && q.t0 <= T) number(g, String(q.n), X(q.a[0] + q.at[0]), Y(q.a[1] + q.at[1]) - q.a[2] * S * UP, Math.min(1, (T - q.t0) / 0.15 + 0.2));
}
