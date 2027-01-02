/* the photographs are eadweard muybridge's "the horse in motion", 1878, from the library of congress. the frame, the wall and the couch are ours. cc0 */
import { PEOPLE, bubble, ready } from "/not-at-home/house.js";
import { who } from "/vision-board/board.js";
import { STILL } from "./run.js";
export const W = 1080, H = 1240, NH = 1080, PX = 30, PY = 156, FEET = H - 24;
const I = {}; const get = (k) => (I[k] ||= new Promise((ok) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.onerror = () => { delete I[k]; ok(); }; i.src = new URL(`${k}.webp`, import.meta.url); }));
export const load = () => Promise.all([ready(), ...["title", ...Array.from({ length: 12 }, (_, i) => `f${String(i + 1).padStart(2, "0")}`)].map(get)]), loadNote = () => Promise.all([ready(), get("empty"), get("sallie")]);
const r = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, pic = (c, k, ...a) => { if (I[k] instanceof Image && I[k].naturalWidth) c.drawImage(I[k], ...a); };
function wall(c, h, feet) { r(c, 0, 0, W, h, "#79d3bd"); c.fillStyle = "#70c9b3"; for (let x = 0; x < W; x += 120) c.fillRect(x, 0, 60, h); r(c, 0, feet - 62, W, h, "#13204d"); r(c, 0, feet - 80, W, 20, "#fffaf0"); r(c, 0, feet - 6, W, 5, "#0000002e"); }
/* where everybody's mouth is, and how far up to put what they say */
const SPOT = { couch: () => [178, FEET - 296, 300, 34], sallie: (still) => (still ? [PX + 845, PY + 176, 800, 124] : [PX + 868, PY + 196, 800, 144]), rider: () => [PX + 522, PY + 78, 420, 74] };
/* s: { pic, hop, nod, says: [{ by, lines, k }] } */
export function stage(c, s) {
  const still = s.pic === STILL; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; wall(c, H, FEET); r(c, PX - 12, PY - 8, 1044, 756, "#0b153340"); r(c, PX - 24, PY - 24, 1068, 756, "#13204d"); r(c, PX - 15, PY - 15, 1050, 738, "#4d3626");
  pic(c, `f${String(s.pic + 1).padStart(2, "0")}`, PX, PY - Math.round((still ? s.hop || 0 : 0) * 7), 1020, 708); r(c, PX - 15, PY - 15, 1050, 15, "#4d3626"); r(c, W - 540, PY + 753, 498, 104, "#0b153340"); r(c, W - 546, PY + 745, 498, 104, "#cdc2a6"); pic(c, "title", W - 532, PY + 754, 470, 86);
  who(c, PEOPLE.couch, 178, FEET, { S: 9, hop: Math.round((s.nod || 0) * 2) * 9 }); for (const q of s.says || []) { const [x, y, mid, leg] = SPOT[q.by](still), z = q.lines.length > 1 ? 58 : q.lines[0].length > 17 ? 64 : 76; bubble(c, q.lines, x, y, q.k ?? 1, { z, mid, leg }); }
}
/* nobody in any of them, and a note */
export function away(c, lines, h = NH) {
  const feet = h - 24, w = 1030, k = w * 779 / 1250; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; wall(c, h, feet); c.save(); c.shadowColor = "rgba(11,21,51,.45)"; c.shadowBlur = 16; c.shadowOffsetY = 12; pic(c, "empty", (W - w) / 2, 30, w, k); c.restore();
  let z = lines.length > 2 ? 78 : 88; const wide = () => { c.font = `700 ${z}px Jost`; return Math.max(...lines.map((l) => c.measureText(l).width)); }; while (wide() > 800 && z > 34) z -= 2; const nw = Math.max(420, wide() + 96), nh = lines.length * z * 1.1 + 92;
  c.save(); c.translate(W / 2, 30 + k * .40); c.rotate(-.045); r(c, -nw / 2 + 8, -nh / 2 + 12, nw, nh, "#0b153355"); r(c, -nw / 2, -nh / 2, nw, nh, "#ffd65a"); c.fillStyle = "#13204d"; c.textAlign = "center"; c.textBaseline = "middle"; lines.forEach((l, i) => c.fillText(l, 0, (i - (lines.length - 1) / 2) * z * 1.1 + 14)); c.beginPath(); c.arc(0, -nh / 2 + 22, 11, 0, 7); c.fillStyle = "#c92c12"; c.fill(); c.restore();
  who(c, PEOPLE.couch, 200, feet, { S: 9 }); const sw = 398, sh = 383; c.save(); c.translate(776, 0); c.scale(-1, 1); c.shadowColor = "rgba(11,21,51,.35)"; c.shadowBlur = 10; c.shadowOffsetY = 6; pic(c, "sallie", -sw / 2, feet - sh + 8, sw, sh); c.restore();
}
