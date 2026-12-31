/* the ballpark. the scoreboard shows how long's left, for real */
import { grid } from "/returns/art.js";
export const W = 152, H = 86;
const P = ["#ffb81f", "#ff5f3f", "#79d3bd", "#ff9fb0", "#8fb4ff", "#ffeecb", "#b79bff"], sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const F = { 0: "111101101101111", 1: "010110010010111", 2: "111001111100111", 3: "111001111001111", 4: "101101111001001", 5: "111100111001111", 6: "111100111101111", 7: "111001001001001", 8: "111101111101111", 9: "111101111001111", ":": "000010000010000" };
export function park(x, time) {
  const R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), w, h); };
  /* a ballpark at night */ R(0, 0, W, H, "#10183d"); for (let b = 0; b < 52; b++) for (let a = 0; a < W; a++) { const d = Math.min(Math.hypot((a - 16) / 34, (b - 4) / 30), Math.hypot((a - 137) / 34, (b - 4) / 30)); if (d < 1 && (a + b) % 2 === 0 && sd(a * 7 + b * 131) < (1 - d) * .8) R(a, b, 1, 1, "#26357a"); }
for (const a of [10, 131]) { R(a + 5, 10, 2, 44, "#070b22"); R(a, 2, 13, 8, "#070b22"); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) R(a + 1 + i * 3, 3 + j * 4, 2, 2, "#fff8dc"); }
/* the stands, and everybody in them */ for (let j = 0; j < 7; j++) for (let i = 0; i < W; i += 2) { const k = sd(i * 3.3 + j * 17); R(i, 37 + j * 2, 2, 2, k > .82 ? P[Math.floor(k * 700) % 7] : j % 2 ? "#1c2450" : "#222b5e"); } R(0, 51, W, 5, "#1f5b3f"); R(0, 51, W, 1, "#2f7f59"); R(0, 56, W, 30, "#2c7a45"); for (let a = 0; a < W; a += 14) R(a, 56, 7, 30, "#318650"); for (let b = 66; b < H; b++) { const h = Math.round(46 * Math.sqrt(Math.max(0, 1 - ((86 - b) / 20) ** 2))); R(52 - h, b, h * 2, 1, "#b77b4a"); } for (let i = 0; i < 90; i++) R(52 + (sd(i) - .5) * 80, 71 + sd(i + 9) * 15, 1, 1, i % 2 ? "#a46b3d" : "#c98f5c"); R(66, 79, 9, 2, "#fff8ea"); R(67, 81, 7, 1, "#fff8ea");
score(x, time);
/* him, at the plate, with what he had on him */ const g = grid({ body: "blue sky", head: "trashcan", glasses: "square yellow saturated" }), ox = 28, oy = 48; const line = (x0, y0, x1, y1, a, b) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const p = Math.round(x0 + (x1 - x0) * i / n), q = Math.round(y0 + (y1 - y0) * i / n); R(p, q, 1, 2, a); R(p, q + 1, 1, 1, b); } };
g.forEach((r, j) => r.forEach((c, i) => { if (c) R(ox + i, oy + j - 0, 1, 1, c); })); 
/* the broom's come all the way round */ line(52, 70, 84, 58, "#c98a4a", "#965e30"); for (let i = 0; i < 10; i++) { R(84 + Math.round(i * .36), 52 + i, 2, 1, "#c92c12"); for (let k = 0; k < 5; k++) R(86 + Math.round(i * .36) + k, 52 + i, 1, 1, (i + k) % 3 ? "#ffeecb" : "#d6aa60"); } x.globalAlpha = .35; for (let q = 0; q < 26; q++) { const a = .1 + q * .055; for (let k = 0; k < 3; k++) R(52 + Math.cos(a) * (35 + k * 2), 70 + Math.sin(a) * (18 + k), 1, 1, "#fff8ea"); } x.globalAlpha = 1;
/* what he hit */ for (let i = 0; i < 230; i++) { const a = -.95 + sd(i + 40) * 1.15, r = 5 + Math.pow(sd(i + 300), .7) * 66, p = 93 + Math.cos(a) * r, q = 55 + Math.sin(a) * r * .8; if (q < 80) R(p, q, 1 + (i % 3 === 0), 1 + (i % 5 === 0), P[i % 7]); }
}
/* only the scoreboard, so the clock can run without drawing the whole park again */
export function score(x, time) {
  const R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); }; R(86, 6, 40, 22, "#070b22"); R(87, 7, 38, 20, "#0d1c14");
  [...String(time).padStart(5, "0").slice(-5)].forEach((ch, i) => { const f = F[ch] || F[0]; for (let k = 0; k < 15; k++) if (f[k] === "1") R(90 + i * 7 + (k % 3) * 2 - (i > 2 ? 2 : 0), 11 + ((k / 3) | 0) * 2, 2, 2, "#ffb81f"); });
}
