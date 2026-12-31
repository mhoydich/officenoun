/* one piece of confetti, coming down on a street he's only just swept. T is seconds, and it goes round every ten */
/* one grid for the whole street: 180 by 225 squares, six pixels each */
import { grid } from "../returns/art.js";
const GW = 180, GH = 225, S = 6, P = ["#ffb81f", "#ff5f3f", "#79d3bd", "#ff9fb0", "#8fb4ff", "#ffeecb", "#b79bff"];
export const sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, cl = (k) => Math.min(1, Math.max(0, k)), out = (k) => 1 - (1 - cl(k)) ** 3, mix = (a, b, k) => a + (b - a) * cl(k), io = (k) => { k = cl(k); return k * k * (3 - 2 * k); };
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

export const LAST = 10;
const HITS = { big: 2.3, off: 4.7, land: 6.4, say: 6.9, go: 8.0, sweep: 8.6 };
const H = HITS, FLOOR = 203, A = "#ffb81f", B = "#ff5f3f";
/* where the piece is, how big it is and which way it's turned */
function piece(T) {
  if (T < H.big) { const k = cl(T / H.big), e = io(k); return { x: 90 + Math.sin(T * 3.1) * 22 * (1 - e), y: mix(-14, 92, e), s: mix(9, 104, e * e), turn: Math.cos((1 - k) * 9.42), tilt: Math.sin(T * 2.6) * 9 * (1 - e) }; }
  if (T < H.off) { const q = T - H.big; return { x: 90, y: 92 + Math.sin(q * 2.2) * 2, s: 104, turn: 1, tilt: 0 }; }
  if (T < H.land) { const k = cl((T - H.off) / (H.land - H.off)), e = io(k); return { x: mix(90, 58, e) + Math.sin(k * 9) * 15 * (1 - k), y: mix(92, FLOOR + 6, e), s: mix(104, 8, 1 - (1 - e) ** 2), turn: Math.cos(k * 15.7), tilt: Math.sin(k * 11) * 9 * (1 - k) }; }
  const out2 = Math.max(0, T - H.sweep - .28); return { x: 58 - out2 * 88, y: FLOOR + 6 - Math.abs(Math.sin(out2 * 11)) * 5 * (out2 > 0), s: 8, turn: -1, tilt: 0, flat: true };
}
export function draw(c, T = 3.2, name = "") {
  const k = kit(c), { R, disc, him } = k;
  /* the street, about ten past twelve, and he's only just finished it */
  for (let y = 0; y < 190; y++) R(0, y, GW, 1, y < 60 ? "#0b1533" : y < 110 ? "#101c42" : y < 150 ? "#13204d" : "#172553"); for (let i = 0; i < 70; i++) R(sd(i * 3.3) * GW, sd(i * 8.1) * 120, 1, 1, sd(i * 5 + Math.floor(T * 1.6 + i)) > .85 ? "#ffeecb" : "#3a4c86");
  for (let i = 0; i < 15; i++) { const h = 26 + Math.round(sd(i * 6.1) * 44), x = i * 12; R(x, 190 - h, 12, h, i % 2 ? "#1b2a5e" : "#182654"); for (let a = 0; a < 3; a++) for (let b = 0; b < h / 9 - 1; b++) if (sd(i * 9 + a * 3 + b * 5) > .68) R(x + 2 + a * 3, 190 - h + 4 + b * 9, 2, 3, "#ffb81f"); }
  R(0, 186, GW, 39, "#46548a"); R(0, 186, GW, 2, "#6a7ab8"); for (let x = 0; x < GW; x += 30) R(x, 188, 1, 37, "#3a4778"); for (let i = 0; i < 120; i++) R(sd(i * 2.7) * GW, 190 + sd(i * 9.1) * 34, 2, 1, i % 2 ? "#3f4c80" : "#4f5e97");
  for (let y = 96; y < 214; y++) { const w = 6 + (y - 96) * .42; for (let x = Math.round(28 - w); x < 28 + w; x++) if (sd(x * 3 + y * 7) < .28) R(x, y, 1, 1, "#ffd27a1f"); } R(27, 88, 3, 100, "#0a1024"); R(20, 84, 17, 4, "#0a1024"); R(22, 88, 13, 6, "#ffe9a8"); disc(28, 210, 40, 6, "#ffd27a22");
  /* him. he sees it before it lands */
  const go = io((T - H.go) / .6), back = io((T - 9.15) / .7), x = mix(mix(136, 70, go), 136, back), step = (go > 0 && go < 1) || (back > 0 && back < 1), swing = T > H.sweep && T < H.sweep + .5 ? Math.sin((T - H.sweep) * 12.6) : 0;
  R(x + 4, FLOOR + 1, 28, 2, "#2f3b6a"); him(x, FLOOR - (step ? Math.round(Math.abs(Math.sin(T * 16)) * 2) : 0), swing, back < .5 || T > 9.86, false);
  /* the piece */
  const p = piece(T), w = Math.max(1, Math.abs(p.turn) * p.s), h = p.flat ? 3 : p.s, col = p.turn >= 0 ? A : B; if (p.s <= 0 || p.x < -10) return; c.save(); c.translate(p.x * 6, p.y * 6); c.rotate(p.tilt * Math.PI / 180);
  if (p.flat) { c.fillStyle = "#2f3b6a"; c.fillRect(-w * 3, 6, w * 6, 6); } c.fillStyle = col; c.fillRect(Math.round(-w / 2) * 6, Math.round(-h / 2) * 6, Math.round(w) * 6, Math.round(h) * 6); if (!p.flat && w > 5) { c.fillStyle = "#ffffff38"; c.fillRect(Math.round(-w / 2) * 6, Math.round(-h / 2) * 6, Math.round(w) * 6, 6); c.fillStyle = "#00000022"; c.fillRect(Math.round(-w / 2) * 6, Math.round(h / 2) * 6 - 6, Math.round(w) * 6, 6); }
  if (p.turn > .12 && p.s > 20) { c.scale(p.turn, 1); const z = p.s * 6 / 624; c.scale(z, z); c.fillStyle = "#13204d"; c.textAlign = "center"; c.textBaseline = "alphabetic"; const row = (t, y, px) => { c.font = `700 ${px}px Jost`; const w = c.measureText(t).width; if (w > 560) c.font = `700 ${Math.floor(px * 560 / w)}px Jost`; c.fillText(t, 0, y); };
    if (name) { row(name, -122, 150); row("you’re", -26, 88); row("one in", 88, 116); row("a billion", 212, 138); } else { row("one", -112, 176); row("in a", 4, 98); row("billion", 168, 176); } }
  c.restore();
}
export function words(c, T = 3.2, from = "") { const { say, tag } = kit(c); if (T > H.say && T < 9.1) say("i just did this bit.", 1020, 800, "r", (T - H.say) / .12, 60); if (from) { c.font = "500 40px Jost"; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = "#8fb4ff"; c.fillText(`from ${from}`, 54, 78); } else tag(54, "#8fb4ff"); }
