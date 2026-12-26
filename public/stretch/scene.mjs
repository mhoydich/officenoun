// The room, the teacher and the class. Joints come from pose() in logic.mjs. Original, CC0.
import { pose } from './logic.mjs';
export const wide = Object.freeze({ w: 1200, h: 720 }), tall = Object.freeze({ w: 720, h: 860 });
// whole Nouns from the front door's staff: [sheet, number]
export const cast = [['day', 0], ['night', 1], ['day', 6], ['day', 12], ['night', 2], ['day', 11]];
const N = '#13204d', K = '#ffeecb', Y = '#ffb81f', R = '#ff5f3f', M = '#79d3bd', S = '#8fb4ff', P = '#ff9fb0', V = '#b79bff', T = '#d79a66', O = '#a8683f', W = '#fbf8f0', SKIN = '#b5714a', HAIR = '#3a2230';
const box = (c, x, y, w, h, f, r = 0) => { c.fillStyle = f; c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); };
const disc = (c, x, y, rx, f, ry = rx) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
const line = (c, pts, s, w) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const vert = (c, y, h, a, b) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
function plant(c, x, y, h, f) { line(c, [[x, y - 40], [x + 3, y - h]], '#3f8f6a', 6); for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; c.save(); c.translate(x, y - 52 - i * (h - 60) / 6); c.rotate(s * -.5); disc(c, s * 25, 0, 27, i % 3 ? M : '#4fae82', 12); c.restore(); } box(c, x - 26, y - 46, 52, 46, f, 8); box(c, x - 31, y - 52, 62, 13, f, 4); }
function room(c, w, h, floor, t, left) {
  box(c, 0, 0, w, floor, vert(c, 0, floor, '#ffd9a6', '#f29a7e'));
  for (let i = 0; i < w / 60; i++) box(c, i * 60, 0, 2, floor, 'rgba(255,255,255,.13)');
  box(c, 0, floor, w, h - floor, vert(c, floor, h - floor, '#c9785a', '#8a4658')); for (let i = -12; i < 13; i++) line(c, [[w / 2 + i * 70, floor], [w / 2 + i * 130, h]], 'rgba(255,238,203,.12)', 2); box(c, 0, floor - 12, w, 12, '#fff3d9');
  // the window. the sun goes down a little with every movement
  const ww = Math.min(w - 120, 620), x = (w - ww) / 2, y = 44, wh = floor - 190; box(c, x - 16, y - 16, ww + 32, wh + 32, '#fff3d9', 16); c.save(); c.beginPath(); c.roundRect(x, y, ww, wh, 6); c.clip();
  box(c, x, y, ww, wh, vert(c, y, wh, '#8fb4ff', '#ffd9c0')); const sun = y + 58 + (1 - left) * (wh - 150); disc(c, x + ww * .8, sun, 62, 'rgba(255,240,190,.4)'); disc(c, x + ww * .8, sun, 40, '#fff0b8');
  c.fillStyle = '#7fb7d8'; c.fillRect(x, y + wh - 74, ww, 74); for (let i = 0; i < 7; i++) box(c, x + 24 + (i * 97 + t * 6) % (ww - 40), y + wh - 60 + i % 3 * 19, 46, 3, 'rgba(255,255,255,.5)', 2);
  const bx = x + 40 + (t * 7) % (ww - 120), by = y + wh - 72 + Math.sin(t) * 2; c.fillStyle = R; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + 62, by); c.lineTo(bx + 50, by + 15); c.lineTo(bx + 10, by + 15); c.fill(); c.fillStyle = W; c.beginPath(); c.moveTo(bx + 29, by - 4); c.lineTo(bx + 29, by - 52); c.lineTo(bx + 58, by - 4); c.fill();
  c.restore(); for (const u of [1 / 3, 2 / 3]) box(c, x + ww * u - 4, y, 8, wh, '#fff3d9');
  if (w > 1000) { plant(c, 82, floor + 6, 250, R); plant(c, w - 82, floor + 6, 220, S); box(c, 130, 78, 116, 86, N, 8); box(c, 138, 86, 100, 70, M, 4); disc(c, 188, 121, 22, Y); box(c, w - 240, 84, 104, 104, W, 52); disc(c, w - 188, 136, 42, '#fff8e8'); line(c, [[w - 188, 136], [w - 188 + 26 * Math.sin((1 - left) * 6.28), 136 - 26 * Math.cos((1 - left) * 6.28)]], R, 6); line(c, [[w - 188, 136], [w - 188, 114]], N, 6); }
}
function teacher(c, index, phase, ox, oy, k) {
  const p = pose(index, phase), at = ([x, y]) => [ox + x * k, oy + y * k], sit = index !== 8, L = (a, col, w) => line(c, a.map(at), col, w * k);
  disc(c, ...at([80, 158]), 84 * k, 'rgba(255,95,63,.9)', 13 * k); disc(c, ...at([80, 157]), 70 * k, '#ff9c80', 9.5 * k);
  if (sit) { const [sx, sy] = at([80, 62]); box(c, sx - 27 * k, sy, 54 * k, 52 * k, '#33488f', 13 * k); L([[80, 118], [80, 146]], N, 5); L([[56, 153], [80, 145], [104, 153]], N, 5); for (const u of [56, 80, 104]) disc(c, ...at([u, 155]), 3.6 * k, N); const [cx, cy] = at([50, 108]); box(c, cx, cy, 60 * k, 11 * k, '#4a63b8', 5 * k); }
  else { const [dx, dy] = at([128, 98]); box(c, dx, dy, 29 * k, 6 * k, T, 2 * k); box(c, dx + 3 * k, dy + 6 * k, 4 * k, 54 * k, O); box(c, dx + 22 * k, dy + 6 * k, 4 * k, 54 * k, O); box(c, dx + 9 * k, dy - 13 * k, 12 * k, 13 * k, W, 2 * k); }
  for (const s of ['l', 'r']) { L([p.hip, p[s + 'k'], p[s + 'f']], N, 13); const [fx, fy] = at(p[s + 'f']), d = s === 'l' ? -1 : 1; box(c, fx + (d < 0 ? -13 : -6) * k, fy - 5 * k, 19 * k, 9 * k, R, 4.5 * k); }
  L([p.neck, [p.hip[0], p.hip[1] - 9]], Y, 31); L([[p.neck[0] - 9, p.neck[1] + 1], [p.neck[0] + 9, p.neck[1] + 1]], Y, 19); L([[p.hip[0] - 9, p.hip[1] + 6], [p.hip[0] + 9, p.hip[1] + 6]], N, 13);
  L([[p.neck[0], p.neck[1] - 2], [p.head[0], p.head[1] + 9]], SKIN, 8);
  for (const s of ['l', 'r']) { const d = s === 'l' ? -13 : 13, sh = [p.neck[0] + d, p.neck[1] + 3], hd = p[s + 'h'], e = index === 6 ? [(sh[0] + hd[0]) / 2 + d * .5, (sh[1] + hd[1]) / 2] : p[s + 'e']; L([sh, e], '#f0a010', 10.5); L([e, [e[0] + (hd[0] - e[0]) * .72, e[1] + (hd[1] - e[1]) * .72]], '#f0a010', 9.5); disc(c, ...at(hd), 5.4 * k, SKIN); }
  // the head tilts with the neck
  const [hx, hy] = at(p.head), lean = index === 0 ? (p.head[0] - 80) * .028 : index === 6 ? .12 : 0, look = index === 9 ? 4 : index === 3 ? (p.head[0] - 80) * .3 : 0;
  c.save(); c.translate(hx, hy); c.rotate(lean); c.scale(k, k); disc(c, 0, -15, 7, HAIR, 6); disc(c, 0, -2.5, 14.6, HAIR, 14); disc(c, look * .5, 1.5, 12.2, SKIN, 12.4); c.fillStyle = HAIR; c.beginPath(); c.ellipse(look * .3, -5.5, 12.8, 7.6, 0, Math.PI, 0); c.fill();
  c.strokeStyle = N; c.lineWidth = 1.5; c.lineCap = 'round'; for (const u of [-5, 5]) { if (index === 9) disc(c, u + look, 2, 1.5, N); else { c.beginPath(); c.arc(u + look, 1, 2.4, .25, Math.PI - .25); c.stroke(); } } c.beginPath(); c.arc(look, 4.6, 3.6, .3, Math.PI - .3); c.stroke(); disc(c, look - 8, 5.6, 2, 'rgba(255,95,63,.4)', 1.4); disc(c, look + 8, 5.6, 2, 'rgba(255,95,63,.4)', 1.4); c.restore();
}
// nobody in the class has arms. they do what they can.
const follow = (index, a, i) => { const w = Math.sin(a - i * .22); return { x: [3, 8].includes(index) ? w * 11 : 0, y: [1, 4, 5].includes(index) ? -Math.max(0, w) * 15 : [2, 7].includes(index) ? -Math.abs(w) * 6 : 0, r: index === 0 ? w * .12 : index === 6 ? (w + 1) * .06 : index === 8 ? w * .07 : 0 }; };
export function draw(c, size, sheets, { index, phase, time = 0, left = 1, playing = false }) {
  const { w, h } = size, big = size === wide, floor = big ? 520 : 470, k = big ? 3.1 : 2.95, ground = big ? 640 : 590; c.save(); c.clearRect(0, 0, w, h); room(c, w, h, floor, time, left);
  const spots = big ? [[26, 560], [196, 560], [110, 706], [844, 560], [1014, 560], [928, 706]] : [[14, 844], [190, 844], [366, 844], [542, 844]], s = big ? 160 : 164;
  spots.forEach(([x, y], i) => { const f = playing ? follow(index, phase, i) : { x: 0, y: 0, r: 0 }, [sheet, n] = cast[i]; box(c, x - 6, y - 7, s + 12, 14, [M, S, P, V, M, Y][i], 7); disc(c, x + s / 2, y - 2, s * .32, 'rgba(50,16,40,.3)', 5); c.save(); c.translate(x + s / 2 + f.x, y - 2 + f.y); c.rotate(f.r); c.imageSmoothingEnabled = false; c.drawImage(sheets[sheet], n * 32, 0, 32, 32, -s / 2, -s, s, s); c.restore(); });
  teacher(c, index, phase, w / 2 - 80 * k, ground - 157 * k, k); c.restore();
}
export async function load() { return Object.fromEntries(await Promise.all(['day', 'night'].map(async n => { const i = new Image(); i.src = new URL(`../hello/${n}.png`, import.meta.url); await i.decode(); return [n, i]; }))); }
