import { grid } from "../returns/art.js";
/* the front of a shop called 2026, 180 by 225 squares, six pixels each */

const GW = 180, GH = 225, S = 6, P = ["#ffb81f", "#ff5f3f", "#79d3bd", "#ff9fb0", "#8fb4ff", "#ffeecb", "#b79bff"];
export const sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, cl = (k) => Math.min(1, Math.max(0, k)), out = (k) => 1 - (1 - cl(k)) ** 3, mix = (a, b, k) => a + (b - a) * cl(k), io = (k) => { k = cl(k); return k * k * (3 - 2 * k); };
const HIM = [];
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

export function shop(c, { mode = "open", T = 3, people = [], left = 0 } = {}) {
  const k = kit(c), { R, noun, disc, burst, text } = k, lit = mode !== "shut";
  /* the sky, and what's left of the year in it */
  for (let y = 0; y < 96; y++) R(0, y, GW, 1, y < 34 ? "#0b1533" : y < 66 ? "#101c42" : "#13204d"); for (let i = 0; i < 60; i++) R(sd(i * 3.3) * GW, sd(i * 8.1) * 60, 1, 1, sd(i * 5 + Math.floor(T * 1.6 + i)) > .85 ? "#ffeecb" : "#3a4c86");
  for (let i = 0; i < 15; i++) { const h = 14 + Math.round(sd(i * 6.1) * 30), x = i * 12; R(x, 96 - h, 12, h, i % 2 ? "#1a2857" : "#16234d"); for (let b = 0; b < h / 8 - 1; b++) if (sd(i * 9 + b * 5) > .55) R(x + 3 + (b % 2) * 4, 96 - h + 4 + b * 8, 2, 2, "#8a6a2a"); }
  if (mode === "still") for (const [x, y, r, col, at] of [[24, 34, 11, "#ffb81f", 0], [156, 28, 13, "#ff9fb0", 1.1], [136, 50, 8, "#79d3bd", 2.2], [42, 56, 8, "#8fb4ff", 3.1]]) { const q = (T + at) % 4.4 / 1.6; if (q < 1.25) burst(x, y, r, col, Math.min(1, q), at); }
  R(0, 90, 10, 104, "#131f47"); R(170, 90, 10, 104, "#131f47"); for (let i = 0; i < 9; i++) { R(3, 98 + i * 11, 3, 4, i % 3 ? "#1b2a5e" : "#8a6a2a"); R(174, 102 + i * 11, 3, 4, i % 4 ? "#1b2a5e" : "#8a6a2a"); }
  /* the shop */ const W1 = lit ? "#24453f" : "#182f2b"; R(10, 62, 160, 132, W1); R(10, 62, 160, 3, lit ? "#36655c" : "#21403a"); R(14, 68, 152, 25, lit ? "#17302b" : "#10221f"); for (let x = 16; x < 166; x += 6) { const on = lit && sd(x + Math.floor(T * 3)) > .06; for (const y of [69, 91]) R(x, y, 1, 1, on ? "#ffe9a8" : "#4a5a4a"); }
  c.font = "700 118px Jost"; text("2026", 540, 527, 118, lit ? "#ffb81f" : "#4a5a4a", "center");
  /* the window */ R(18, 98, 88, 78, lit ? "#0f2320" : "#0c1a18"); R(20, 100, 84, 74, lit ? "#ffd58a" : "#13222a"); if (lit) { for (let y = 100; y < 174; y++) if (y % 3 === 0) R(20, y, 84, 1, "#ffce7a"); for (let y = 100; y < 130; y++) for (let x = 20; x < 104; x++) if (sd(x * 3 + y * 7) < .1) R(x, y, 1, 1, "#fff1c4"); }
  /* a shelf with what people have left, and a kettle */ R(24, 118, 76, 2, lit ? "#8a5a34" : "#1d2c30"); const jar = ["#c92c12", "#33488f", "#79d3bd", "#ff9fb0", "#b79bff", "#ff5f3f", "#8fb4ff", "#2f7f6d"]; for (let i = 0; i < 9; i++) { const h = 6 + Math.floor(sd(i * 4.7) * 6); R(26 + i * 7, 118 - h, 5, h, lit ? jar[i % 8] : "#1a282e"); if (lit) R(26 + i * 7, 118 - h, 5, 1, "#ffffff55"); }
  if (lit) for (let i = 0; i < Math.min(2, left); i++) { const x = 89 + i * 6; R(x, 108, 5, 10, i ? "#b79bff" : "#ffb81f"); R(x, 108, 5, 1, "#ffffff77"); R(x + 1, 112, 3, 3, "#fbf8f0"); }
  if (lit) for (const x of [40, 83]) { R(x, 100, 1, 4, "#4a2c1c"); disc(x, 106, 5, 2, "#fff6d8"); }
  const S = [[24, 0], [68, 1]]; people.slice(0, 2).forEach((g, i) => noun(g, S[i][0], 136, S[i][1])); R(20, 168, 84, 6, lit ? "#b9772f" : "#13222a"); if (lit) R(20, 168, 84, 1, "#d99a4e"); R(60, 98, 3, 78, W1); if (lit) for (let i = 0; i < 26; i++) R(20 + i * 3.2, 174 + (i % 2), 3, 1, "#ffd58a55");
  /* the door, held open */ R(114, 98, 46, 98, lit ? "#0f2320" : "#0c1a18"); R(117, 101, 40, 95, lit ? "#ffe2a6" : "#13222a"); if (lit) { R(117, 150, 40, 46, "#f3c777"); for (let y = 101; y < 196; y += 4) R(117, y, 40, 1, "#ffdb94"); R(153, 99, 7, 97, "#c92c12"); R(153, 99, 2, 97, "#e5391d"); R(154, 144, 3, 5, "#ffd27a"); } else { R(117, 101, 40, 95, "#7a1f10"); R(120, 105, 34, 44, "#13222a"); R(150, 154, 4, 5, "#c9a24a"); R(120, 158, 34, 32, "#6b1a0d"); }
  /* the street and the light on it */ R(0, 194, GW, 31, "#3b467c"); R(0, 194, GW, 2, "#5a68a6"); for (let i = 0; i < 90; i++) R(sd(i * 2.7) * GW, 197 + sd(i * 9.1) * 27, 2, 1, i % 2 ? "#343f72" : "#445089"); if (lit) for (let y = 196; y < 225; y++) { const w = 20 + (y - 196) * 1.1; for (let x = Math.round(137 - w); x < 137 + w; x++) if (sd(x * 3 + y * 7) < .42) R(x, y, 1, 1, "#ffd58a40"); for (let x = 16; x < 108; x++) if (sd(x * 5 + y * 3) < .3) R(x, y, 1, 1, "#ffd58a26"); }
  R(114, 194, 46, 3, lit ? "#8fa0dc" : "#4a5890");
  /* the board on the sidewalk, with the hours on */ if (lit) { R(50, 221, 56, 3, "#2c3566"); R(50, 171, 3, 51, "#5d3a21"); R(101, 171, 3, 51, "#5d3a21"); R(49, 169, 56, 47, "#7a4a2a"); R(52, 172, 50, 41, "#17241f"); text("open till", 462, 1090, 46, "#ffeecb", "center"); c.globalAlpha = .5; text("12:00", 462, 1160, 62, "#ffeecb", "center"); c.globalAlpha = 1; c.strokeStyle = "#ff5f3f"; c.lineWidth = 9; c.beginPath(); c.moveTo(376, 1154); c.lineTo(550, 1126); c.stroke(); c.save(); c.translate(462, 1254); c.rotate(-.05); text("12:15", 0, 0, 98, "#ffb81f", "center"); c.restore(); }
  else { R(124, 112, 26, 15, "#17121a"); R(125, 113, 24, 13, "#fbf8f0"); text("closed", 822, 740, 40, "#13204d", "center"); }
}

const G = (body, head, glasses) => grid({ body, head, glasses });
export const CAST = () => ({ lock: G("gold", "lock", "square red"), late: G("bluegrey", "watch", "square blue"), in: [G("red", "mug", "square blue"), G("purple", "couch", "square yellow saturated"), G("green", "dog", "square red"), G("teal", "owl", "square red"), G("orange", "pencil tip", "square blue"), G("peachy a", "moon", "square black")] });
export const SAYS = { open: "no rush.", still: "take your time.", shut: "goodnight." };
export function paint(c, { mode, T, cast, here = 0, left = 0, calm = false }) {
  const { R, noun, say } = kit(c), n = Math.max(1, Math.min(2, here)); c.clearRect(0, 0, 1080, 1350); shop(c, { mode, T, people: mode === "shut" ? [] : cast.in.slice(0, n), left });
  const step = calm ? 0 : Math.round(Math.abs(Math.sin(T * 1.1)) * .8);
  if (mode === "shut") { R(121, 210, 28, 2, "#2c3566"); noun(cast.lock, 119, 179); } else { R(121, 210, 28, 2, "#2c3566"); noun(cast.lock, 119, 179 - step); }
  /* somebody late, coming up the street and going in */
  if (mode !== "shut" && !calm) { const q = T % 26, x = -34 + q * 9; if (q < 16.6) { R(x + 2, 219, 26, 2, "#2c3566"); noun(cast.late, x, 188 - Math.round(Math.abs(Math.sin(q * 9)) * 2)); } } else if (mode !== "shut") { R(12, 219, 28, 2, "#2c3566"); noun(cast.late, 12, 188); }
  say(SAYS[mode], 1030, 236, "r", 1, 78);
}
