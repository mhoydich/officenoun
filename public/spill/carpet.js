/* how it's woven. a carpet's 96 loops by 96, over and over, and a stain's just some of the loops in another color */
export const N = 96;
/* plain blue, then everything that ever landed on it */
export const COLORS = ["#2d5b79", "#34678a", "#b65c2c", "#dc9250", "#27aebf", "#a9e4e4", "#d53a33", "#8b1d2c", "#f3a3b6", "#d79d57", "#f4c12f", "#c98a18", "#ee5b90", "#402449", "#8650a0", "#f5ead3", "#152a47", "#7bbf4a"];
/* what you can drop. each one's drawn round its own middle: d a drop, o a ring, l a line, p a shape, b a blob with a wobble */
export const THINGS = [
  { k: "coffee", say: "some coffee", every: 48, turn: true, art: [["b", 1, 1, 12.5, 2, [.16, 5, .4], [.09, 8, 1.7]], ["o", -1, 0, 8.6, 1.7, 3, .4, 6], ["d", 16, -9, 2.2, 2], ["d", 13, 12.5, 1.5, 2], ["d", -14, 12, 2.7, 2], ["d", -18, 4, 1.2, 3], ["d", 5, -17, 1.6, 3], ["d", 19, 3, 1.1, 2]] },
  { k: "slushie", say: "a slushie", every: 48, half: true, art: [["b", 0, 0, 11.5, 4, [.36, 9, 0], [.1, 4, 1]], ["b", 0, 0, 5.4, 5, [.3, 9, 0]], ["d", 16.5, 5, 2, 4], ["d", -15, -9, 2.4, 4], ["d", -8, 17, 1.7, 5], ["d", 9, -17, 1.6, 5], ["l", 7, 7, 21, 17, 1.7, 15], ["l", 9.5, 6, 23, 16, .9, 6]] },
  { k: "ketchup", say: "ketchup", every: 32, flip: true, art: [["l", -11, 4, -7, -5, 2.3, 6], ["l", -7, -5, -2, 5, 2.3, 6], ["l", -2, 5, 3, -5, 2.3, 6], ["l", 3, -5, 8, 5, 2.3, 6], ["l", 8, 5, 12, -3, 2.3, 6], ["d", -11, 4, 2.4, 7], ["d", 12, -4, 2.1, 7], ["d", 1, 11, 1.2, 6]] },
  { k: "icecream", say: "an ice cream", every: 48, nod: true, art: [["p", 9, [-6.5, 2], [6.5, 2], [0, 21]], ["l", -4, 6, 2, 14, .7, 11], ["l", 4, 6, -2, 14, .7, 11], ["b", 0, -4, 8.8, 8, [.08, 5, .5]], ["d", -5, 4.5, 2.6, 8], ["d", 1.5, 5.8, 2.4, 8], ["d", 6.2, 3.6, 2.2, 8], ["d", -3, -7.5, 2.2, 15], ["d", 0, -13.5, 2.1, 6]] },
  { k: "fries", say: "somebody’s fries", every: 32, turn: true, art: [["l", -12, -2, -3, -11, 1.5, 11], ["l", -9, 1, 7, -5, 1.5, 10], ["l", 1, -10, 11, -7, 1.4, 10], ["l", -5, 4, 1, 12, 1.4, 11], ["l", 2, 3, 12, 6, 1.5, 10], ["l", 6, 10, 10, 12, 1.3, 10], ["d", 11.4, 6, 1.5, 6]] },
  { k: "gum", say: "some gum", every: 24, half: true, art: [["b", 0, 0, 3.7, 12, [.22, 5, 1]], ["l", 1, 1, 7, 6, .7, 12], ["d", 7.4, 6.4, 1.1, 12], ["d", -1, -1.2, 1.1, 8]] },
  { k: "wheels", say: "a suitcase", every: 48, wave: true, art: [["w", -5, 2.1, 13], ["w", 5, 2.1, 13], ["w", -5, .6, 14], ["w", 5, .6, 14]] },
  { k: "pass", say: "a boarding pass", every: 48, nod: true, lean: .5, art: [["p", 15, [-13, -7], [13, -7], [13, 7], [-13, 7]], ["p", 16, [-13, -7], [13, -7], [13, -4], [-13, -4]], ["l", 6.5, -3, 6.5, 6, .5, 16], ["l", -10, 0, 1, 0, .8, 16], ["l", -10, 3.4, -3, 3.4, .8, 16], ["l", 9.2, -1, 9.2, 5, .7, 16], ["l", 11, -1, 11, 5, .5, 16]] },
];
const md = (a, n) => ((a % n) + n) % n;
/* where a stain turns up again, once somebody's decided it's a pattern */
export const how = (thing, i, j) => { const t = THINGS[thing], n = N / t.every; i = md(i, n); j = md(j, n); return { dy: t.half && i % 2 ? t.every / 2 : 0, r: t.turn ? (i + 2 * j) % 4 : t.nod ? 2 * ((i + j) % 2) : 0, f: !!t.flip && (i + j) % 2 === 1 }; };
export function copies(thing, x, y) { const e = THINGS[thing].every, n = N / e, out = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const { dy, r, f } = how(thing, i, j); out.push({ x: md(x + i * e, N), y: md(y + j * e + dy, N), r, f }); } return out; }
/* is this loop in it? (u, v) is how far the loop is from the middle, in loops */
export function inside(a, u, v) { const [k] = a;
  if (k === "d") return (u - a[1]) ** 2 + (v - a[2]) ** 2 <= a[3] ** 2;
  if (k === "b") { const [, x, y, r, , ...w] = a, d = Math.hypot(u - x, v - y), t = Math.atan2(v - y, u - x); return d <= r * w.reduce((s, [h, n, p]) => s + h * Math.sin(n * t + p), 1); }
  if (k === "o") { const [, x, y, r, w, , from, to] = a, d = Math.hypot(u - x, v - y), t = md(Math.atan2(v - y, u - x), Math.PI * 2); return Math.abs(d - r) <= w / 2 && t >= from && t <= to; }
  if (k === "l") { const [, x, y, p, q, w] = a, dx = p - x, dy = q - y, s = Math.max(0, Math.min(1, ((u - x) * dx + (v - y) * dy) / (dx * dx + dy * dy))); return Math.hypot(u - x - s * dx, v - y - s * dy) <= w; }
  if (k === "w") return Math.abs(u - a[1] - 7 * Math.sin(v / 24 * Math.PI)) <= a[2];
  const p = a.slice(2); let s = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > v) !== (yj > v) && u < (xj - xi) * (v - yi) / (yj - yi) + xi) s = !s; } return s; }
export const dye = (a) => a[0] === "d" ? a[4] : a[0] === "b" ? a[4] : a[0] === "o" ? a[5] : a[0] === "l" ? a[6] : a[0] === "w" ? a[3] : a[1];
const turn = (u, v, r, f) => { for (let i = 0; i < r; i++) [u, v] = [v, -u]; return f ? [-u, v] : [u, v]; };
/* a new one, before anything happens to it. there's a paler loop here and there */
export function fresh() { const g = new Uint8Array(N * N); let s = 77; for (let i = 0; i < g.length; i++) { s = (s * 16807) % 2147483647; g[i] = s % 11 === 0 ? 1 : 0; } return g; }
export function put(g, thing, c) { const t = THINGS[thing], R = t.wave ? N / 2 : 25, H = t.wave ? N / 2 : 25; for (let v = -H; v < H; v++) for (let u = -R; u < R; u++) { let [a, b] = turn(u, v, c.r, c.f); if (t.lean) { const q = t.lean; [a, b] = [a * Math.cos(q) + b * Math.sin(q), b * Math.cos(q) - a * Math.sin(q)]; } let k = -1; for (const s of t.art) if (inside(s, a, b)) k = dye(s); if (k >= 0) g[md(c.y + v, N) * N + md(c.x + u, N)] = k; } }
export function weave(spills) { const g = fresh(); for (const s of spills) { const L = copies(s.t, s.x, s.y); for (const c of THINGS[s.t].wave ? L.filter((_, i) => i % (N / THINGS[s.t].every) === 0) : L) put(g, s.t, c); } return g; }
/* for the link: which thing, and where, to the nearest loop */
export const MOST = 9, write = (S) => S.map((s) => `${s.t}${(s.x * N + s.y).toString(36).padStart(3, "0")}`).join("");
export function read(q) { if (!/^(?:[0-7][0-9a-z]{3}){1,9}$/.test(q)) return null; const S = q.match(/.{4}/g).map((c) => { const v = parseInt(c.slice(1), 36); return { t: +c[0], x: Math.floor(v / N), y: v % N }; }); return S.every((s) => s.x < N) ? S : null; }
/* what's on it, if anybody asks */
export function list(S) { const n = {}; for (const s of S) n[s.t] = (n[s.t] || 0) + 1; const L = Object.entries(n).map(([t, c]) => { const w = THINGS[t]; return c === 1 ? w.say : { coffee: c === 2 ? "two coffees" : "a lot of coffee", slushie: c === 2 ? "two slushies" : "a lot of slushies", icecream: c === 2 ? "two ice creams" : "a lot of ice cream", wheels: c === 2 ? "two suitcases" : "a lot of suitcases", pass: c === 2 ? "two boarding passes" : "a lot of boarding passes", ketchup: "a lot of ketchup", fries: "a lot of fries", gum: "a lot of gum" }[w.k]; }); return L.length < 2 ? L.join("") : `${L.slice(0, -1).join(", ")} and ${L.at(-1)}`; }
/* just the one, on nothing: 64 loops square, 255 where there's no stain */
export const ONE = 64;
export function one(thing, r = 0, f = false) { const g = new Uint8Array(N * N).fill(255), t = THINGS[thing]; put(g, thing, { x: N / 2, y: N / 2, r, f }); if (t.wave) return g; const o = new Uint8Array(ONE * ONE), p = (N - ONE) / 2; for (let v = 0; v < ONE; v++) o.set(g.subarray((v + p) * N + p, (v + p) * N + p + ONE), v * ONE); return o; }
/* and the pile, so you can see every loop. k is how many dots across one is */
export function pile(g, k, n = N) { const W = n * k, out = new Uint8ClampedArray(W * W * 4), C = COLORS.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))), L = new Float32Array(k * k); for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const x = (i + .5) / k * 2 - 1, y = (j + .5) / k * 2 - 1, h = Math.max(0, 1 - (x * x * .95 + y * y * 1.05) * .92); L[j * k + i] = .64 + .42 * h - (x * .10 + y * .17) * h; } let s = 4242;
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { s = (s * 16807) % 2147483647; if (g[v * n + u] === 255) continue; const m = .93 + (s % 1000) / 1000 * .15, [r, a, b] = C[g[v * n + u]]; for (let j = 0; j < k; j++) { let o = ((v * k + j) * W + u * k) * 4; for (let i = 0; i < k; i++) { const l = L[j * k + i] * m * 1.04; out[o++] = r * l; out[o++] = a * l; out[o++] = b * l; out[o++] = 255; } } } return { data: out, size: W }; }
