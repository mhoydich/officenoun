/* the room. we're standing behind the picture, so all we can see is the back of it and whoever's come to look */
import { R, noun } from "../chairs/room.js";
import { OWL } from "./rules.js";
export const W = 1080, H = 1230, FLOOR = 690, INK = "#13204d", PAPER = "#fffaf0";
export const GAVEL = { body: "redpinkish", head: "gavel", glasses: "square blue" }, BIRD = { body: "slimegreen", head: "owl", glasses: "square yellow saturated" };
/* where a chair is. the front row's nearest us, and there's always room for somebody's feet */
export function spot(seat, { across, rows }) {
  const r = Math.floor((seat - 1) / across), q = (seat - 1) % across, far = rows > 1 ? r / (rows - 1) : 0, step = 284 / Math.max(2, rows - 1), z = Math.min(4.1 - 1.1 * far, (step - 6) / 32 * (rows > 3 ? 1.06 : 1), 1010 / across / 33), wide = Math.min(150 - 22 * far, 1030 / across - (10 * far) / across);
  return { x: 540 + (q - (across - 1) / 2) * wide, y: 636 - r * step, z, k: z / 4.1, wide };
}
export const order = (all) => Array.from({ length: all }, (_, i) => all - i);
function chair(c, x, y, k, hot) { const s = (v) => v * k, a = hot ? "#ffb81f" : "#a8322a", b = hot ? "#e39a10" : "#7d1f1a"; R(c, x - s(46), y - s(118), s(92), s(74), "#d9a441"); R(c, x - s(39), y - s(111), s(78), s(60), a); R(c, x - s(39), y - s(111), s(78), s(9), b); R(c, x - s(52), y - s(46), s(104), s(16), b); R(c, x - s(52), y - s(30), s(104), s(5), "#d9a441"); R(c, x - s(47), y - s(26), s(9), s(26), "#b5822c"); R(c, x + s(38), y - s(26), s(9), s(26), "#b5822c"); }
/* a paddle with your number on it */
function paddle(c, x, y, z, n) { const px = x + 17.5 * z, r = Math.min(27, 8.8 * z), cy = y - 31 * z - r; R(c, px - r * .13, cy, r * .26, 21 * z + r, "#b5822c"); c.fillStyle = "#b5822c"; c.beginPath(); c.arc(px, cy, r, 0, 7); c.fill(); c.fillStyle = PAPER; c.beginPath(); c.arc(px, cy, r * .84, 0, 7); c.fill(); c.fillStyle = INK; c.font = `700 ${Math.round(r * 1.08)}px Jost`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillText(String(n), px, cy + r * .37); }
function walls(c, open) {
  R(c, 0, 0, W, 330, "#1e5a4b"); for (let x = 0; x < W; x += 60) R(c, x, 0, 30, 330, "#1b5244"); R(c, 0, 0, W, 16, "#f3dfae"); R(c, 0, 16, W, 6, "#c9a85f");
  R(c, 0, 196, W, 10, "#5a3420"); R(c, 0, 206, W, 130, "#6f4228"); for (let x = 20; x < W; x += 116) { R(c, x, 222, 92, 96, "#5f3722"); R(c, x + 8, 230, 76, 80, "#774a2f"); }
  /* the doors, and whoever's late */
  R(c, 420, 62, 240, 276, "#f3dfae"); R(c, 432, 74, 216, 264, open > 0 ? "#ffe7a6" : "#4a2a1a"); for (const q of [0, 1]) { const w = 106 * (1 - open * .74), x = q ? 648 - w : 432; R(c, x, 74, w, 264, "#8a5232"); R(c, x + w * .12, 92, w * .76, 96, "#a8683f"); R(c, x + w * .12, 206, w * .76, 112, "#a8683f"); R(c, q ? x + w * .08 : x + w * .84, 190, Math.max(3, w * .08), 22, "#d9a441"); }
  for (const x of [232, 848]) { c.fillStyle = "#ffe7a622"; for (const r of [96, 66, 40]) { c.beginPath(); c.arc(x, 104, r, 0, 7); c.fill(); } R(c, x - 6, 112, 12, 40, "#d9a441"); R(c, x - 26, 76, 52, 38, "#ffe7a6"); R(c, x - 20, 70, 40, 8, "#fff6d6"); R(c, x - 16, 148, 32, 8, "#d9a441"); }
  R(c, 0, 336, W, FLOOR - 336, "#b9824a"); for (let y = 366; y < FLOOR; y += 44) R(c, 0, y, W, 4, "#a9743f"); R(c, 0, 336, W, 10, "#00000022");
}
function back(c, a) {
  const x = 404, y = 894, w = 640, h = 292; for (const q of [x + 70, x + w - 106]) { R(c, q, y - 26, 36, h + 62, "#5a3420"); R(c, q + 6, y - 26, 8, h + 62, "#7a4a2c"); } R(c, x - 18, y + h - 4, w + 36, 24, "#7a4a2c"); R(c, x - 18, y + h + 14, w + 36, 8, "#5a3420");
  R(c, x, y, w, h, "#4a2a1a"); R(c, x + 10, y + 10, w - 20, h - 20, "#c99a5e"); R(c, x + 50, y + 50, w - 100, h - 100, "#eadcbd"); for (let i = x + 50; i < x + w - 50; i += 8) R(c, i, y + 50, 2, h - 100, "#dccba6"); for (let j = y + 50; j < y + h - 50; j += 8) R(c, x + 50, j, w - 100, 2, "#dccba6");
  for (const [p, q] of [[x + 10, y + 10], [x + w - 50, y + 10], [x + 10, y + h - 50], [x + w - 50, y + h - 50]]) { R(c, p + 18, q + 18, 5, 5, "#6b4526"); R(c, p + 28, q + 10, 5, 5, "#6b4526"); } R(c, x + 10, y + 48, w - 20, 3, "#a87a42"); R(c, x + 48, y + 10, 3, h - 20, "#a87a42"); R(c, x + w - 51, y + 10, 3, h - 20, "#a87a42"); R(c, x + 10, y + h - 51, w - 20, 3, "#a87a42");
  const lx = x + 74, lw = w - 148, ly = y + 64, lh = h - 128; R(c, lx + 5, ly + 6, lw, lh, "#0000002b"); R(c, lx, ly, lw, lh, PAPER); R(c, lx, ly, lw, 8, "#c92c12"); c.textAlign = "center"; c.fillStyle = INK; if (!a) { c.font = "700 44px Jost"; c.fillText("one moment", x + w / 2, ly + lh / 2 + 18); return; }
  let z = 46, L; const fit = (s, px, n) => { c.font = `700 ${px}px Jost`; const out = [""]; for (const q of s.split(" ")) { const t = out.at(-1) ? `${out.at(-1)} ${q}` : q; if (c.measureText(t).width > lw - 36 && out.at(-1)) out.push(q); else out[out.length - 1] = t; } return out.length <= n && out.every((v) => c.measureText(v).width <= lw - 30) ? out : null; };
  for (; z > 20; z -= 2) { L = fit(a.name, z, z > 42 ? 1 : 2); if (L) break; } if (!L) { L = [a.name]; c.font = "700 22px Jost"; } const top = ly + 8 + (lh - 8) / 2 - ((L.length - 1) * z * 1.05) / 2 - 8; L.forEach((s, i) => c.fillText(s, x + w / 2, top + i * z * 1.05, lw - 24)); c.font = "500 33px Jost"; c.fillText(`by ${a.by}`, x + w / 2, top + (L.length - 1) * z * 1.05 + 46, lw - 24);
}
/* he talks a sentence to a line, if it'll go */
function bubble(c, s, x, y, z = 52, most = 640) { c.font = `700 ${z}px Jost`; const L = []; for (const q of s.match(/[^.?…]+[.?…]+|[^.?…]+$/g).map((v) => v.trim())) { let t = ""; for (const w of q.split(" ")) { if (t && c.measureText(`${t} ${w}`).width > most) { L.push(t); t = w; } else t = t ? `${t} ${w}` : w; } L.push(t); } if (L.length > 1 && c.measureText(L.join(" ")).width <= most) L.splice(0, L.length, L.join(" ")); const w = Math.ceil(Math.max(...L.map((v) => c.measureText(v).width))) + 48, h = 26 + L.length * z * 1.06; R(c, x - 7, y - 7, w + 14, h + 14, INK); R(c, x - 34, y + 50, 34, 34, INK); R(c, x, y, w, h, PAPER); R(c, x - 27, y + 57, 30, 20, PAPER); c.fillStyle = INK; c.textAlign = "left"; c.textBaseline = "alphabetic"; L.forEach((v, i) => c.fillText(v, x + 24, y + z * .94 + 8 + i * z * 1.06)); }
/* everything at once. s is who's where: { plan, map, mine, who, up, hop, open, knock, talk, auction } */
export function scene(c, s) {
  walls(c, s.open || 0); const p = s.plan; for (const seat of order(p.all)) { const q = spot(seat, p), mine = seat === s.mine, w = seat === OWL ? BIRD : mine ? s.who : s.map.get(seat), dy = (mine ? s.hop || 0 : 0) + (seat === OWL ? s.bird || 0 : 0); chair(c, q.x, q.y, q.k, mine); if (w) { noun(c, w, q.x, q.y - 28 * q.k - dy, q.z, false); if (mine && s.up) paddle(c, q.x, q.y - 28 * q.k - dy, q.z, seat); } }
  R(c, 0, FLOOR, W, 18, "#5a3420"); R(c, 0, FLOOR + 18, W, H, "#8f5c2a"); for (let y = FLOOR + 62; y < H; y += 62) R(c, 0, y, W, 5, "#7f5023"); R(c, 0, FLOOR + 18, W, 8, "#00000026");
  R(c, 52, 1018, 268, 180, "#5a3420"); R(c, 40, 1004, 292, 22, "#7a4a2c"); R(c, 76, 1048, 220, 122, "#6b4028"); R(c, 88, 1060, 196, 98, "#7d4d31"); R(c, 34, 1198, 304, 16, "#4a2a1a"); R(c, 276, 964, 26, 40, "#cdeee2"); R(c, 276, 976, 26, 28, "#9fd8e8");
  noun(c, GAVEL, 166, 1006 + (s.knock || 0), 8.6, false); if (s.knock > 6) { c.strokeStyle = "#ffe7a6"; c.lineWidth = 7; for (const a of [-.9, -.35, .2]) { c.beginPath(); c.moveTo(166 + Math.cos(a) * 168, 850 + Math.sin(a) * 120); c.lineTo(166 + Math.cos(a) * 200, 850 + Math.sin(a) * 146); c.stroke(); } }
  bubble(c, s.talk, 352, 722); back(c, s.auction);
}
