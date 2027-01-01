/* his front room, and then everybody else's. 180 squares across and 262 down */
import { grid } from "../returns/art.js";
import { WHO, ASLEEP, COLS, ROWS, TOP, LEFT } from "./tune.js";
export const GW = 180, GH = 262;
const sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, cl = (k) => Math.min(1, Math.max(0, k)), out = (k) => 1 - (1 - cl(k)) ** 3, mix = (a, b, k) => a + (b - a) * cl(k), io = (k) => { k = cl(k); return k * k * (3 - 2 * k); };
const P = ["#ffb81f", "#ff5f3f", "#79d3bd", "#ff9fb0", "#8fb4ff", "#ffeecb", "#b79bff"];
const WALL = ["#7f90dc", "#ffd98a", "#a8dccb", "#f29a80", "#c3cdfb", "#ffe9b0", "#f6b29c", "#86bde6", "#ffe3a0", "#f7c6d9", "#a9b8f5", "#ffc2a1", "#ffe9b0", "#bfe3d6", "#f29a80", "#a8dccb", "#ffcf5c", "#f7c6d9", "#b3c1fa"];
const POT = ["#8d99ab", "#c98a4a", "#dff3ff", "#8d99ab", "#5b6577", "#dff3ff", "#b9c4d2", "#b9c4d2", "#79d3bd", "#ffb81f", "#c98a4a", "#5b6577", "#8d99ab", "#c92c12", "#dff3ff", "#ffb81f", "#dff3ff", "#8d99ab", "#ffb81f"], THIN = new Set([2, 5, 14, 16]);
const cache = new Map(), pic = (n, f) => { const id = n.head + (f ? 1 : 0); if (!cache.has(id)) { const o = document.createElement("canvas"); o.width = o.height = 32; const x = o.getContext("2d"); grid(n).forEach((r, j) => r.forEach((q, i) => { if (q) { x.fillStyle = q; x.fillRect(f ? 31 - i : i, j, 1, 1); } })); cache.set(id, o); } return cache.get(id); };
const tools = (c, S) => {
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x) * S, Math.round(y) * S, Math.round(w) * S, Math.round(h) * S); };
  const line = (x0, y0, x1, y1, w, col) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)); for (let i = 0; i <= n; i++) R(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, w, col); };
  const disc = (cx, cy, rx, ry, col) => { for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 <= 1) R(cx + i, cy + j, 1, 1, col); };
  const noun = (n, x, y, z = 1, f = 0) => { c.imageSmoothingEnabled = false; c.drawImage(pic(n, f), Math.round(x * S), Math.round(y * S), 32 * S * z, 32 * S * z); };
  const burst = (x, y, q, col, r = 15) => { if (q <= 0 || q >= 1) return; c.globalAlpha = 1 - q * q; for (let n = 0; n < 20; n++) { const a = n / 20 * 6.283; R(x + Math.cos(a) * out(q) * r, y + Math.sin(a) * out(q) * r + q * q * 5, 2, 2, col); if (n % 2) R(x + Math.cos(a) * out(q) * r * .6, y + Math.sin(a) * out(q) * r * .6 + q * q * 5, 1, 1, "#ffeecb"); } c.globalAlpha = 1; };
  return { R, line, disc, noun, burst };
};
/* up goes from 0 to 1 when the window does. T is seconds and now is the real time, for the clock */
export function inside(c, S, T, up, now, still) {
  const { R, line, disc, noun, burst } = tools(c, S), me = WHO.find((w) => w.you).noun, wx = 96, wy = 44, ww = 68, wh = 104;
  R(0, 0, GW, 198, "#3d5a80"); for (let x = 0; x < GW; x += 10) R(x, 0, 1, 198, "#385375"); for (let x = 0; x < 18; x++) for (let y = 0; y < 11; y++) R(x * 10 + 5, 8 + y * 18 + (x % 2) * 9, 2, 2, "#4a6a92"); R(0, 192, GW, 7, "#fff6dc"); R(0, 199, GW, 63, "#8a5a3a"); for (let y = 0; y < 7; y++) { R(0, 199 + y * 9, GW, 1, "#74482c"); for (let x = 0; x < 6; x++) R((x * 41 + y * 23) % 180, 199 + y * 9, 1, 9, "#74482c"); }
  disc(60, 236, 52, 12, "#e0603f"); disc(60, 236, 46, 9, "#ffe08f"); disc(60, 236, 40, 7, "#e0603f");
  R(wx - 4, wy - 4, ww + 8, wh + 8, "#fff6dc"); R(wx, wy, ww, wh, "#0b1533"); for (let i = 0; i < 28; i++) R(wx + 1 + sd(i * 3.1) * (ww - 3), wy + 2 + sd(i * 7.7) * 50, 1, 1, "#6f7fc4");
  for (let i = 0; i < 14; i++) { const a = 16 + sd(i * 4.4) * 32, w = Math.min(5, ww - i * 5); R(wx + i * 5, wy + wh - a, w, a, i % 2 ? "#1b2a5c" : "#22336e"); for (let j = 0; j < 6; j++) if (sd(i * 9.1 + j * 3.3 + Math.floor(T / 7 + i * .37)) > .5 && a > 7 + j * 6) R(wx + i * 5 + 2, wy + wh - a + 3 + j * 6, 2, 2, "#ffd35c"); }
  if (!still) { c.save(); c.beginPath(); c.rect(wx * S, wy * S, ww * S, wh * S); c.clip(); for (let i = 0; i < 3; i++) { const k = Math.floor(T / 2.6 + i / 3), q = (T / 2.6 + i / 3) % 1 * 2.2; burst(wx + 12 + sd(k * 5.3 + i) * 44, wy + 14 + sd(k * 8.1 + i) * 26, q, P[(k + i * 2) % 7], 13); } c.restore(); }
  const lift = io(up) * 48; R(wx, wy + 50, ww, 3, "#fff6dc"); R(wx + 33, wy, 2, 52, "#fff6dc"); if (up < 1) { c.globalAlpha = .16; R(wx, wy + 53 - lift, ww, 50, "#8fb4ff"); c.globalAlpha = 1; if (up < .1) R(wx + 33, wy + 53, 2, 50, "#fff6dc"); } R(wx, wy + 100 - lift, ww, 4, "#fff6dc"); R(wx + 28, wy + 98 - lift, 12, 2, "#d9a441"); R(wx - 7, wy + wh + 3, ww + 14, 5, "#fff6dc"); R(wx - 7, wy + wh + 8, ww + 14, 1, "#d9cfb4");
  const blow = io(up) * (still ? 2 : 3 + Math.sin(T * 14) * 1.5); for (let i = 0; i < 8; i++) { R(wx - 13 - blow * .4 + i * 1.6, wy - 6, 2, wh + 12, i % 2 ? "#e0603f" : "#ff7a58"); R(wx + ww + 1 + blow * .4 + i * 1.6, wy - 6, 2, wh + 12, i % 2 ? "#e0603f" : "#ff7a58"); } R(wx - 17, wy - 9, ww + 34, 3, "#d9a441");
  const CX = 38, CY = 58, h = now.getHours() % 12 + now.getMinutes() / 60, m = now.getMinutes() / 60; disc(CX, CY, 22, 22, "#17141d"); disc(CX, CY, 20, 20, "#fff6dc"); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, w = i % 3 ? 1 : 2; R(CX + Math.sin(a) * 17 - w / 2 + .5, CY - Math.cos(a) * 17 - w / 2 + .5, w, w, "#13204d"); } line(CX, CY, CX + Math.sin(h / 12 * 6.283) * 9, CY - Math.cos(h / 12 * 6.283) * 9, 2, "#13204d"); line(CX, CY, CX + Math.sin(m * 6.283) * 15, CY - Math.cos(m * 6.283) * 15, 1, "#13204d"); R(CX - 1, CY - 1, 3, 3, "#c92c12");
  noun(me, mix(14, 24, io(up * 1.6)), 138 + (up > 0 && up < 1 ? -Math.abs(Math.sin(up * 9)) * 2 : 0), 2);
}
/* st.at[i] is when window i opened, st.hit[i] is when it last played, both in T. st.next is who's up next */
export function outside(c, S, T, st, still) {
  const { R, line, noun, burst } = tools(c, S);
  for (let j = 0; j < 30; j++) R(0, j, GW, 1, j < 9 ? "#0f1b42" : j < 20 ? "#142252" : "#1a2b62"); for (let i = 0; i < 44; i++) R(sd(i * 3.1) * GW, sd(i * 7.7) * 26, 1, 1, i % 4 ? "#5566a8" : "#aebbf0");
  if (!still) for (const [i, t] of st.sky.entries()) burst(14 + sd(i * 5.3 + t) * 152, 6 + sd(i * 8.1 + t) * 12, (T - t) / 1.1, P[i % 7], 14);
  R(0, 27, GW, 235, "#6b2d3e"); for (let y = 0; y < 47; y++) { R(0, 30 + y * 5, GW, 1, "#5d2535"); for (let x = 0; x < 16; x++) R(x * 12 + (y % 2) * 6, 30 + y * 5, 1, 5, "#5d2535"); } R(0, 24, GW, 3, "#f2e2c4"); R(0, 27, GW, 1, "#b79d7a"); R(14, 18, 8, 6, "#5d2535"); R(13, 17, 10, 2, "#8a4a58"); R(156, 19, 7, 5, "#5d2535"); R(155, 18, 9, 2, "#8a4a58");
  const frame = (x, y, next) => { R(x - 2, y - 2, 42, 43, next ? "#ffb81f" : "#f2e2c4"); R(x - 2, y - 2, 42, 1, next ? "#ffd35c" : "#fff6dc"); }, sill = (x, y) => { R(x - 3, y + 40, 44, 3, "#fff6dc"); R(x - 3, y + 43, 44, 1, "#4d1e2c"); };
  WHO.forEach((w, i) => {
    const x = LEFT + COLS * w.c, y = TOP + ROWS * w.r, on = T >= st.at[i]; frame(x, y, on && st.next === i);
    if (!on) { R(x, y, 38, 40, "#18224b"); R(x, y + 19, 38, 2, "#c9b896"); R(x + 18, y, 2, 40, "#c9b896"); for (let j = 0; j < 9; j++) R(x + 3 + j, y + 14 - j, 2, 1, "#2c3a72"); return; }
    const age = T - st.hit[i], pop = still ? 1 : out((T - st.at[i] - .06) / .24), jump = !still && age < .2 && !w.you ? Math.sin(age / .2 * 3.1416) * 2.2 : 0, f = w.c > 1 ? 1 : 0; c.save(); c.beginPath(); c.rect(x * S, y * S, 38 * S, 40 * S); c.clip(); R(x, y, 38, 40, WALL[i]); R(x, y, 38, 3, "rgba(255,255,255,.35)");
    if (age < .5) { c.globalAlpha = .9 * (1 - age / .5); R(x, y, 38, 40, "#fffbe0"); c.globalAlpha = 1; } else if (st.next === i) { c.globalAlpha = .34 + (still ? 0 : .16 * Math.sin(T * 5)); R(x, y, 38, 40, "#fffbe0"); c.globalAlpha = 1; }
    noun(w.noun, x + 2, y + 8 + (1 - pop) * 30 - jump, 1, f);
    const px = f ? x + 1 : x + 29, py = y + 32 + (1 - pop) * 30, h = cl(1 - age / .09), ring = !still && age < .16 ? (age % .04 < .02 ? 1 : -1) : 0, q = POT[i];
    if (THIN.has(i)) { R(px + 2 + ring, py - 2, 5, 1, "#ffffff"); R(px + 2 + ring, py - 1, 5, 6, q); R(px + 3 + ring, py, 1, 4, "#ffffff"); R(px + 4 + ring, py + 5, 1, 2, "#ffffff"); R(px + 2 + ring, py + 7, 5, 1, "#ffffff"); } else { R(px + ring, py + 1, 8, 1, "#dfe6ee"); R(px + ring, py + 2, 8, 5, q); R(px + 1 + ring, py + 3, 1, 3, "rgba(255,255,255,.5)"); R(px - 1 + ring, py + 3, 1, 2, "#dfe6ee"); R(px + 8 + ring, py + 3, 1, 2, "#dfe6ee"); }
    const sx = px + (f ? 6 : 2), tip = mix(py - (st.next === i ? 9 : 7), py - 2, h); line(sx, tip, sx + (f ? 4 : -3), tip - 5, 1, "#8a5a2c"); R(sx, tip, 2, 2, "#c98a4a"); c.restore(); sill(x, y);
  });
  { const x = LEFT + COLS * ASLEEP.c, y = TOP + ROWS * ASLEEP.r, up = T < st.woke; frame(x, y); R(x, y, 38, 40, up ? "#ffe3a0" : "#27356e"); noun(ASLEEP.noun, x + 3, y + 8 + (still ? 0 : Math.sin(T * 2) * .5), 1); if (!up) { c.globalAlpha = .5; R(x, y, 38, 40, "#0b1533"); c.globalAlpha = 1; for (let i = 0; i < 2; i++) { const q = still ? .4 + i * .2 : (T * .4 + i / 2) % 1, zx = x + 29 + q * 5, zy = y + 13 - q * 8; c.globalAlpha = Math.sin(q * 3.1416); R(zx, zy, 4, 1, "#d9e4ff"); R(zx + 2, zy + 1, 1, 1, "#d9e4ff"); R(zx + 1, zy + 2, 1, 1, "#d9e4ff"); R(zx, zy + 3, 4, 1, "#d9e4ff"); c.globalAlpha = 1; } } sill(x, y); }
  /* the tune, going up between the windows */ if (!still) for (const [i, [who, t]] of st.notes.entries()) { const q = (T - t) / 1.5, w = WHO[who]; if (q <= 0 || q >= 1) continue; const x = (w.c < 3 ? COLS * w.c + 43 : COLS * w.c - 1) + Math.sin(q * 7 + i) * .8, y = TOP + ROWS * w.r + 12 - q * 52, col = P[(i + who) % 7]; c.globalAlpha = 1 - q * q; R(x + 2, y, 2, 10, col); R(x - 2, y + 8, 5, 4, col); R(x + 4, y + 1, 2, 2, col); R(x + 5, y + 3, 1, 3, col); c.globalAlpha = 1; }
  if (!still && T < st.party + 9) for (let i = 0; i < 70; i++) { const y = (T - st.party) * (34 + sd(i * 3.3) * 26) - sd(i * 9.7) * 90; if (y > 0 && y < GH) R(sd(i * 5.9) * GW + Math.sin(T * 3 + i) * 3, y, 2, 2, P[i % 7]); }
}
