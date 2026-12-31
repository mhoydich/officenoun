/* five ways to come round a corner. every one of them ends in two tens */
import { W, H, TAU, NAVY, DEEP, CREAM, SUN, CORAL, MINT, SKY, PINK, VIO, HOT, clamp, smooth, sin, cos, exp, round, floor, PI, abs, min, max, mix, css, make, box, oval, line, dot, Big, turn, street, judge, hop, smoke, sparks, skid, banner, fold, noun, stamp, mask } from "./street.js";
const once = (f) => { let v; return () => (v ??= f()); };

/* ---- one very long car ---- */
const car = once(() => {
  const b = new Big(190, 96, 20, 34), body = "#5a4a3e", hi = "#7d6a59", lo = "#372c25", roof = "#2b221d", chrome = "#d5daea", glass = "#1b2a5e";
  b.P([[8, 30], [144, 30], [140, 36], [12, 36]], "#0b1022").P([[50, 16], [64, 1], [106, 0], [124, 15]], roof).P([[55, 15], [66, 4], [82, 3.5], [82, 15]], glass).P([[85, 15], [85, 3.5], [103, 3], [115, 14.5]], glass).P([[57, 13], [66, 4.6], [70, 4.4], [60, 13.5]], "#5571bd").P([[88, 13], [92, 4], [95, 4], [91, 13]], "#5571bd").P([[64, 1], [106, 0], [107, 1.6], [63, 2.6]], "#4b3d34");
  b.P([[0, 17], [4, 15], [50, 14.5], [124, 14], [147, 15.5], [151, 18], [151, 29], [146, 33], [4, 33], [0, 30]], body).P([[1, 17], [5, 15], [50, 14.5], [124, 14], [147, 15.5], [150, 18], [1, 18.6]], hi).P([[0, 27], [151, 26], [151, 29], [146, 33], [4, 33], [0, 30]], lo);
  b.R(3, 22, 146, 1.6, chrome).R(6, 31, 140, 1.4, chrome).R(83.4, 15, .8, 14, lo).R(52, 15, .8, 14, lo).R(113, 15, .8, 13, lo).R(76, 19, 5, 1, chrome).R(105, 19, 5, 1, chrome).P([[-7, 18], [0, 16.6], [0, 30.6], [-7, 29.5]], "#8b93ad"); for (const y of [20, 22.4, 24.8]) b.R(-7, y, 7, 1, "#0b1022");
  b.E(-4.9, 20.8, 2.3, 2.3, chrome).E(-4.9, 20.8, 1.6, 1.6, "#fff3cf").E(-4.9, 26, 2.3, 2.3, chrome).E(-4.9, 26, 1.6, 1.6, "#fff3cf").P([[-9, 28.5], [4, 29], [4, 32.5], [-9, 31.8]], chrome).P([[-9, 30.6], [4, 31], [4, 32.5], [-9, 31.8]], "#8b93ad").R(149, 19, 3.4, 6, "#c92c12").R(149.6, 20, 1.4, 4, "#ff7a5a").P([[142, 28.5], [156, 28], [156, 31.6], [142, 32.6]], chrome).P([[142, 30.6], [156, 30], [156, 31.6], [142, 32.6]], "#8b93ad");
  for (const [x, s] of [[29, 1], [119, 0]]) { const c = b.c, K = 4, r = 11.4, q = 1 - .45 * s; c.fillStyle = "#0b1022"; c.beginPath(); c.arc((x + 20) * K, 65 * K, 14 * K, PI, TAU); c.fill(); if (s) b.E(x + 4, 32.5, r * q, r, "#05080f"); for (const [k, col] of [[r, "#0b0f1c"], [8.2, "#fbf8f0"], [6.9, "#0b0f1c"], [5.6, chrome], [3.2, "#8b93ad"], [1.4, "#fbf8f0"]]) b.E(x, 32.5, k * q, k, col); }
  return b;
});
const ease3 = (u) => 1 - (1 - clamp(u)) ** 3, slide = (u) => 1 - (1 - clamp(u)) ** 2.2;
function drive(c, s, t, who) {
  const u = (s - 1.3) / 2, x = s > 1.25 ? 250 * (1 - ease3(u)) - max(0, s - 3.3) * 1.6 : 400, puff = clamp((s - 1.7) / 1.1) * (s < 5 ? 1 : clamp(1 - (s - 5) / 2)), deg = 2 + 6.5 * ease3(u) + sin(s * 3.1) * 1.4 * puff, shake = puff > .1 ? round(sin(TAU * t * 6) * .6) : 0; if (x > 260) return;
  skid(c, x + 100, x + 340, [[246, 3], [255, 2]], .6, (q) => min(20, max(0, q - x - 110) * .12));
  c.save(); c.beginPath(); c.rect(0, 194, W, 76); c.clip(); c.fillStyle = "#ffe7ad"; const X = round(x), dx = 91 + X; for (const [a, p] of [[.24, [[31 + X, 231], [-60, max(194, 231 - dx * .27)], [-60, 240 + dx * .3], [31 + X, 240]]], [.10, [[31 + X, 233], [-60, max(196, 233 - dx * .14)], [-60, 238 + dx * .2], [31 + X, 238]]]]) { c.globalAlpha = a; c.beginPath(); p.forEach(([i, j], k) => c[k ? "lineTo" : "moveTo"](i, j)); c.fill(); } c.restore();
  smoke(c, t, 174 + x, 233, puff, false); const px = 17 + x, py = 164 + shake; car().put(c, px, py, deg, [75, 30]); const [rx, ry] = turn(86 - 75, 1 - 30, deg); noun(c, who, px + 95 + rx - 16, py + 64 + ry - 31); smoke(c, t, 174 + x, 233, puff, true); sparks(c, t, 166 + x, 238, puff);
}

/* ---- a knight, which is not how they move ---- */
const HZ = 120, CC = 150, SS = 277, A = .26, X0 = .1606, spot = (X, z) => [108 + SS * X / z, HZ + CC / z], G = ["#6e4708", "#a06a0e", "#d39520", "#ffc44d", "#ffe9a8"];
function boards(c) { const im = c.getImageData(0, 194, W, 76), d = im.data; for (let y = 194; y < H; y++) { const z = CC / (y + .5 - HZ), row = floor((z - 1) / A), f = (y - 194) / 76 * .8, dk = mix("#1b2140", "#0c0f20", f), lt = mix("#4a5583", "#333c66", f); for (let x = 0; x < W; x++) { const col = floor(((x + .5 - 108) * z / SS - X0 + A / 2) / A), p = (row + col) % 2 === 0 ? dk : lt, i = ((y - 194) * W + x) * 4; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255; } } c.putImageData(im, 0, 194); }
const piece = once(() => {
  const b = new Big(120, 130, 62, 112), [g0, g1, g2, g3, g4] = G;
  b.E(1, 3, 33, 8, "#05070f").E(0, -2, 31, 7.6, g0).E(0, -5, 31, 7.4, g1).E(-1.5, -6, 29, 6.4, g2).E(-5, -7, 20, 4, g3).P([[-24, -7], [24, -7], [19, -16], [-19, -16]], g1).P([[-24, -7], [-6, -7], [-8, -16], [-19, -16]], g2).E(0, -16, 20, 4.6, g0).E(0, -17.5, 20, 4.6, g2).E(-4, -18.2, 14, 2.8, g3);
  b.P([[17, -18], [22, -28], [25, -40], [24, -54], [18, -67], [10, -76], [6, -80], [5, -92], [-1, -83], [-7, -80], [-14, -74], [-19, -66], [-27, -57], [-35, -50], [-38, -43], [-35, -37], [-29, -35], [-25, -38], [-21, -34], [-13, -37], [-7, -41], [-3, -42], [-5, -36], [-11, -29], [-15, -23], [-16, -18]], g2);
  b.P([[17, -18], [22, -28], [25, -40], [24, -54], [18, -67], [10, -76], [6, -80], [8, -66], [12, -54], [11, -40], [6, -28], [2, -18]], g1).P([[-7, -80], [-14, -74], [-19, -66], [-27, -57], [-35, -50], [-38, -43], [-33, -46], [-25, -53], [-16, -62], [-9, -72], [-3, -78]], g3).P([[5, -92], [-1, -83], [3, -81]], g4).P([[5, -92], [3, -81], [7, -79]], g1);
  for (const [x, y] of [[13, -73], [19, -64], [23, -54], [24.5, -44], [23.5, -34], [20.5, -25]]) b.P([[x + 1.5, y - 3], [x + 4.5, y + 1], [x - 7, y + 7], [x - 9, y + 3]], g0);
  b.E(-14, -64, 3.2, 2.8, "#2b1b04").E(-15, -65, 1.1, 1, "#fff6d8").L([[-20, -70], [-10, -69]], g0, 1.2).E(-33.5, -44.5, 1.6, 1.3, g0).L([[-34, -39], [-27, -41], [-21, -41]], g0, 1.1).L([[-13, -38], [-8, -46], [-8, -54]], g1, 1.4).P([[-11, -29], [-15, -23], [-16, -18], [-9, -18], [-7, -25], [-3, -33]], g3).L([[-7, -81], [-14, -75], [-19, -67], [-27, -58], [-35, -51]], g4, 1.1); return b;
});
function gallop(c, s, t, who) {
  const STOP = 3.45, TOK = 4.95; if (s < 1.25) return; const u = (s - 1.3) / (STOP - 1.3), X = X0 + .86 * (1 - slide(u)), z0 = 1 + A * 2.5, h = clamp((s - (TOK - .42)) / .42), z = z0 - A * smooth(h), lift = h < 1 ? sin(PI * h) * 20 : 0, [x, y] = spot(X, z), sc = 1.65 / z * .86, w = s - STOP;
  let lean = u > 0 && u < 1 ? -15 * min(1, u * 4) * clamp((1 - u) * 2.4) : 0; if (w > 0) lean += 13 * exp(-w * 2.6) * sin(w * 8.5); if (s > TOK) lean += 5 * exp(-(s - TOK) * 5) * sin((s - TOK) * 20); const puff = clamp((s - 1.6) / .5) * (s < STOP - .3 ? 1 : clamp(1 - (s - STOP + .3) / 1.5)), y1 = spot(X0, z0)[1];
  skid(c, x, spot(X0 + .9, z0)[0], [[y1 - 5, 2], [y1 + 4, 3]], .55); oval(c, x - 26 * sc, y - 5 * sc, x + 28 * sc, y + 7 * sc, "#080a16"); smoke(c, t, x + 22 * sc, y - 1, puff, false, 60, 40); piece().put(c, x - 62 * sc, y - 112 * sc - lift, lean, [0, -4], sc);
  const [rx, ry] = turn(17, -70, lean); noun(c, who, x + rx * sc - 16 - (w > 0 ? round(4 * exp(-w * 4)) : 0), y + ry * sc - lift - 25 - 4 * exp(-(((s - TOK - .06) / .08) ** 2))); smoke(c, t, x + 20 * sc, y, puff, true, 56, 30); sparks(c, t, x + 20 * sc, y + 4, puff);
  if (s > TOK && s < TOK + .35) { const r = (s - TOK) / .35, q = 30 * sc + r * 16; for (let a = 0; a < 360; a += 24) { const m = a * PI / 180; box(c, x + cos(m) * q, y + sin(m) * q * .3, x + cos(m) * q + 1, y + sin(m) * q * .3, CREAM); } }
}

/* ---- forty miles an hour, and then a dink ---- */
function court(c) { for (let y = 194; y < H; y++) { const f = (y - 194) / 76, z = 160 / (y + .5 - 110); box(c, 0, y, W, y, mix("#1f4a78", "#0f2747", f * .85)); const a = round(49 + 66 / z); box(c, a, y, max(a, round(49 + 70.2 / z) - 1), y, mix("#f3f0e2", "#8fa0bd", .25)); if (y === 197 || y === 198) box(c, 0, y, W, y, mix("#f3f0e2", "#8fa0bd", .35)); } }
const tape = (u) => [54 - 38 * u, 175 + 59 * u];
function net(c) { const P = (u) => [round(54 - 38 * u), round(196 + 72 * u), round(20 + 13 * u)], a = P(0), b = P(1); for (let i = 0; i < 41; i += 2) { const [x, y, h] = P(i / 40); line(c, x, y - h, x, y - 3, SKYNET); } for (let k = 1; k < 6; k++) line(c, a[0], a[1] - 3 - (a[2] - 3) * k / 6, b[0], b[1] - 3 - (b[2] - 3) * k / 6, SKYNET); for (let e = 0; e < 3; e++) line(c, a[0], a[1] - a[2] - 1 + e, b[0], b[1] - b[2] - 1 + e, e < 2 ? "#fbf8f0" : "#c9cfe0"); for (const [x, y, h] of [a, b]) { box(c, x - 1, y - h - 3, x + 1, y, "#2b3048"); box(c, x - 1, y - h - 3, x - 1, y, "#6b7390"); } }
const SKYNET = "#8fa0bd", flat = once(() => new Big(W, H, 0, 0));
function paddle(c, cx, cy, th, nose) {
  const b = flat().wipe(), ca = cos(th), sa = sin(th), col = "#2fa866", pr = (l, w, z = 0) => [cx + l * ca - w * sa, cy + (l * sa + w * ca) * .4 - z - max(0, (34 - l) / 70) * nose];
  const rr = (a, q, m, e, r) => { const o = []; for (const [x, y, s] of [[q - r, e - r, 0], [a + r, e - r, 90], [a + r, m + r, 180], [q - r, m + r, 270]]) for (let i = 0; i < 8; i++) { const k = (s + 90 * i / 7) * PI / 180; o.push([x + r * cos(k), y + r * sin(k)]); } return o; }, face = rr(-44, 30, -29, 29, 13), hand = [[24, -6], [72, -5.5], [72, 5.5], [24, 6]], thr = [[22, -17], [36, -6], [36, 6], [22, 17]], at = (p, z) => p.map(([l, w]) => pr(l, w, z));
  for (let z = 0; z < 5; z++) b.P(at(hand, z), z < 4 ? "#0b0f1c" : "#20263a"); for (let z = 0; z < 5; z++) b.P(at(thr, z), z < 4 ? "#0c2b1b" : "#1f7a49").P(at(face, z), z < 4 ? "#0c2b1b" : "#e9e4d2");
  b.P(at(rr(-41, 27.5, -26, 26, 11), 4), col).P(at([[-41, -14], [-28, -26], [2, -26], [-41, 10]], 4), mix(col, "#ffffff", .28)).P(at([[-41, 15], [-41, 19], [13, -26], [8, -26]], 4), mix(col, "#ffffff", .28)); for (let k = 0; k < 5; k++) b.L([pr(40 + k * 7, -5.5, 4.4), pr(44 + k * 7, 5.5, 4.4)], "#59617c", 1.2); b.P(at([[68, -6], [73, -5.5], [73, 5.5], [68, 6]], 4.4), CORAL); b.put(c, 0, 0); return pr(-8, 0, 4);
}
function ball(c, x, y, sp) { x = round(x); y = round(y); oval(c, x - 5, y - 5, x + 5, y + 5, "#c5cf2a"); oval(c, x - 5, y - 5, x + 4, y + 4, "#eef25a"); for (let a = 0; a < 3; a++) dot(c, x - .5 + cos(sp + a * 2.1) * 2, y - .5 + sin(sp + a * 2.1) * 2, "#8d9418"); }
function dink(c, s, t, who) {
  const STOP = 3.5, HIT = 4.15, TIP = 4.95, OVER = 6.05, u = (s - 1.3) / (STOP - 1.3), cx = 128 + 250 * (1 - slide(u)) - max(0, min(s, HIT) - STOP) * 3, cy = 236, v = u < 1 ? clamp(1 - u) : 0, w = s - STOP, th = .12 + .55 * v + (w > 0 ? .1 * exp(-w * 3) * sin(w * 9) : 0), nose = s > STOP ? 16 * exp(-(((s - HIT) / .16) ** 2)) : 3 * v, puff = clamp((s - 1.6) / .5) * (s < STOP - .3 ? 1 : clamp(1 - (s - STOP + .3) / 1.4)), [tx, ty] = tape(.48); let B = null, gone = false;
  if (s > 3.55 && s < HIT) { const k = (s - 3.55) / (HIT - 3.55); B = [-8 + 96 * k, 70 + 152 * k ** 1.15, s * 30]; } else if (s >= HIT && s < TIP) { const k = (s - HIT) / (TIP - HIT); B = [88 + (tx + 1 - 88) * k, 222 + (ty - 226) * k - sin(PI * k) * 46, s * 4]; }
  else if (s >= TIP && s < OVER) { const k = (s - TIP) / (OVER - TIP), j = k < .25 ? abs(sin(PI * min(1, k * 4))) * 6 : k < .42 ? abs(sin(PI * min(1, (k - .25) * 6))) * 2 : 0; B = [tx + sin(k * 17) * 1.6 * (1 - k * .4) - max(0, k - .82) * 12, ty - 4 - j, sin(k * 17) * 1.2]; }
  else if (s >= OVER) { const k = s - OVER, x = k < 1.3 ? tx - 2 - k * 17 : tx - 24.1, gy = ty + 37; B = [x, k < .34 ? ty - 4 + 41 * (k / .34) ** 2 : k < .62 ? gy - sin(PI * (k - .34) / .28) * 8 : k < .8 ? gy - sin(PI * (k - .62) / .18) * 3 : gy, min(k, 1.3) * 6]; gone = true; }
  if (gone) { oval(c, B[0] - 4, ty + 40, B[0] + 4, ty + 42, "#091729"); ball(c, ...B); } net(c); if (s > 1.25) { skid(c, cx + 20, cx + 260, [[cy - 6, 2], [cy + 9, 2]], .45); smoke(c, t, cx + 58, cy + 2, puff, false, 60, 36); const [a, b] = paddle(c, cx, cy, th, nose); noun(c, who, a - 16 + round(3 * v), b - 31); smoke(c, t, cx + 62, cy + 6, puff, true, 56, 26); sparks(c, t, cx + 60, cy + 8, puff); }
  if (B && !gone) { if (s < HIT) for (let e = 6; e > 0; e--) { const k = max(0, (s - 3.55 - e * .02) / (HIT - 3.55)), x = -8 + 96 * k, y = 70 + 152 * k ** 1.15, r = 3.4 - e * .35; oval(c, x - r, y - r, x + r, y + r, mix("#eef25a", "#241d2b", .25 + e * .11)); } ball(c, ...B); }
}

/* ---- dinner ---- */
const BUN = "#d98a35", BH = "#f2b65f", BS = "#a55f1e";
const truck = once(() => {
  const b = new Big(200, 136, 32, 74), body = "#79d3bd", lo = "#4b9c8a", ch = "#d5daea"; b.P([[4, 31], [126, 31], [122, 38], [8, 38]], "#070a14").P([[16, -26], [124, -26], [127, -23], [127, 30], [2, 30], [2, 8], [6, 2], [12, -14]], body).P([[16, -26], [124, -26], [127, -23], [127, -21], [14, -21]], "#b5efdf").P([[2, 22], [127, 22], [127, 30], [2, 30]], lo).R(2, 20, 125, 1.6, CREAM).R(2, 28.5, 125, 1.4, ch);
  b.P([[14, -15], [22, -17], [22, 3], [8, 3]], "#1b2a5e").P([[15, -13], [18, -14], [12, 1], [9.5, 1]], "#5571bd").P([[25, -17], [38, -17], [38, 3], [25, 3]], "#1b2a5e").P([[28, -15], [31, -15], [28, 1], [26, 1]], "#5571bd").L([[23.4, -19], [23.4, 27]], lo, .9).L([[40, -19], [40, 27]], lo, .9).R(33, 8, 4, 1.2, ch).E(3, 13, 2.8, 3.4, ch).E(2.6, 13, 1.9, 2.5, "#fff3cf").P([[-3, 24], [16, 24.6], [16, 29], [-3, 28.6]], ch).P([[-3, 27], [16, 27.4], [16, 29], [-3, 28.6]], "#8b93ad").R(126, 14, 3, 7, "#c92c12");
  b.R(50, -14, 62, 32, "#07090f").R(51, -13, 60, 30, "#3a1f16").R(51, -13, 60, 7, "#5b3320").R(47, 16.5, 68, 3.4, CREAM).R(47, 18.7, 68, 1.4, "#c9b98f").R(96, 4, 12, 12, "#8b93ad").R(96, 4, 12, 2, ch).R(98, 8, 3, 1, CORAL).R(103, 8, 3, 1, CORAL);
  for (let i = 0; i < 9; i++) { const x = 45 + i * 8, q = i % 2 ? "#fbf8f0" : CORAL; b.P([[x + 4, -20], [x + 12, -20], [x + 8.5, -9.5], [x + .5, -9.5]], q).E(x + 4.5, -9.5, 4, 2.4, q); }
  for (const [x, s] of [[28, 1], [104, 0]]) { const c = b.c, r = 10.4, q = 1 - .42 * s; c.fillStyle = "#0b1022"; c.beginPath(); c.arc((x + 32) * 4, 103 * 4, 13 * 4, PI, TAU); c.fill(); if (s) b.E(x + 3.5, 31.5, r * q, r, "#05080f"); b.E(x, 31.5, r * q, r, "#0b0f1c").E(x, 31.5, 6.4 * q, 6.4, ch).E(x, 31.5, 4.2 * q, 4.2, "#8b93ad").E(x, 31.5, 1.6 * q, 1.6, "#fbf8f0"); } return b;
});
const food = once(() => {
  const o = {}, n = (k) => (o[k] = new Big(76, 40, 38, 24)), CH = "#ffc234", T = "#d6402f", L = "#5fae4a";
  n("heel").P([[-27, -7], [27, -7], [25, 0], [19, 3], [-19, 3], [-25, 0]], BUN).P([[-27, -7], [27, -7], [26.5, -5], [-26.5, -5]], BH).P([[-25, 0], [25, 0], [19, 3], [-19, 3]], BS);
  n("patty").P([[-29, -6], [29, -6], [30, -3], [28, 1], [-28, 1], [-30, -3]], "#5b3320").P([[-29, -6], [29, -6], [29.6, -4], [-29.6, -4]], "#7d4a30"); for (const q of [-22, -11, 1, 13, 23]) o.patty.E(q, -2, 1.2, .8, "#3d2013");
  n("cheese").P([[-29, -4], [29, -4], [30, -1.6], [22, -1.2], [17, 5], [12, -1], [-3, -1], [-9, 6], [-15, -1], [-30, -1.4]], CH).P([[-29, -4], [29, -4], [29, -3], [-29, -3]], "#ffe08a");
  n("tomato").P([[-25, -4], [25, -4], [26, -2], [25, 1], [-25, 1], [-26, -2]], "#8f2a1f").P([[-24, -4], [-3, -4], [-2, -1], [-4, 0], [-24, 0], [-25, -2]], T).P([[3, -4], [24, -4], [25, -2], [24, 0], [3, 0], [2, -2]], T).P([[-24, -4], [-3, -4], [-3, -3], [-24, -3]], "#f0705c").P([[3, -4], [24, -4], [24, -3], [3, -3]], "#f0705c");
  const p = [[-31, -4]]; for (let i = 0, q = -28; q < 32; q += 6, i++) p.push([q, -4 + (i % 2 ? 0 : -1)]); p.push([31, -3]); for (let i = 0, q = 29; q > -33; q -= 5, i++) p.push([q, 1.5 + (i % 2 ? 2.4 : 0)]); n("lettuce").P(p, L).P([[-29, -4], [29, -4], [28, -2.6], [-28, -2.6]], "#93d27a");
  const b = n("crown"); b.E(0, -3, 28, 18, BUN); b.c.clearRect(0, 21 * 4, 76 * 4, 80); b.P([[-28, -4], [28, -4], [27, 0], [-27, 0]], BS).P([[-28, -4], [28, -4], [28, -2], [-28, -2]], BUN).E(-6, -10, 17, 8, BH).E(-3, -7, 18, 8, BUN); for (const [x, y] of [[-15, -13], [-7, -17], [2, -18], [10, -16], [17, -11], [-19, -7], [-10, -9], [0, -11], [8, -9], [20, -6]]) b.E(x, y, 1.5, 1, "#fff0c9"); return o;
});
const STACK = [["heel", 0], ["lettuce", 5], ["tomato", 9], ["patty", 11], ["cheese", 17], ["patty", 21], ["cheese", 27], ["crown", 31]];
function dinner(c, s, t, who) {
  const STOP = 3.5; if (s < 1.25) return; const u = (s - 1.3) / (STOP - 1.3), cx = 62 + 262 * (1 - slide(u)) - max(0, s - STOP) * .9, cy = 208, w = s - STOP, ang = (u < 1 ? 2 + 7 * ease3(u) : 9 * exp(-w * 1.7) * cos(w * 5.2)) + sin(s * 3.1) * .7 * (u < 1 ? 1 : exp(-w)), puff = clamp((s - 1.7) / .7) * (s < STOP - .3 ? 1 : clamp(1 - (s - STOP + .3) / 1.6)), shake = u < 1 ? round(sin(TAU * t * 6) * .6) : 0, place = (x, y) => { const [a, b] = turn(x - 64, y - 30, ang); return [cx + 64 + a, cy + 30 + shake + b]; };
  skid(c, cx + 100, cx + 330, [[cy + 36, 3], [cy + 41, 2]], .6, (q) => min(18, max(0, q - cx - 100) * .09)); smoke(c, t, cx + 118, cy + 30, puff, false, 58, 40); truck().put(c, cx - 32, cy - 74 + shake, ang, [64, 30]);
  STACK.forEach(([kind, h], i) => { const a = i / 7, lag = 26 * a ** 1.25; let off, lift = 0, rot; if (u < 1) { off = lag * clamp(u * 2.2) * (.75 + .25 * sin(s * 5 + i * .6)); rot = ang - 6 * a * clamp(u * 2); } else { const k = max(0, w - .1 * i); off = lag * exp(-k * 3.1) * cos(k * 6.6) - 5 * a * exp(-k * 2.2) * sin(k * 9); rot = ang * .9 - 6 * a * exp(-k * 3) * cos(k * 6); }
    if (kind === "crown" && w > -.35) { const k = (w + .35) / 1.95; if (k < 1) { lift = sin(PI * k) * 34; off = 26 - 26 * k; rot = ang - 8 + 8 * k + sin(k * 9) * 7; } else { const q = w - 1.6; off = 0; lift = -1.2 * exp(-q * 9); rot = ang * .9 + 2.4 * exp(-q * 5) * sin(q * 22); } }
    const [bx, by] = place(82, -27), r = ang * PI / 180; food()[kind].put(c, bx + off * cos(r) - 38, by - h - off * sin(r) - lift - 24, rot); });
  const [hx, hy] = place(73, 16.6); noun(c, who, hx - 16, hy - 31); smoke(c, t, cx + 122, cy + 32, puff, true, 54, 30); sparks(c, t, cx + 118, cy + 36, puff);
}

/* ---- one note ---- */
const cart = once(() => new Big(180, 170, 36, 120)), RIB = [PINK, SUN, MINT];
function stage(ang, sw, t) {
  const b = cart().wipe(), red = "#c92c12", redh = "#ee5a3c", reds = "#7d1508", gold = "#e0a83a"; b.P([[4, 14], [106, 14], [100, 19], [10, 19]], "#05070f").R(8, -68, 94, 68, "#151a45"); ["#141742", "#1c1f56", "#28286b", "#3a3180", "#523c92"].forEach((q, i) => b.R(8, -68 + i * 13.6, 94, 13.7, q)); for (let i = 0; i < 16; i++) b.R(11 + (i * 37) % 88, -64 + (i * 23) % 40, 1, 1, i % 3 ? CREAM : SKY); b.E(55, -2, 30, 10, "#6b4aa0");
  for (const side of [0, 1]) { const X = (v) => (side ? 102 - v : 8 + v), g = (y) => sw * (y + 68) / 68; b.P([[X(0), -68], [X(27), -68], [X(24) + g(-54), -54], [X(12) + g(-34), -34], [X(8) + g(-26), -26], [X(12) + g(-10), -10], [X(15) + g(0), 0], [X(0) + g(0) * .3, 0]], red); for (const v of [4, 10, 17]) b.L([[X(v), -68], [X(v * .86) + g(-50), -50], [X(v * .45 + 2) + g(-30), -30], [X(v * .5 + 2) + g(-10), -10], [X(v * .7 + 1) + g(0), 0]], v === 10 ? redh : reds, 1.3); b.L([[X(0), -29], [X(9) + g(-27), -26]], SUN, 2); }
  for (const x of [3, 101]) b.R(x, -70, 6, 70, gold).R(x, -70, 2, 70, "#ffd978").R(x + 5, -70, 1, 70, "#a87418"); for (let i = 0; i < 9; i++) b.E(9 + i * 11.5, -66, 6.4, 7, i % 2 ? redh : red); b.R(0, -77, 110, 10, gold).R(0, -77, 110, 2, "#ffd978").R(0, -68.6, 110, 1.6, "#a87418").P([[55, -90], [58, -82.5], [66, -82.5], [60, -78], [62, -71], [55, -75.5], [48, -71], [50, -78], [44, -82.5], [52, -82.5]], SUN).P([[55, -90], [58, -82.5], [55, -79], [52, -82.5]], "#ffe9a8");
  b.R(-3, 0, 116, 4, "#b9743c").R(-3, 0, 116, 1.2, "#e09a5c").R(-3, 4, 116, 10, "#7a4722").R(-3, 13, 116, 1.2, "#4a2912"); const ph = floor((t % 1) * 16); for (let i = 0; i < 13; i++) b.E(3 + i * 8.65, 8.6, 2.1, 2.1, (i + ph) % 3 ? "#fff3cf" : "#a8752c"); for (let i = 0; i < 12; i++) b.E(5 + i * 9.1, -72, 1.6, 1.6, (i + ph) % 3 !== 1 ? "#fff3cf" : "#a87418"); for (const x of [10, 40, 70, 100]) b.E(x, 17, 4.6, 4.6, "#0b0f1c").E(x, 17, 2.6, 2.6, "#d5daea").E(x, 17, 1, 1, "#8b93ad"); return b;
}
const quaver = (c, x, y, q) => { x = round(x); y = round(y); box(c, x, y + 5, x + 2, y + 6, q); box(c, x + 3, y, x + 3, y + 6, q); box(c, x + 4, y, x + 6, y + 1, q); dot(c, x + 6, y + 2, q); };
const BITS = Array.from({ length: 70 }, (_, i) => [sin(i * 12.9898) * .5 + .5, abs(sin(i * 78.233)), abs(sin(i * 37.719))]);
function solo(c, s, t, who) {
  const STOP = 3.5, FIN = 5.75, u = (s - 1.3) / (STOP - 1.3), cx = 99 + 225 * (1 - slide(u)) - max(0, s - STOP) * .4, cy = 224, w = s - STOP, ang = u < 1 ? 1.5 + 5.5 * ease3(u) : 7 * exp(-w * 2) * cos(w * 5.4), sw = u < 1 ? 9 * clamp(u * 2) : 11 * exp(-w * 1.5) * cos(w * 4.2), puff = clamp((s - 1.7) / .7) * (s < STOP - .3 ? 1 : clamp(1 - (s - STOP + .3) / 1.5));
  if (s > 1.25) {
    skid(c, cx + 90, cx + 330, [[cy + 18, 2], [cy + 23, 3]], .6, (q) => min(16, max(0, q - cx - 90) * .09)); smoke(c, t, cx + 104, cy + 16, puff, false, 58, 38, PINK); stage(ang, sw, t).put(c, cx - 36, cy - 120, ang, [55, 14]); const place = (x, y) => { const [a, b] = turn(x - 55, y - 14, ang); return [cx + 55 + a, cy + 14 + b]; };
    let [fx, fy] = place(55, 0); c.save(); c.globalAlpha = .18; c.fillStyle = "#fff3cf"; c.beginPath(); c.moveTo(132, -6); c.lineTo(142, -6); c.lineTo(fx + 30, fy); c.lineTo(fx - 30, fy); c.fill(); c.restore();
    const sing = s > 1 && s < FIN; [fx, fy] = place(53, 0); noun(c, who, fx - 16, fy - 32 - (sing ? 1 + sin(s * 34) * .6 : abs(sin(s * 5.2)) * 2)); const [mx, my] = place(76, 0); line(c, mx, my - 1, mx - 1, my - 20, "#d5daea"); line(c, mx - 3, my, mx + 3, my, "#8b93ad"); line(c, mx - 1, my - 20, mx - 6, my - 22, "#d5daea"); box(c, mx - 9, my - 24, mx - 6, my - 21, "#0b0f1c"); box(c, mx - 9, my - 24, mx - 8, my - 23, "#8b93ad");
    const L = clamp((s - 1) * 130, 0, 250), q0 = max(0, (s - FIN) * 230), ox = mx - 8, oy = my - 26, swing = smooth((s - STOP + .2) / 1.1), hd = s < STOP - .2 ? .3 : .3 + 1.82 * swing, bend = (q) => hd + (s < STOP - .2 ? 0 : .62 * min(1, q / 170) * swing);
    if (L > q0) { const P = []; let X = ox, Y = oy; for (let k = 0; k < L; k += 4) { if (k >= q0) P.push([X, Y, bend(k), k]); const h = bend(k); X += cos(h) * 4; Y -= sin(h) * 4; } RIB.forEach((q, j) => { let last = null; for (const [x, y, h, k] of P) { const wob = sin(k * .17 - s * 21 + j * .25) * (1.2 + min(7.5, k * .075)) + (j - 1) * 3.2, p = [x + sin(h) * wob, y + cos(h) * wob]; if (last) line(c, ...last, ...p, q, j === 1 ? 3 : 2); last = p; } }); for (let i = 0; i < 6; i++) { const q = (s * 85 + i * 43) % 250, p = P.find((z) => z[3] >= q); if (q > q0 && p) quaver(c, p[0] - 3, p[1] - 19 - (i % 3) * 3, i % 2 ? CREAM : SUN); } }
    smoke(c, t, cx + 108, cy + 18, puff, true, 54, 28, PINK); sparks(c, t, cx + 104, cy + 20, puff);
    [[6.55, 40, 150, cx + 28, cy - 3, CORAL, 0], [6.95, -6, 120, cx + 88, cy - 3, PINK, 3.3], [7.2, 84, 146, cx + 42, cy - 2, "#c92c12", 0], [7.5, 20, 270, cx + 99, cy - 3, SUN, 3]].forEach(([a, x0, y0, x1, y1, q, g0], i) => { let k = (s - a) / .62; if (k <= 0) return; k = min(1, k); const X = x0 + (x1 - x0) * k, Y = y0 + (y1 - y0) * k - sin(PI * k) * 46, g = k < 1 ? k * 5 + i : g0; line(c, X, Y, X - cos(g) * 6, Y - sin(g) * 2.4, "#5fae4a"); oval(c, X - 2, Y - 2, X + 2, Y + 2, q); dot(c, X, Y, CREAM); });
  }
  if (s > FIN + .15) BITS.forEach(([a, b, d], i) => { const k = s - FIN - .15 - a * .9; if (k > 0) { const x = ((b * 250 - 10 + sin(k * 3 + i) * 6 + i * 7) % W + W) % W, y = -6 + k * (48 + d * 34); if (y < 262) box(c, x, y, x + 1, y + (sin(k * 9 + i) > 0 ? 1 : 0), [CORAL, SUN, MINT, PINK, SKY, VIO][i % 6]); } });
}

export const ACTS = [
  { id: "car", say: "in one very long car", wall: "stage", run: drive, tens: [5, 5.55], drop: 6.4, long: 9.9, c1: HOT, c3: MINT, frame: SKY },
  { id: "knight", say: "on a chess piece", wall: "chess", run: gallop, tens: [5.55, 6.15], drop: 7, long: 10.4, c1: SUN, c3: PINK, frame: SUN, road: boards, shine: .8 },
  { id: "burger", say: "in the burger truck", wall: "burgers", run: dinner, tens: [6.05, 6.6], drop: 7.45, long: 10.8, c1: CORAL, c3: SUN, frame: CREAM },
  { id: "paddle", say: "on a pickleball paddle", wall: "pickle", run: dink, tens: [6.8, 7.3], drop: 8.15, long: 11.5, c1: MINT, c3: SUN, frame: CORAL, road: court, shine: .7 },
  { id: "stage", say: "singing", wall: "stage", run: solo, tens: [6.25, 6.8], drop: 7.65, long: 11, c1: PINK, c3: VIO, frame: PINK },
];
export const EARLY = .4; /* a bit of empty street first, but not all of it */
/* everything, at one moment. c is a 216 by 270 canvas */
export function play(act, wall, { name, what, who }) {
  const set = street({ ...act, wall, name }), cloth = fold(what), n = who + 2;
  return (c, s) => { s += EARLY; const t = (s * .5) % 1; set.under(c, t); banner(c, cloth, s - act.drop, t); const [a, b] = act.tens, up = [clamp((s - a) / .2), clamp((s - b) / .2)]; judge(c, 0, 14, "十", up[0], hop(t, 0, up[0] > 0), true); judge(c, 1, 58, "10", up[1], hop(t, .25, up[1] > 0)); act.run(c, s, t, n); set.over(c); if (act.id === "knight" && s > 4.95 && s < 5.07) c.drawImage(c.canvas, 0, 1); };
}
