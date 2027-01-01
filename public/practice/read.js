/* reads one digit somebody has just written with a finger.
   the strokes are fitted into a 32 by 32 square, counted down to 8 by 8, and given to a very small net (net.js).
   it all happens on the phone it was written on. nothing is sent anywhere */
import { A, B, C, D } from "./net.js";
const HID = B.length, OUT = D.length;
/* strokes: [[[x, y], ...], ...] in any size. returns 64 numbers between 0 and 1, or null if there's nothing there */
export function squares(strokes) {
  const all = strokes.flat(); if (!all.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of all) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const w = Math.max(x1 - x0, .001), h = Math.max(y1 - y0, .001), s = 29 / Math.max(w, h), ox = 16 - (x0 + x1) / 2 * s, oy = 16 - (y0 + y1) / 2 * s, bit = new Uint8Array(1024), r = 1.55;
  const dot = (x, y) => { for (let a = Math.max(0, Math.floor(y - r)); a <= Math.min(31, Math.ceil(y + r)); a++) for (let b = Math.max(0, Math.floor(x - r)); b <= Math.min(31, Math.ceil(x + r)); b++) if ((b + .5 - x) ** 2 + (a + .5 - y) ** 2 <= r * r) bit[a * 32 + b] = 1; };
  for (const st of strokes) for (let i = 0; i < st.length; i++) { const [ax, ay] = st[Math.max(0, i - 1)], [bx, by] = st[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * s * 2)); for (let j = 0; j <= n; j++) dot((ax + (bx - ax) * j / n) * s + ox, (ay + (by - ay) * j / n) * s + oy); }
  const out = new Array(64).fill(0); for (let a = 0; a < 32; a++) for (let b = 0; b < 32; b++) if (bit[a * 32 + b]) out[(a >> 2) * 8 + (b >> 2)] += 1 / 16; return out;
}
/* ten chances, one for each digit */
export function chances(sq) {
  const h = new Array(HID), z = new Array(OUT); for (let j = 0; j < HID; j++) { let v = B[j]; for (let i = 0; i < 64; i++) v += sq[i] * A[i * HID + j]; h[j] = v > 0 ? v : 0; }
  let top = -Infinity; for (let k = 0; k < OUT; k++) { let v = D[k]; for (let j = 0; j < HID; j++) v += h[j] * C[j * OUT + k]; z[k] = v; if (v > top) top = v; }
  let sum = 0; for (let k = 0; k < OUT; k++) { z[k] = Math.exp(z[k] - top); sum += z[k]; } return z.map((v) => v / sum);
}
/* want is the digit we're hoping for: it gets the benefit of the doubt. returns the digit, or -1 when nobody could say */
export function read(strokes, want = -1) {
  const sq = squares(strokes); if (!sq) return -1; const all = strokes.flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]); if (Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys) < 14) return -1;
  const p = chances(sq); let best = 0; for (let k = 1; k < OUT; k++) if (p[k] > p[best]) best = k; if (want >= 0 && p[want] > .18) return want; return p[best] > .55 ? best : -1;
}
