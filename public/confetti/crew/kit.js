/* one grid for every stop on his way round the world. 180 by 225 squares, six pixels each */
import { grid } from "../../returns/art.js";
export const GW = 180, GH = 225, S = 6, P = ["#ffb81f", "#ff5f3f", "#79d3bd", "#ff9fb0", "#8fb4ff", "#ffeecb", "#b79bff"];
export const sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, cl = (k) => Math.min(1, Math.max(0, k)), out = (k) => 1 - (1 - cl(k)) ** 3, mix = (a, b, k) => a + (b - a) * cl(k), io = (k) => { k = cl(k); return k * k * (3 - 2 * k); };
export const HIM = grid({ body: "blue sky", head: "trashcan", glasses: "square yellow saturated" });
export function kit(c) {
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
