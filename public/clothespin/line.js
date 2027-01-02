/* a bottle, a box, somebody who keeps missing, and the laundry. everything that isn't one of us is a real old thing, painted for the index of american design. cc0 */
import { PEOPLE, N, plate, bubble, ready, fit } from "/not-at-home/house.js";
import { who } from "/vision-board/board.js";
export const W = 1080, H = 1200, INK = "#13204d", FEET = 1156, OX = 222, MX = 874, PAD = 24 / 1.25;
/* how big each thing is */
export const SIZE = { pin: [40, 104], fish: [86, 226], shirt: [232, 249], pants: [190, 256], sock: [131, 236], mitt: [160, 163], quilt: [268, 276], basket: [180, 166], box: [318, 224], quilt2: [190, 257], skirt: [166, 252], work: [286, 189], sock2: [109, 226], mitt2: [140, 159] };
const I = {}, get = (k) => new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = new URL(`${k}.webp`, import.meta.url); I[k] = i; });
export const load = () => Promise.all([ready(), ...["pin", "fish", "box"].map(get)]); export const more = () => Promise.all(Object.keys(SIZE).filter((k) => !I[k]).map(get));
const P = Math.PI, cl = (x) => Math.max(0, Math.min(1, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k, rnd = (i, s = 1) => { const q = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return q - Math.floor(q); };
export function pic(c, k, x, y, a = 0, s = 1) { const i = I[k]; if (!i?.naturalWidth) return; const w = (SIZE[k][0] + PAD * 2) * s, h = (SIZE[k][1] + PAD * 2) * s; c.save(); c.translate(x, y); c.rotate(a); c.drawImage(i, -w / 2, -h / 2, w, h); c.restore(); }
/* thirty-one places for a clothespin. any old how, all over, and never on a face */
export const SPOTS = (() => { const cx = OX - 4, cy = FEET - 252, j = (i, k) => (rnd(i, k) - .5) * 2, o = []; for (let i = 0; i < 11; i++) { const a = lerp(-P * .98, -P * .02, i / 10) + j(i, 1) * .05; o.push([cx + Math.cos(a) * ((Math.sin(a) > -.45 ? 164 : 126) + j(i, 2) * 12), cy + Math.sin(a) * (164 + j(i, 3) * 20), a + P / 2 + j(i, 4) * .95]); } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const y = -206 + i * 24.5, n = 20 + i + (s > 0 ? 9 : 0); o.push([OX + s * ((y > -138 ? 92 : s > 0 ? 148 : 158) + j(n, 1) * 12 + (i % 2) * 20), FEET + y, s * (P / 2 + .25 + j(n, 2) * .8)]); } o.push([OX + 44, FEET - 84, .5], [cx + 10, cy - 196, -.5]); return o; })();
export const ORDER = [6, 14, 24, ...SPOTS.map((_, i) => i).filter((i) => ![6, 14, 24, 30].includes(i)).sort((a, b) => rnd(a, 5) - rnd(b, 5)), 30];
/* two lots of laundry. what it is, and how far along the line */
export const LOTS = [[["quilt", 160], ["shirt", 428], ["pants", 656], ["sock", 826], ["mitt", 978]], [["work", 178], ["skirt", 424], ["quilt2", 622], ["sock2", 794], ["mitt2", 942]]], EACH = .5;
const TOP = [176, 424], sag = (x, l) => TOP[l] + Math.sin(x / W * P) * 34;
/* the two pins each thing hangs from */
export const HANG = LOTS.map((lot, l) => lot.flatMap(([k, x], i) => [-1, 1].map((s) => { const at = x + s * (SIZE[k][0] / 2 - (/sock/.test(k) ? 34 : k === "work" ? 96 : 32)); return [at, sag(at, l) + 14, i * EACH + .22 + (s > 0 ? .1 : 0)]; })));
function wash(c, t, l, at) {
  const g = ease((t - at + .25) / .25); if (g <= 0) return; c.strokeStyle = "#5b3a24"; c.lineWidth = 6; c.beginPath(); for (let x = -10; x <= W * g + 10; x += 12) x < 0 ? c.moveTo(x, sag(x, l)) : c.lineTo(x, sag(x, l)); c.stroke();
  LOTS[l].forEach(([k, x], i) => { const a = at + i * EACH, u = cl((t - a) / .3), h = SIZE[k][1]; if (t < a) return; const y = sag(x, l) + h / 2 - 10; if (u < 1) pic(c, k, lerp(MX + 110, x, u), lerp(FEET - 110, y, u) - 640 * u * (1 - u), lerp(1.2, 0, u), lerp(.5, 1, u)); else { c.save(); c.translate(x, sag(x, l)); c.rotate(Math.sin(t * 2.1 + i * 1.3) * .03 * ease((t - a - .3) / .6)); pic(c, k, 0, h / 2 - 10); c.restore(); } });
}
/* some heads are lower than others, so the ones on top come down to meet them */
const TOPS = {}; function low(k) { if (TOPS[k] === undefined) { const q = document.createElement("canvas"); q.width = 40; q.height = 40; const d = q.getContext("2d", { willReadFrequently: true }); who(d, PEOPLE[k] || PEOPLE.owl, 20, 36, { S: 1 }); const a = d.getImageData(10, 0, 20, 36).data; let y = 0; while (y < 30 && !a.slice(y * 80, y * 80 + 80).some((v, i) => i % 4 === 3 && v > 200)) y++; TOPS[k] = y; } return TOPS[k]; }
const over = (k) => Math.max(0, low(k) - low("owl")) * 12;
const nod = (t, a, l = .24) => { const q = (t - a) / l; return q > 0 && q < 1 ? Math.sin(P * q) : 0; };
/* s: { t, who, look, hop, pins: [{ spot, on, off, to }], lots: [when each line went up], mug: { at, hang, off }, bottle: { x, y, a }, lift, plate, say: [{ by, lines, at, z }] } */
export function scene(c, s) {
  const t = s.t, hand = s.who === "mug" ? PEOPLE.couch : PEOPLE.mug; c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.fillStyle = "#8fdcc8"; c.fillRect(0, 0, W, H); c.fillStyle = "#83d3be"; for (let x = 0; x < W; x += 120) c.fillRect(x, 0, 60, H); c.fillStyle = "#d9a35c"; c.fillRect(0, FEET - 60, W, H); c.fillStyle = "#fffaf0"; c.fillRect(0, FEET - 76, W, 18); c.fillStyle = "#00000012"; c.fillRect(0, FEET - 6, W, 5);
  s.lots.forEach((at, l) => wash(c, t, l, at)); pic(c, "box", 612, FEET - SIZE.box[1] / 2 + 8);
  const m = s.mug; if (m) { const on = ease((t - m.at) / .7), off = ease((t - m.off) / .7), x = MX + (1 - on) * 340 + off * 350, w = on < 1 || off > 0 ? Math.abs(Math.sin(t * 14)) * 12 : 0, l = m.lot, up = Math.max(nod(t, m.at + .8), ...LOTS[l].map((_, i) => nod(t, m.hang + i * EACH, .2) * .7)); if (on > 0 && off < 1) { who(c, hand, Math.round(x), FEET, { S: 9, flip: !off, hop: Math.round(up * 2) * 9 + Math.round(w / 9) * 9 }); [[4, 40, -6, .5], [3, 4, -28, -1.2], [2, 62, -24, 1.3], [1, -22, -20, -.35], [0, 26, -34, .3]].forEach(([i, a, b, r]) => { if (t < m.hang + i * EACH) pic(c, LOTS[l][i][0], x + 112 + a, FEET - 92 - w + b, r, .36); }); pic(c, "basket", x + 112, FEET - 62 - w); } }
  who(c, PEOPLE[s.who] || PEOPLE.owl, OX, FEET, { S: 12, flip: !!s.look, hop: Math.round((s.hop || 0) * 2) * 12 });
  const b = s.bottle; c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.scale(1 + (s.lift || 0) * .05, 1 - (s.lift || 0) * .07); pic(c, "fish", 0, -43 + (s.lift || 0) * 8); c.restore();
  const sink = over(s.who); for (const p of s.pins) { const [x, y0, a] = SPOTS[p.spot], y = y0 + (p.spot < 11 || p.spot === 30 ? sink : 0), pop = 1 + .55 * (1 - ease((t - p.on) / .12)); if (t < p.on) continue; const u = p.off ? cl((t - p.off) / .24) : 0; if (u <= 0) pic(c, "pin", x, y - (s.hop || 0) * 14, a, pop); else pic(c, "pin", lerp(x, p.to[0], u), lerp(y, p.to[1], u) - 520 * u * (1 - u), lerp(a, 0, u) + (u < 1 ? u * P * 2 : 0), lerp(1, .72, u)); }
  for (const q of s.say || []) { const k = (t - q.at) / .13; if (k < 0) continue; if (q.by === "mug") bubble(c, q.lines, MX, FEET - 300, k, { z: q.z || 66, mid: 760 }); else bubble(c, q.lines, OX, FEET - (s.pins.some((p) => !p.off) ? 470 : 404), k, { z: q.z || 84, mid: 290 }); }
  if (s.plate) plate(c, s.plate, 24, s.plate.length > 1 ? { z: 80, h: 208 } : { z: 84, h: 132, x: s.wide ? 130 : 280 });
}
export { PEOPLE, N, fit, plate };
