/* eleven across, and a stage. everybody faces us, so everybody's whole */
import { grid } from "/returns/art.js";
import { ACROSS } from "./rules.js";
const G = new Map(), N = (l) => { const k = `${l.head}|${l.body}|${l.glasses}`; if (!G.has(k)) G.set(k, grid({ head: l.head, body: l.body, glasses: l.glasses })); return G.get(k); };
export const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export const noun = (c, l, cx, y, z, left) => N(l).forEach((r, j) => r.forEach((v, i) => { if (v) { c.fillStyle = v; const q = left ? 31 - i : i, X = Math.round(cx + (q - 16) * z), Y = Math.round(y + (j - 32) * z); c.fillRect(X, Y, Math.round(cx + (q - 15) * z) - X, Math.round(y + (j - 31) * z) - Y); } }));
export const MUG = { body: "orange", head: "mug", glasses: "square black" }, TOP = 436, DEEP = 576;
/* where a chair is, when there are so many rows. y's the floor it stands on */
export function spot(seat, rows = 6) { const k = Math.min(1, 6 / rows), r = Math.floor((seat - 1) / ACROSS), q = (seat - 1) % ACROSS, pitch = DEEP / rows; return { x: 540 + (q - 5) * 92, y: TOP - 96 + 96 * Math.min(1, k + .15) + r * pitch, z: 2.6 * Math.min(1, pitch / 96), k: Math.min(1, pitch / 96) }; }
export function chair(c, x, y, k, hot) { const s = (v) => v * k; R(c, x - s(26), y - s(74), s(52), s(40), hot ? "#e39a10" : "#26387a"); R(c, x - s(22), y - s(70), s(44), s(30), hot ? "#ffb81f" : "#33488f"); R(c, x - s(30), y - s(30), s(60), s(9), hot ? "#e39a10" : "#26387a"); R(c, x - s(27), y - s(21), s(6), s(21), "#5b6688"); R(c, x + s(21), y - s(21), s(6), s(21), "#5b6688"); }
export const sit = (c, w, x, y, z, k) => noun(c, w, x, y - 30 * k, z, false);
/* the room with nobody in it. oy is how far down the top of it is */
export function room(c, oy, H) { R(c, 0, 0, 1080, H, "#ffeecb"); for (let x = 0; x < 1080; x += 72) R(c, x, 0, 36, H, "#fbe7bf"); R(c, 0, oy + 364, 1080, 14, "#fffaf0"); R(c, 0, oy + 378, 1080, H, "#e6bd84"); for (let y = oy + 418; y < oy + 940; y += 48) R(c, 0, y, 1080, 4, "#dbae71"); }
export function stage(c, oy, H) { R(c, 0, oy + 944, 1080, 16, "#8f5c2a"); R(c, 0, oy + 960, 1080, H, "#b87a3c"); for (let y = oy + 1006; y < oy + 1700; y += 62) R(c, 0, y, 1080, 5, "#a86d38"); }
export function mic(c, x, y) { R(c, x - 5, y - 250, 10, 250, "#13204d"); R(c, x - 44, y - 8, 88, 12, "#13204d"); R(c, x - 36, y - 262, 36, 10, "#13204d"); R(c, x - 58, y - 284, 34, 46, "#33488f"); R(c, x - 58, y - 270, 34, 6, "#8fb4ff"); }
export function bubble(c, s, x, y, to, z = 72, most = 560) { c.font = `700 ${z}px Jost`; const all = s.split(" "), L = [""]; for (const w of all) { const t = L.at(-1) ? `${L.at(-1)} ${w}` : w; if (c.measureText(t).width > most && L.at(-1)) L.push(w); else L[L.length - 1] = t; } const w = Math.ceil(Math.max(...L.map((v) => c.measureText(v).width))) + 48, h = 26 + L.length * z * 1.06; R(c, x - 6, y - 6, w + 12, h + 12, "#13204d"); R(c, x, y, w, h, "#fffaf0"); R(c, x - 24, y + to, 26, 22, "#fffaf0"); c.fillStyle = "#13204d"; c.textAlign = "left"; c.textBaseline = "alphabetic"; L.forEach((v, i) => c.fillText(v, x + 24, y + z * .94 + 8 + i * z * 1.06)); return h; }
/* the way in */
export function door(c, oy, k) { const y = oy + 250; R(c, 952, y, 108, 128, "#fffaf0"); R(c, 962, y + 10, 88, 118, k ? "#13204d" : "#79d3bd"); if (k) R(c, 962, y + 10, 88 * (1 - k * .8), 118, "#5fb9a4"); else R(c, 1034, y + 66, 8, 8, "#13204d"); }
