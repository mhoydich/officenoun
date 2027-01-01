/* a wall, a door, and somebody with a very sharp head. a square's a square, whatever size you draw it */
import { grid } from "/returns/art.js";
import { GUESTS, fold, words } from "./rules.js";
const sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const FLOOR = 100, TALL = 16, FIRST = 47, TIP = 29, GATE = 27;
export const PEOPLE = { pencil: ["blue sky", "pencil tip", "square red"], calendar: ["grayscale 8", "calendar", "square blue"], owl: ["slimegreen", "owl", "square yellow saturated"], mug: ["orange", "mug", "square black"], bell: ["gold", "bell", "square blue"], craig: ["red", "stapler", "square blue"], goldfish: ["computerblue", "goldfish", "square red"], couch: ["blue sky", "couch", "square red"], watch: ["teal", "watch", "square black"], gavel: ["redpinkish", "gavel", "square blue"] };
const INK = "#3d4263", INK2 = "#5b6087";
/* where each mark goes. four standing up and one across */
export const spot = (i) => { const g = Math.floor(i / 5), k = i % 5, x = FIRST + g * GATE; return k < 4 ? { x: x + k * 5, k } : { x: x - 3, k, to: x + 18 }; };
export const LEAP = (u) => 3 + Math.round(u * 11 / 21);
export function mark(R, i, q = 1, y0 = FLOOR - TIP - 1, x0 = 0, ink = INK, ink2 = INK2) {
  const p = spot(i); if (q <= 0) return;
  if (p.k < 4) for (let j = 0; j < Math.round(TALL * q); j++) { const w = sd(i * 31 + j * 7), b = sd(i * 13 + Math.floor(j / 3) * 5); R(x0 + p.x + (b > .8 ? 1 : 0), y0 - j, 2, 1, w > .84 ? ink2 : ink); }
  else for (let u = 0; u <= Math.round(21 * q); u++) { const w = sd(i * 17 + u * 5); R(x0 + p.x + u, y0 - LEAP(u), 1, 2, w > .84 ? ink2 : ink); }
}
export const person = (R, name, x, feet = FLOOR, flip = false) => { const [body, head, glasses] = PEOPLE[name]; grid({ body, head, glasses }).forEach((r, j) => { for (let i = 0; i < 32;) { const v = r[i]; let e = i + 1; while (e < 32 && r[e] === v) e++; if (v) R(x - 15 + (flip ? 32 - e : i), feet - 32 + j, e - i, 1, v); i = e; } }); };
export const rects = (c, S, cx = 0, cy = 0) => (x, y, w, h, q) => { c.fillStyle = q; const a = Math.round((x - cx) * S), b = Math.round((y - cy) * S); c.fillRect(a, b, Math.round((x + w - cx) * S) - a, Math.round((y + h - cy) * S) - b); };
/* the room from cx to cx + w */
export function room(R, cx, w, { top = 0, down = 20, hour = 12, bare = false } = {}) {
  R(cx, top, w, FLOOR - top, "#fdf1d2"); R(cx, FLOOR - 5, w, 5, "#fffaf0"); R(cx, FLOOR - 5, w, 1, "#e6d3a0"); R(cx, FLOOR, w, down, "#33488f");
  for (let y = 0; y < down; y += 5) for (let x = Math.floor(cx / 10) * 10; x < cx + w; x += 10) R(x + (y % 10 ? 5 : 0), FLOOR + y, 5, 5, "#2c3f80");
  if (cx < 32) { R(5, FLOOR - 62, 26, 62, "#8a4b2a"); R(7, FLOOR - 60, 22, 60, "#b5673c"); R(10, FLOOR - 56, 16, 20, "#a35a33"); R(10, FLOOR - 30, 16, 24, "#a35a33"); R(25, FLOOR - 33, 2, 3, "#ffcf63"); }
  if (bare) return; const night = hour < 6 || hour >= 18;
  for (let i = Math.max(0, Math.floor((cx - 150) / 162)); 150 + i * 162 < cx + w; i++) { const x = 150 + i * 162; R(x, 24, 34, 24, "#c98a4a"); R(x + 2, 26, 30, 20, night ? "#101c42" : "#a9dbfa"); if (night) { R(x + 21, 28, 5, 5, "#ffeecb"); for (const [a, b] of [[6, 29], [12, 33], [7, 42], [20, 41], [28, 38]]) R(x + a, b, 1, 1, "#fffaf0"); } else { R(x + 5, 31, 9, 3, "#ffffff"); R(x + 8, 29, 4, 2, "#ffffff"); R(x + 20, 39, 8, 3, "#ffffff"); } R(x + 16, 26, 2, 20, "#c98a4a"); R(x + 2, 35, 30, 2, "#c98a4a"); R(x - 2, 48, 38, 2, "#a86f36"); }
}
/* him: x is where his point is, up is how far he's jumped. half: how much of the next mark's done */
export function scene(c, S, { n, half = 0, him, cx = 0, hour = 12, says: line = "", guest = null, W = 120, cy = 0, H = 120, bare = false }) {
  c.save(); c.translate(0, -cy * S); const R = rects(c, S, cx); room(R, cx, W, { top: Math.min(0, cy), down: H + cy - FLOOR, hour, bare });
  for (let i = Math.max(0, Math.floor((cx - FIRST) / GATE) * 5 - 5); i < n; i++) { if (spot(i).x > cx + W) break; mark(R, i); } mark(R, n, half);
  for (const g of GUESTS) if (n >= g.at) places(g).forEach(([name, x]) => { if (x > cx - 20 && x < cx + W + 20) person(R, name, x, FLOOR); });
  person(R, "pencil", him.x, FLOOR - (him.up || 0), him.flip);
  if (guest) bubble(c, S, guest.says, places(guest)[0][1] - cx, { top: 47, w: W }); else if (line) bubble(c, S, line, him.x - cx + 2, { top: 47, w: W }); c.restore();
}
/* they stand behind him, where he's already been */
export const places = (g) => { const p = spot(g.at - 1), x = (p.to || p.x) - 34; return g.who.map((name, i) => [name, i ? x + 77 : x]); };
export function bubble(c, S, words, x, { top = 47, w = 120, z = 6.4 } = {}) {
  let f = z * S; do { c.font = `700 ${f}px Jost`; f -= 1; } while (c.measureText(words).width > (w - 14) * S); f += 1; const d = Math.round(S * .8), bw = Math.ceil(c.measureText(words).width) + 5 * S, bh = Math.round(f * 1.62), a = Math.round(Math.max(3 * S, Math.min((w - 3) * S - bw, x * S - bw / 2))), b = Math.round(top * S - bh), t = Math.round(Math.max(a + 4 * S, Math.min(a + bw - 4 * S, x * S)));
  c.fillStyle = "#13204d"; c.fillRect(a - d, b - d, bw + 2 * d, bh + 2 * d); c.fillRect(t - 2 * S, b + bh, 4 * S, Math.round(3.4 * S)); c.fillStyle = "#fffaf0"; c.fillRect(a, b, bw, bh); c.fillRect(t - 2 * S + d, b + bh - 2, 4 * S - 2 * d, Math.round(2.6 * S)); c.fillStyle = "#13204d"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillText(words, a + bw / 2, b + bh / 2 + f * .345);
}
/* all of it on one picture, with him underneath */
export function picture(c, { n, what, W = 1080, H = 1350 }) {
  const S = 9, w = W / S, h = H / S, lift = h - 120, R = rects(c, S, 0, -lift); room(R, 0, w, { top: -lift, down: 20, bare: true }); R(0, FLOOR - 62, 34, 57, "#fdf1d2"); R(0, FLOOR - 5, 34, 1, "#e6d3a0"); R(0, FLOOR - 4, 34, 4, "#fffaf0");
  const f = fold(n, W - 120, H - 690), x = 60, y = 250; for (let i = 0; i < n; i++) { const g = Math.floor(i / 5), r = Math.floor(g / f.cols), k = g % f.cols; const Q = (a, b, d, e, q) => { c.fillStyle = q; c.fillRect(x + (a - FIRST + 3) * f.S + (k - g) * GATE * f.S, y + (b + r * 23) * f.S, d * f.S + .5, e * f.S + .5); }; mark(Q, i, 1, 18); }
  person(R, "pencil", 60, FLOOR); c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = "#13204d"; let z = 112; const top = n ? `that’s ${words(n)}.` : "one a day."; while (z > 40 && (c.font = `700 ${z}px Jost`, c.measureText(top).width > W - 110)) z -= 2; c.font = `700 ${z}px Jost`; c.fillText(top, 54, 138); if (what) { c.font = "500 46px Jost"; c.fillStyle = "#5a4f33"; c.fillText(what, 58, 202); } c.font = "500 24px Jost"; c.textAlign = "right"; c.fillStyle = "#c9d6ff"; c.fillText("officenoun.xyz/thats-one", W - 22, H - 20);
}
/* one for the fridge. thirty-one thin ones to go over with a pen */
export function sheet(c, what = "") {
  const W = 1700, H = 2200; c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = "#13204d"; c.font = "700 170px Jost"; c.fillText("one a day.", 130, 300); if (what) { let z = 92; while (z > 40 && (c.font = `700 ${z}px Jost`, c.measureText(what).width > W - 280)) z -= 2; c.font = `700 ${z}px Jost`; c.fillText(what, 134, 452); } c.fillRect(134, 482, W - 268, 6);
  const S = 15, cols = 3; for (let i = 0; i < 31; i++) { const g = Math.floor(i / 5), r = Math.floor(g / cols), k = g % cols, Q = (a, b, d, e) => { c.fillStyle = "#d9dce8"; c.fillRect(170 + (a - FIRST + 3) * S + (k - g) * GATE * S + k * 80, 600 + (b + r * 25) * S, d * S, e * S); }; mark(Q, i, 1, 18); }
  const R = rects(c, 12, 0, -74); R(0, FLOOR, 142, 1, "#13204d"); person(R, "pencil", 22, FLOOR); c.fillStyle = "#13204d"; c.textAlign = "left"; c.font = "500 50px Jost"; c.fillText("Go over one when you’ve done it.", 530, 1868); c.fillText("He uses his head. You can use a pen.", 530, 1942); c.font = "500 34px Jost"; c.fillStyle = "#5b6087"; c.fillText("officenoun.xyz/thats-one", 530, 2014);
}
