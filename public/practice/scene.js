/* the front desk, the first morning back. i is who's signing, slide goes from 1 to 0 as the line moves up, hop is the one who's just been let in */
import { grid } from "/returns/art.js";
import { DESK, ROWS } from "./rows.js";
export const GW = 168, GH = 78, S = 8;
const sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, BELL = grid(DESK), WHO = new Map(ROWS.map((r) => [r.id, r.noun && grid(r.noun)])), FLOOR = 62, AT = (k) => 58 + k * 36;
export function draw(c, { rows = ROWS, i = 0, slide = 0, T = 0, hop = 0, ring = 0, says = true, done = false } = {}) {
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x) * S, Math.round(y) * S, Math.round(w) * S, Math.round(h) * S); }, put = (g, x, y, f) => g.forEach((r, a) => r.forEach((q, b) => { if (q) R(x + (f ? 31 - b : b), y + a, 1, 1, q); }));
  R(0, 0, GW, GH, "#f7dfae"); for (let x = 0; x < GW; x += 14) R(x, 0, 1, FLOOR, "#f2d596"); R(0, 44, GW, FLOOR - 44, "#33488f"); R(0, 43, GW, 2, "#fff6dc"); for (let x = 4; x < GW; x += 20) { R(x, 48, 16, 11, "#2b3d7c"); R(x, 48, 16, 1, "#4a61ad"); }
  /* the floor, and a bit of last week's still on it */ for (let y = FLOOR; y < GH; y += 4) for (let x = 0; x < GW; x += 8) R(x, y, 8, 4, (x / 8 + (y - FLOOR) / 4) % 2 ? "#fff1cf" : "#c9543a"); R(0, FLOOR, GW, 1, "#13204d"); for (let n = 0; n < 16; n++) R(4 + sd(n * 3.3) * 160, FLOOR + 2 + sd(n * 7.1) * 12, 2, 1, ["#ffb81f", "#79d3bd", "#ff9fb0", "#8fb4ff"][n % 4]);
  /* a door with the morning in it */ R(141, 8, 22, 54, "#13204d"); R(143, 10, 18, 52, "#bfe6f5"); R(143, 40, 18, 22, "#a7d5ea"); for (let n = 0; n < 5; n++) { const h = 9 + sd(n * 5.7) * 16; R(143 + n * 4 - (n > 3 ? 1 : 0), 62 - h, n > 3 ? 3 : 4, h, n % 2 ? "#7fa9d4" : "#92b9de"); } R(151, 10, 2, 52, "#13204d"); R(148, 36, 2, 5, "#ffb81f"); R(154, 36, 2, 5, "#ffb81f");
  /* the day it is */ R(9, 4, 21, 25, "#fffaf0"); R(9, 4, 21, 7, "#c92c12"); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#fffaf0"; c.font = `700 ${5.4 * S}px Jost`; c.fillText("jan", 19.5 * S, 9.4 * S); c.fillStyle = "#13204d"; c.font = `700 ${16 * S}px Jost`; c.fillText("4", 19.5 * S, 26 * S);
  /* the stand with the sheet on it */ R(44, 44, 3, 20, "#8a5a30"); R(38, 64, 15, 2, "#6e4523"); R(36, 39, 19, 3, "#8a5a30"); R(36, 42, 19, 2, "#6e4523"); R(39, 37, 13, 2, "#fffaf0"); R(50, 33, 1, 5, "#13204d");
  const dy = ring > 0 ? Math.round(Math.sin(ring * 30) * 1) : 0; put(BELL, 3 + dy, FLOOR - 26, 0);
  if (!done) for (let k = 2; k >= 0; k--) { const g = rows[i + k] && WHO.get(rows[i + k].id); if (!g) continue; const x = AT(k) + slide * 36; if (x + 32 > GW) continue; put(g, x, FLOOR - 26 + (k ? 0 : -Math.round(hop * 4)), 1); }
  const bub = (s, x, y, tail) => { const z = 6.3 * S; c.font = `700 ${z}px Jost`; c.textAlign = "left"; const w = Math.ceil(c.measureText(s).width) + 4 * S, h = 10 * S, X = Math.min(x * S, GW * S - w - S); c.fillStyle = "#13204d"; c.fillRect(X - S, y * S - h, w + 2 * S, h); c.fillRect(X, y * S - h - S, w, h + 2 * S); c.fillRect(tail * S, y * S + S, 3 * S, 2 * S); c.fillRect(tail * S + S, y * S + 3 * S, S, S); c.fillStyle = "#fffaf0"; c.fillText(s, X + 2 * S, y * S - h / 2 + z * .34); };
  if (says && !slide && !done && rows[i] && rows[i].says) bub(rows[i].says, 58, 31, 70);
  if (done) bub("that’s everybody.", 34, 31, 36); else if (says && !slide && rows[i] && rows[i].id === "you") bub("and you.", 34, 31, 36);
}
