/* one long couch, and everybody who's got the day off. 180 squares wide */
import { grid } from "/returns/art.js";
import { OFF } from "./off.js";
export const W = 180, SEAT = 213, TOP = 197, FLOOR = 234, C5 = [30, 60, 90, 120, 150], C6 = [16, 45, 74, 103, 132, 161], ORDER = ["money", "trash", "laundry", "dishes", "work", "chicken"];
export const sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, cl = (k) => Math.min(1, Math.max(0, k)), out = (k) => 1 - (1 - cl(k)) ** 3;
const made = new Map(), N = (k) => { if (!made.has(k)) made.set(k, grid(OFF.find((o) => o.k === k).noun)); return made.get(k); };
/* S is how many real pixels to a square, dy is how far up to slide the whole thing */
export function kit(c, S, dy = 0) {
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x) * S, (Math.round(y) - dy) * S, Math.round(w) * S, Math.round(h) * S); };
  const man = (k, cx, y, left) => N(k).forEach((r, j) => r.forEach((v, i) => { if (v) R(cx - 16 + (left ? 31 - i : i), y + j - 32, 1, 1, v); }));
  const disc = (cx, cy, rx, ry, col) => { for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 <= 1) R(cx + i, cy + j, 1, 1, typeof col === "function" ? col(i, j) : col); };
  const text = (s, x, y, z, col, al = "center") => { c.font = `700 ${z * S}px Jost, Futura, sans-serif`; c.textAlign = al; c.textBaseline = "alphabetic"; c.fillStyle = col; c.fillText(s, x * S, (y - dy) * S); return c.measureText(s).width / S; };
  return { R, man, disc, text, S, dy, c };
}
/* the wall, the floor, a calendar and a clock. hour is out of 24 */
export function room({ R, disc, text }, { from = 0, to = 320, date = "1", hour = 9.2, wall = 100 } = {}) {
  R(0, from, W, FLOOR - from, "#ffb3bd"); for (let x = 6; x < W; x += 20) R(x, from, 10, FLOOR - from, "#ffa7b3");
  R(0, FLOOR, W, to - FLOOR, "#ffeecb"); R(0, FLOOR - 4, W, 4, "#fffaf0"); R(0, FLOOR, W, 1, "#e3c48a"); for (let j = 0; FLOOR + 9 + j * 13 < to; j++) { const y = FLOOR + 9 + j * 13; R(0, y, W, 1, "#f4dca6"); for (let i = 0; i < 4; i++) R(Math.floor(sd(j * 3.1 + i) * 40) + i * 45, y - 12, 1, 12, "#f4dca6"); }
  const x = 16, y = wall; R(x + 1, y + 2, 32, 38, "#e98b9a"); R(x, y, 32, 38, "#fffaf0"); R(x, y, 32, 10, "#c92c12"); for (const i of [6, 25]) R(x + i, y - 2, 1, 5, "#13204d"); text("JAN", x + 16, y + 7.9, 7.6, "#fffaf0"); text(date, x + 16, y + 33.4, 27, "#13204d");
  const cx = 148, cy = wall + 19; disc(cx, cy + 1, 18, 18, "#e98b9a"); disc(cx, cy, 18, 18, "#13204d"); disc(cx, cy, 15.4, 15.4, "#fffaf0"); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; R(cx + Math.sin(a) * 13, cy - Math.cos(a) * 13, 1, 1, "#13204d"); if (i % 3 === 0) R(cx + Math.sin(a) * 12, cy - Math.cos(a) * 12, 1, 1, "#13204d"); }
  const hand = (a, l, w, col) => { for (let q = 0; q <= l; q += .5) R(cx + Math.sin(a) * q - (w > 1 ? .5 : 0), cy - Math.cos(a) * q - (w > 1 ? .5 : 0), w, w, col); }; hand((hour % 12) / 12 * 6.283, 7.5, 2, "#13204d"); hand((hour % 1) * 6.283, 11.5, 1, "#c92c12");
}
export function couch({ R }, dip = () => 0) {
  R(0, TOP, W, 20, "#26387a"); R(0, TOP, W, 2, "#3d55a3"); for (let x = 30; x < W; x += 30) R(x, TOP + 2, 1, 16, "#1a2859");
  for (let i = 0; i < 6; i++) { const d = dip(i); R(i * 30, SEAT - 1 + d, 30, 14 - d, "#2f4590"); R(i * 30, SEAT - 1 + d, 30, 2, "#4a63b6"); R(i * 30 + 29, SEAT + 1 + d, 1, 12 - d, "#1a2859"); }
  R(0, SEAT + 12, W, 9, "#1f2f6b"); R(0, SEAT + 12, W, 1, "#1a2859"); for (const x of [8, 86, 168]) R(x, SEAT + 21, 5, 4, "#6b3f1d"); R(0, FLOOR, W, 2, "rgba(19,32,77,.22)");
}
/* his cord, over the edge and along the floor. nothing's in the wall */
export function cord({ R }, cx, y = SEAT) { const x = cx - 16 + N("laundry")[30].findIndex((v) => v); R(x, y, 1, 24, "#000"); R(x, y + 24, 9, 1, "#000"); R(x + 9, y + 23, 4, 3, "#33334d"); R(x + 13, y + 23, 2, 1, "#9aa3b8"); R(x + 13, y + 25, 2, 1, "#9aa3b8"); }
/* what's waiting for each of them. y is the floor it stands on, k is how much of it there is */
export const PILE = {
  laundry({ R }, x, y, k = 1) {
    const cols = ["#ff5f3f", "#8fb4ff", "#fffaf0", "#79d3bd", "#ffb81f", "#b79bff", "#c92c12", "#33488f", "#ff9fb0"], n = Math.round(3 + k * 15);
    for (let i = 0; i < n; i++) { const row = Math.floor(i / 5), q = i % 5, a = x - 11 + q * 4.4 + (row % 2) * 2, b = y - 15 - row * 4 - Math.floor(sd(i * 3.3) * 2), col = cols[i % 9]; if (Math.abs(a + 2 - x) > 12 - row * 1.6) continue; R(a, b, 6, 5, col); R(a, b, 6, 1, "rgba(255,255,255,.35)"); if (i % 4 === 1) { R(a + 1, b + 2, 4, 1, "#fffaf0"); } }
    R(x - 13, y - 12, 26, 12, "#d6a05c"); R(x - 14, y - 13, 28, 2, "#e6bb80"); for (let j = 0; j < 9; j++) for (let i = 0; i < 26; i++) if ((i + j * 2) % 4 === 0) R(x - 13 + i, y - 10 + j, 2, 1, "#a86d38"); R(x - 13, y - 1, 26, 1, "#8a5226"); if (k > .5) { R(x + 9, y - 14, 3, 7, "#ff9fb0"); R(x + 9, y - 8, 5, 2, "#ff9fb0"); }
  },
  dishes({ R }, x, y, k = 1) {
    const n = Math.round(2 + k * 7); R(x - 12, y - 2, 24, 2, "#fffaf0"); R(x - 9, y, 18, 1, "#c8a86a"); for (let i = 0; i < n; i++) { const d = Math.round((sd(i * 5.1) - .5) * 4), w = 20 - (i % 3) * 3; R(x - w / 2 + d, y - 5 - i * 3, w, 2, i % 3 === 1 ? "#8fb4ff" : "#fffaf0"); R(x - w / 2 + d + 2, y - 3 - i * 3, w - 4, 1, "#cfd6ea"); }
    if (k > .5) { const t = y - 5 - n * 3; R(x - 6, t - 6, 9, 8, "#ff5f3f"); R(x + 3, t - 4, 3, 1, "#ff5f3f"); R(x + 5, t - 4, 1, 4, "#ff5f3f"); R(x + 3, t - 1, 3, 1, "#ff5f3f"); R(x - 6, t - 6, 9, 1, "#8a3a1d"); R(x + 7, t + 1, 1, 9, "#9aa3b8"); R(x + 6, t, 3, 3, "#9aa3b8"); }
  },
  trash({ R, disc }, x, y, k = 1) { const bag = (a, b, r, d) => { disc(a, b - r * .8, r, r * .84, (i, j) => i < -r * .35 && j < 0 ? "#4b4f66" : (i + j * 2) % 7 === 0 ? "#262a40" : "#33374f"); R(a - r, b - 1, r * 2, 1, "#262a40"); R(a - 2, b - r * 1.62 - 3, 4, 4, "#33374f"); R(a - 3, b - r * 1.62 - 4, 2, 2, "#ffb81f"); R(a + 1, b - r * 1.62 - 4, 2, 2, "#ffb81f"); }; if (k > .5) bag(x + 6, y - 5, 8); bag(x - 4, y, 9); },
  work({ R, text }, x, y, k = 1) { const n = Math.round(2 + k * 7), cols = ["#ffb81f", "#79d3bd", "#fffaf0", "#ff9fb0"]; for (let i = 0; i < n; i++) { const d = Math.round((sd(i * 7.7) - .5) * 4); R(x - 11 + d, y - 3 - i * 3, 22, 3, cols[i % 4]); R(x - 11 + d, y - 1 - i * 3, 22, 1, "#a8884e"); R(x + 7 + d, y - 3 - i * 3, 4, 1, "#c92c12"); } if (k > .5) { const t = y - 3 - n * 3; R(x - 9, t - 8, 18, 11, "#fffaf0"); R(x - 9, t - 8, 18, 1, "#c92c12"); R(x - 6, t - 5, 12, 1, "#8d93b5"); R(x - 6, t - 3, 9, 1, "#8d93b5"); R(x - 6, t - 1, 11, 1, "#8d93b5"); } },
  money({ R }, x, y, k = 1) { const n = Math.round(2 + k * 8); for (let i = 0; i < n; i++) { const d = Math.round((sd(i * 9.1) - .5) * 7), b = y - 3 - i * 2.5; R(x - 9 + d, b - 4, 18, 7, i % 3 ? "#fffaf0" : "#dbe6ff"); R(x - 9 + d, b + 2, 18, 1, "#c8bfa6"); R(x + 4 + d, b - 3, 3, 3, "#c92c12"); R(x - 6 + d, b - 1, 7, 1, "#8d93b5"); } },
  chicken({ R, disc }, x, y) { for (const [a, r] of [[-9, 3.4], [9, 3], [5, 2.6]]) disc(x + a, y - 11, r, r * .9, (i, j) => i < 0 && j < 0 ? "#f3d9a0" : "#e0b56b"); for (const a of [-4, 1]) { R(x + a, y - 15, 3, 6, "#ff8a2b"); R(x + a, y - 15, 1, 6, "#ffa95c"); R(x + a + 1, y - 18, 1, 3, "#3f9b4f"); R(x + a - 1, y - 17, 1, 2, "#3f9b4f"); R(x + a + 3, y - 18, 1, 2, "#3f9b4f"); } R(x - 13, y - 9, 26, 8, "#5d6484"); R(x - 14, y - 10, 28, 2, "#9aa3b8"); R(x - 16, y - 9, 3, 3, "#9aa3b8"); R(x + 13, y - 9, 3, 3, "#9aa3b8"); R(x - 12, y - 1, 24, 1, "#33374f"); R(x - 11, y - 6, 2, 3, "#7d85a8"); },
};
/* the same, from somebody standing off to the right of it. x is where the tail ends, y is the bottom of it */
export function aside({ c, S, dy, text }, s, x, y, z = 9) {
  c.font = `700 ${z * S}px Jost, Futura, sans-serif`; const w = Math.ceil(c.measureText(s).width / S) + 9, h = Math.round(z * 1.72), a = x - 5 - w, B = (p, q, u, v, col) => { c.fillStyle = col; c.fillRect(p * S, (q - dy) * S, u * S, v * S); };
  B(a - 1, y - h - 1, w + 2, h + 2, "#13204d"); B(x - 5, y - h + 3, 6, 5, "#13204d"); B(a, y - h, w, h, "#fffaf0"); B(x - 6, y - h + 4, 6, 3, "#fffaf0"); text(s, a + w / 2, y - h * .295, z, "#13204d");
}
/* a square bubble that points at somebody. cx, y are in squares, z too */
export function say({ c, S, dy, text }, s, cx, y, z = 9, tail = 4) {
  c.font = `700 ${z * S}px Jost, Futura, sans-serif`; const w = Math.ceil(c.measureText(s).width / S) + 9, h = Math.round(z * 1.72), x = Math.min(W - 4 - w, Math.max(4, Math.round(cx - w / 2))), B = (a, b, p, q, col) => { c.fillStyle = col; c.fillRect(a * S, (b - dy) * S, p * S, q * S); }, t = Math.min(W - 9, Math.max(5, Math.round(cx)));
  B(x - 1, y - h - 1, w + 2, h + 2, "#13204d"); B(t - 2, y, 5, tail + 1, "#13204d"); B(x, y - h, w, h, "#fffaf0"); B(t - 1, y - 1, 3, tail + 1, "#fffaf0"); text(s, x + w / 2, y - h * .295, z, "#13204d");
}
