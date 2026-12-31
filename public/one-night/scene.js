/* one street, all night. the same bench, the same clock and the same man with the same broom. T is seconds, and each one comes round again */
import { grid } from "/returns/art.js";
const GW = 180, GH = 225, S = 6, P = ["#ffb81f", "#ff5f3f", "#79d3bd", "#ff9fb0", "#8fb4ff", "#ffeecb", "#b79bff"];
const sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, cl = (k) => Math.min(1, Math.max(0, k)), out = (k) => 1 - (1 - cl(k)) ** 3, mix = (a, b, k) => a + (b - a) * cl(k), io = (k) => { k = cl(k); return k * k * (3 - 2 * k); };
const HIM = grid({ body: "blue sky", head: "trashcan", glasses: "square yellow saturated" });
function kit(c) {
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x) * S, Math.round(y) * S, Math.round(w) * S, Math.round(h) * S); };
  const line = (x0, y0, x1, y1, w, a, b) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))); for (let i = 0; i <= n; i++) { const q = i / n; R(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, w, w, i % 2 && b ? b : a); } };
  const disc = (cx, cy, rx, ry, col, rough = 0, seed = 1) => { for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 <= 1 - rough * sd(i * 7.3 + j * 3.1 + seed)) R(cx + i, cy + j, 1, 1, typeof col === "function" ? col(i, j) : col); };
  const noun = (g, x, y, flip) => g.forEach((r, j) => r.forEach((col, i) => { if (col) R(x + (flip ? 31 - i : i), y + j, 1, 1, col); }));
  /* him and his broom. x is his left, y is the floor. swing goes from -1 to 1 */
  const him = (x, y, swing = 0, flip = false, up = false, who = HIM) => { const g = flip ? -1 : 1, hx = flip ? x + 9 : x + 22, ex = up ? hx + g * 2 : (flip ? x + 1 : x + 30) + g * (3 + swing * 2.5), ey = up ? y - 43 : y - 3; if (up) { line(hx, y - 3, ex, ey, 1, "#c98a4a", "#a86d38"); R(ex - 6, ey - 2, 13, 2, "#c92c12"); for (let a = 0; a < 13; a++) for (let b = 0; b < 4; b++) R(ex - 6 + a, ey - 6 + b, 1, 1, (a + b) % 3 ? "#ffeecb" : "#d6aa60"); } noun(who, x + (up ? 0 : Math.round(swing * .5)), y - 31, flip); if (!up) { line(hx, y - 15, ex, ey, 1, "#c98a4a", "#a86d38"); R(ex - 6, y - 5, 13, 2, "#c92c12"); for (let a = 0; a < 13; a++) for (let b = 0; b < 4; b++) R(ex - 6 + a, y - 3 + b, 1, 1, (a + b) % 3 ? "#ffeecb" : "#d6aa60"); } };
  const burst = (cx, cy, r, col, k = 1, seed = 0) => { for (let a = 0; a < 18; a++) { const t = a / 18 * 6.283 + seed; for (let q = .3; q <= 1; q += .18) { if (q > k) continue; R(cx + Math.cos(t) * r * q, cy + Math.sin(t) * r * q + q * q * 2, 1, 1, q > .8 ? "#fffaf0" : col); } } };
  const text = (s, x, y, z, col, al = "left", w = 700) => { c.font = `${w} ${z}px Jost`; c.textAlign = al; c.textBaseline = "alphabetic"; c.fillStyle = col; c.fillText(s, x, y); return c.measureText(s).width; };
  /* a square speech bubble. tail: "l" or "r", which side he's on. x,y is the corner nearest him, in real pixels */
  const say = (s, x, y, side = "l", k = 1, z = 52) => { if (k <= 0) return; c.font = `700 ${z}px Jost`; const w = Math.ceil(c.measureText(s).width) + 48, h = Math.round(z * 1.9), a = side === "l" ? x : x - w, b = y - h + (1 - out(k)) * 16; c.fillStyle = "#fffaf0"; c.fillRect(a, b, w, h); c.fillRect(a - 12, b + 12, w + 24, h - 24); if (side === "l") { c.fillRect(a - 12, b + h - 24, 12, 24); c.fillRect(a - 24, b + h - 6, 24, 12); } else { c.fillRect(a + w, b + h - 24, 12, 24); c.fillRect(a + w, b + h - 6, 24, 12); } text(s, a + w / 2, b + h / 2 + z * .34, z, "#13204d", "center"); };
  const tag = (y, col = "#8fb4ff") => text("@officenoun", 1026, y, 30, col, "right");
  /* bands of sky, with their edges mixed up a bit */
  const sky = (cols, at, h = GH) => { for (let j = 0; j < h; j++) { let n = 0; while (n < at.length && j >= at[n]) n++; R(0, j, GW, 1, cols[n]); if (n < at.length) { const d = at[n] - j; if (d <= 7) for (let i = 0; i < GW; i++) if (sd(i * 3.7 + j * 11.3) < (8 - d) / 11) R(i, j, 1, 1, cols[n + 1]); } } };
  return { R, sky, line, disc, noun, him, burst, text, say, tag };
}
const COL = ["#ff5f3f", "#ffb81f", "#79d3bd", "#ff9fb0", "#8fb4ff", "#ffeecb", "#b79bff"], TAU = 6.283185;
const L = [
  { sky: ["#090f26", "#0b1533", "#101c42", "#17265a"], back: "#1b2a63", back2: "#16234f", lit: .62, brick: "#4a2f4a", brick2: "#3f2842", mortar: "#33203a", walk: "#4c578a", walk2: "#434d7c", edge: "#7180bd", crack: "#3a4470", glow: 1, sh: "#363f6b" },
  { sky: ["#120d33", "#1b1446", "#2a1c5c", "#3d2970"], back: "#33246a", back2: "#2a1d58", lit: .8, brick: "#5b3555", brick2: "#4e2d4b", mortar: "#3c2240", walk: "#54568c", walk2: "#4a4c7e", edge: "#7f84c4", crack: "#3f4272", glow: 1, sh: "#3b3f6e" },
  { sky: ["#8ba3d6", "#b9b4d8", "#f0bfb4", "#ffd2a0"], back: "#c48f9d", back2: "#b37f93", lit: .1, brick: "#b0685a", brick2: "#a25d51", mortar: "#8c4e47", walk: "#c9b7b4", walk2: "#bcaaa9", edge: "#e8dad2", crack: "#a89694", glow: 0, sh: "#a3918f" },
  { sky: ["#6fbdf0", "#8fd0f7", "#b4e1fb", "#dcf2fc"], back: "#9cc7de", back2: "#8bb8d2", lit: 0, brick: "#c9644a", brick2: "#ba5941", mortar: "#a04a36", walk: "#dcd9d0", walk2: "#d0ccc2", edge: "#f7f5ef", crack: "#b9b5aa", glow: 0, sh: "#b8b4a8" },
];
/* the hands. h and m the usual way, s is optional */
function clock(k, x, y, r, h, m, s, night) {
  const { disc, line, R } = k; R(x - 2, y + r, 5, 186 - y - r, "#1d2b2a"); R(x - 1, y + r, 1, 186 - y - r, "#3d5451"); R(x - 7, 180, 15, 6, "#1d2b2a"); R(x - 6, 180, 13, 1, "#3d5451"); disc(x, y, r + 3, r + 3, "#1d2b2a"); disc(x, y, r + 2, r + 2, "#2f4441"); disc(x, y, r, r, night ? "#ffeec2" : "#fbf8f0"); if (night) disc(x, y, r - 2, r - 2, "#fff6dc");
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, q = i % 3 ? 1 : 2; R(x + Math.sin(a) * (r - 2.4) - (q > 1 ? .5 : 0), y - Math.cos(a) * (r - 2.4) - (q > 1 ? .5 : 0), q, q, "#13204d"); }
  const hand = (t, len, w, col) => line(x, y, x + Math.sin(t) * len, y - Math.cos(t) * len, w, col); hand(((h % 12) + m / 60) / 12 * TAU, r * .5, 2, "#13204d"); hand(m / 60 * TAU, r * .78, 2, "#13204d"); if (s != null) hand(s / 60 * TAU, r * .84, 1, "#ff5f3f"); R(x - 1, y - 1, 3, 3, "#13204d"); R(x - 5, y - r - 7, 11, 5, "#1d2b2a"); R(x - 1, y - r - 11, 3, 5, "#1d2b2a");
}
/* him, twice the size. lean moves the broom, up puts it over his head */
function him(k, x, y, { swing = 0, flip = false, up = false, broom = true, hop = 0 } = {}) {
  const { R, line } = k, g = flip ? -1 : 1, Y = y - hop, hx = flip ? x + 18 : x + 44; HIM.forEach((r, j) => r.forEach((q, i) => { if (q) R(x + (flip ? 31 - i : i) * 2, Y - 64 + j * 2, 2, 2, q); })); if (!broom) return;
  const ex = up ? hx + g * 6 : hx + g * (22 + swing * 7), ey = up ? Y - 92 : Y - 8; line(hx, Y - 27, ex, ey, 2, "#c98a4a", "#a86d38"); head(k, ex - 12, up ? ey - 10 : Y - 9, up);
}
function head(k, x, y, up) { const { R } = k; if (up) { R(x, y + 8, 26, 3, "#c92c12"); for (let a = 0; a < 26; a++) for (let b = 0; b < 8; b++) R(x + a, y + b, 1, 1, (a + b) % 3 ? "#ffeecb" : "#d6aa60"); return; } R(x, y, 26, 3, "#c92c12"); for (let a = 0; a < 26; a++) for (let b = 0; b < 7; b++) R(x + a, y + 3 + b, 1, 1, (a + b) % 3 ? "#ffeecb" : "#d6aa60"); }
function street(k, n, T, LAST) {
  const { R, disc, line } = k, q = L[n]; k.sky(q.sky, [26, 58, 96], 186);
  if (n < 2) for (let i = 0; i < 60; i++) R(sd(i * 3.3) * GW, sd(i * 8.1) * 88, 1, 1, sd(i * 5 + Math.floor(T * 2) % (LAST * 2) + i) > .86 ? "#ffeecb" : "#4d5b9c");
  if (n === 2) { disc(158, 118, 13, 13, "#ffe9b0"); disc(158, 118, 11, 11, "#fff6d8"); } if (n === 3) { disc(24, 26, 12, 12, "#ffe27a"); disc(24, 26, 10, 10, "#fff0a8"); for (const [a, b, w] of [[60, 22, 34], [118, 38, 42]]) { const o = Math.sin(T / LAST * TAU) * 3; disc(a + o, b, w / 2, 4, "#ffffff"); disc(a + o - 5, b - 4, w / 4, 4, "#ffffff"); disc(a + o + 7, b - 3, w / 5, 3, "#ffffff"); } }
  for (let i = 0; i < 12; i++) { const h = 34 + Math.round(sd(i * 6.1) * 42), x = 96 + i * 9 - (i % 2) * 2; R(x, 186 - h, 11, h, i % 2 ? q.back : q.back2); for (let a = 0; a < 3; a++) for (let b = 0; b < h / 8 - 1; b++) if (sd(i * 9 + a * 3 + b * 5) < q.lit * .55) R(x + 2 + a * 3, 189 - h + b * 8, 1, 3, "#ffcf6a"); }
  /* the corner bar */ for (let y = 74; y < 186; y += 5) for (let x = -(((y - 74) / 5) % 2) * 5; x < 104; x += 10) { R(x, y, 10, 5, q.mortar); R(x, y, 9, 4, sd(x * 3 + y) > .6 ? q.brick2 : q.brick); } R(104, 74, 200, 0, "#000"); R(0, 70, 108, 5, q.edge); R(0, 75, 107, 1, q.mortar); R(104, 76, 2, 110, q.mortar);
  /* its window, and whoever's in it */ R(9, 104, 62, 50, "#2a1a22"); R(11, 106, 58, 46, n < 2 ? "#ffcf7a" : n === 2 ? "#5d4a5c" : "#7fb3cf"); if (n < 2) { for (let i = 0; i < 6; i++) { const x = 16 + i * 9, b = Math.round(Math.abs(Math.sin((T / LAST * 10 + i * .4) * Math.PI)) * (n ? 4 : 2)); disc(x, 140 - b - (i % 2) * 3, 4, 5, "#a35a36"); R(x - 4, 145 - b - (i % 2) * 3, 9, 12, "#a35a36"); if (i % 2) R(x - 2, 131 - b - 3, 5, 3, COL[i]); } for (let i = 0; i < 7; i++) R(12 + i * 8, 107 + (i % 2), 6, 3, COL[i]); } else { for (let i = 0; i < 9; i++) R(16 + i, 110 + i * 4, 4, 4, n === 2 ? "#7a6377" : "#b7dcee"); if (n === 2) for (let i = 0; i < 5; i++) R(12 + i * 11, 107 + i * 2, 7, 3, COL[i]); }
  R(39, 106, 2, 46, "#2a1a22"); R(7, 152, 66, 4, q.edge); R(80, 110, 20, 76, "#2a1a22"); R(82, 112, 16, 74, n === 3 ? "#2f8f7d" : "#1f5f55"); R(84, 115, 12, 22, n < 2 ? "#ffcf7a" : "#9fc4c4"); R(94, 150, 2, 4, "#ffb81f");
  /* the sidewalk */ R(0, 186, GW, 39, q.walk); R(0, 186, GW, 1, q.edge); for (let i = 0; i < 90; i++) R(sd(i * 2.7) * GW, 189 + sd(i * 9.1) * 35, 3, 1, q.walk2); for (let x = 22; x < GW; x += 46) R(x, 187, 1, 38, q.crack); R(0, 206, GW, 1, q.crack);
}
/* the bench */
function bench(k, n) { const { R } = k, c = ["#2f5f4a", "#3a735a"]; R(124, 199, 3, 17, "#17141d"); R(170, 199, 3, 17, "#17141d"); R(118, 197, 60, 4, c[0]); R(118, 197, 60, 1, c[1]); for (let i = 0; i < 3; i++) { R(119, 180 + i * 6, 58, 4, c[0]); R(119, 180 + i * 6, 58, 1, c[1]); } R(122, 178, 2, 21, "#17141d"); R(172, 178, 2, 21, "#17141d"); }
/* the sign over the bar. it's him, in glass */
function neon(k, n, T, LAST) {
  const { R, disc, line, text } = k, on = n === 1, f = Math.floor(T * 2.5) % 2; R(4, 22, 98, 46, "#0f0c16"); R(5, 23, 96, 44, "#1a1524"); R(20, 68, 3, 4, "#0f0c16"); R(82, 68, 3, 4, "#0f0c16");
  const dim = (h) => { const v = parseInt(h.slice(1), 16), a = [v >> 16, (v >> 8) & 255, v & 255].map((q) => Math.round(q * .24 + 24)); return `rgb(${a})`; }, C = (h) => (on ? h : dim(h));
  if (on) { for (let r = 26; r > 0; r -= 2) disc(26, 45, r, r * .8, `rgba(143,180,255,${.022})`); for (let r = 26; r > 0; r -= 2) disc(74, 45, r, r * .7, `rgba(255,95,63,${.026})`); }
  HIM.forEach((r, j) => r.forEach((q, i) => { if (q) R(8 + i, 31 + j, 1, 1, C(q === "#000000" || q === "#000" ? "#13204d" : q)); })); line(30, 46, f ? 45 : 39, 60, 1, C("#ffb81f")); const x = f ? 39 : 33; R(x, 60, 12, 1, C("#ff5f3f")); for (let i = 0; i < 12; i += 2) R(x + i, 61, 1, 2, C("#ffeecb")); if (on) for (let i = 0; i < 3; i++) R((f ? 53 : 47) + i * 3, 60 - (i % 2) * 2, 1, 1, COL[i]);
  text("2027", 74.5 * 6, 55 * 6, 104, C(on ? (Math.floor(T * 5) % 10 === 7 ? "#ff8f78" : "#ff5f3f") : "#ff5f3f"), "center"); if (on) { R(56, 63, 42, 1, "#79d3bd"); R(56, 26, 42, 1, "#79d3bd"); } else { R(56, 63, 42, 1, dim("#79d3bd")); R(56, 26, 42, 1, dim("#79d3bd")); }
}
const N1 = (() => { const LAST = 10;
function draw(c, T) { const k = kit(c), { R, disc } = k; street(k, 0, T, LAST); neon(k, 0, T, LAST); clock(k, 140, 92, 19, 11, 59, 50 + Math.floor(T), 1); bench(k, 0);
  for (let i = 0; i < 4; i++) { const p = ((T / LAST * 4 + i / 4) % 1), s = Math.sin(p * Math.PI); if (s > .3) { R(20 + i * 42, 212 - (i % 2) * 14, 1, 1 + Math.round(s * 2), "#dfe6ff"); R(19 + i * 42, 213 - (i % 2) * 14, 3, 1, "#dfe6ff"); } }
  R(38, 219, 62, 3, "#363f6b"); him(k, 34, 220, { swing: 0 }); }
function words(c, T) { const { say, tag } = kit(c); if (T > 2.4 && T < 6.6) say("spotless.", 470, 960, "l", Math.min((T - 2.4) / .12, 1) * Math.min(1, (6.6 - T) / .1), 78); tag(1332, "#8fb4ff"); }
return { LAST, draw, words }; })();
const N2 = (() => { const LAST = 10;
function draw(c, T) { const k = kit(c), { R, disc, burst } = k; street(k, 1, T, LAST); for (const [x, y, r, q, at] of [[122, 26, 15, 0, .2], [162, 48, 13, 2, 1.1], [116, 58, 11, 3, 2.0], [166, 20, 14, 1, 2.9], [132, 40, 12, 4, 3.8], [158, 64, 11, 0, 4.7], [120, 18, 13, 6, 5.6], [168, 40, 14, 3, 6.5], [128, 60, 12, 1, 7.4], [150, 24, 15, 2, 8.3]]) { const p = (T - at) / .8; if (p > 0 && p < 1.7) burst(x, y, r, COL[q], Math.min(1, p), at); }
  neon(k, 1, T, LAST); clock(k, 140, 92, 19, 12, 0, Math.floor(T), 1); for (const s of [-1, 1]) if (Math.floor(T * 4) % 2) for (let i = 0; i < 3; i++) R(140 + s * (25 + i * 3), 78 - i * 3, 3, 1, "#ffeecb"); bench(k, 1);
  const pile = (x0, x1, h, seed) => { for (let x = x0; x < x1; x++) { const q = (x - x0) / (x1 - x0), H = Math.round(h * Math.sin(q * Math.PI) + sd(x + seed) * 3); for (let y = 0; y < H; y++) R(x, 222 - y, 1, 1, COL[Math.floor(sd(x * 3.1 + y * 7.7 + seed) * 7)]); } }; pile(100, 186, 19, 3); pile(-14, 60, 26, 9); pile(20, 120, 9, 5); him(k, 34, 221, { swing: Math.sin(T / LAST * 6.283 * 6) }); pile(-14, 190, 3, 7); for (let i = 0; i < 260; i++) R(sd(i * 2.9) * GW, 190 + sd(i * 7.3) * 34, 2, 1, COL[i % 7]);
  for (let i = 0; i < 230; i++) { const n = 1 + (i % 3), y = (sd(i * 5.3) * 235 + n * 235 * T / LAST) % 235 - 8, x = (sd(i * 9.1) * GW + Math.sin(T / LAST * 6.283 * (2 + i % 3) + i) * 6 + GW) % GW; R(x, y, 2, sd(i + Math.floor(T * 8) % 80) > .5 ? 1 : 2, COL[i % 7]); } }
function words(c, T) { const { say, tag } = kit(c); if (T > 3 && T < 7.2) say("every year.", 470, 960, "l", Math.min((T - 3) / .12, 1) * Math.min(1, (7.2 - T) / .1), 78); tag(60, "#d9ccff"); }
return { LAST, draw, words }; })();
const N3 = (() => { const LAST = 10;
/* a pigeon. it's found something it likes */
function bird(k, x, y, peck, f) { const { R } = k, g = f ? -1 : 1, q = (a, b, w, h, c) => R(f ? x - a - w : x + a, y + b, w, h, c); q(0, -7, 9, 5, "#7c86a8"); q(-3, -6, 4, 3, "#66708f"); q(1, -6, 5, 2, "#959fc0"); if (peck) { q(8, -5, 4, 4, "#5b6486"); q(9, -4, 1, 1, "#ff9f3f"); q(11, -2, 2, 1, "#3a3f55"); q(8, -6, 3, 2, "#5fae8c"); } else { q(7, -12, 4, 4, "#5b6486"); q(9, -11, 1, 1, "#ff9f3f"); q(11, -10, 2, 1, "#3a3f55"); q(6, -9, 4, 4, "#5fae8c"); } q(2, -2, 1, 2, "#d5604c"); q(5, -2, 1, 2, "#d5604c"); void g; }
function draw(c, T) { const k = kit(c), { R, disc, line } = k; street(k, 2, T, LAST); neon(k, 2, T, LAST); clock(k, 140, 92, 19, 6, 50, null, 0); for (let i = 0; i < 9; i++) R(137 - i + 3, 56 + i * 1.6, i * 2 + 1, 2, Math.floor(i / 2) % 2 ? "#ff5f3f" : "#ffb81f"); R(138, 53, 4, 4, "#fffaf0"); bench(k, 2);
  /* what's left, and where he's got to */ for (let i = 0; i < 90; i++) R(sd(i * 2.9) * GW, 189 + sd(i * 7.3) * 34, 2, 1, COL[i % 7]); line(48, 150, 52, 190, 2, "#c98a4a", "#a86d38"); head(k, 35, 141, 1);
  for (let x = 4; x < 98; x++) { const q = (x - 4) / 94, H = Math.round(42 * Math.pow(Math.sin(q * Math.PI), .8) + sd(x * 1.7) * 3); R(x, 218, 1, 2, "#a3918f"); for (let y = 0; y < H; y++) R(x, 217 - y, 1, 1, COL[Math.floor(sd(x * 3.1 + y * 7.7) * 7)]); }
  /* somebody's balloon */ const b = Math.sin(T / LAST * TAU * 2) * 2; line(174, 198, 170 + b, 158, 1, "#fffaf0"); disc(170 + b, 150, 7, 8, "#ff5f3f"); disc(168 + b, 147, 2, 2, "#ff9a86"); R(169 + b, 158, 3, 2, "#d5432a");
  him(k, 108, 219, { broom: false }); for (let i = 0; i < 3; i++) { const p = (T / LAST * 3 + i / 3) % 1, x = 154 + p * 14 + Math.sin(p * 9) * 2, y = 150 - p * 26, s = 2 + Math.round(p * 3); if (p < .93) { R(x, y, s + 2, 1, "#13204d"); for (let j = 0; j < s; j++) R(x + s - j, y + 1 + j, 2, 1, "#13204d"); R(x, y + s + 1, s + 2, 1, "#13204d"); } }
  const t = (T / LAST * 8) % 1, u = (T / LAST * 5 + .3) % 1; bird(k, 98, 214, t < .35); bird(k, 24 + 0, 224, u < .4, false); }
function words(c, T) { const { say, tag } = kit(c); if (T > 2.8 && T < 7.4) say("five more minutes.", 640, 838, "r", Math.min((T - 2.8) / .12, 1) * Math.min(1, (7.4 - T) / .1), 66); tag(60, "#ffffff"); }
return { LAST, draw, words }; })();
export const SCENES = [N1, N2, N3];
export { kit, street, neon, clock, him, head, sd, COL, GW };
