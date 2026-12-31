/* the one in the chair. a whole Noun: calendar for a head. CC0 */
import { MAN } from './man-data.js';
const EYES = [[11, 12], [18, 12]], RED = 'f3322c', px = (h) => `#${h}`;
const cache = {};
const sheet = (m, eye, blink) => { const k = (m.id || 'm') + eye + blink; if (cache[k]) return cache[k]; const s = document.createElement('canvas'); s.width = s.height = 32; const c = s.getContext('2d'); m.rows.forEach((r, y) => [...r].forEach((v, x) => { if (v !== '.') { c.fillStyle = px(m.colors['abcdefghijklmnopqrstuvwxyz'.indexOf(v)]); c.fillRect(x, y, 1, 1); } }));
  for (const [x, y] of EYES) { c.fillStyle = '#ffffff'; c.fillRect(x, y, 4, 4); c.fillStyle = '#000000'; if (blink) { c.fillStyle = px(m.lid || RED); c.fillRect(x, y, 4, 4); } else if (eye === 'r') c.fillRect(x + 2, y, 2, 4); else if (eye === 'l') c.fillRect(x, y, 2, 4); else if (eye === 'd') c.fillRect(x + 1, y + 2, 2, 2); else if (eye === 'dl') c.fillRect(x, y + 2, 2, 2); else if (eye === 'dr') c.fillRect(x + 2, y + 2, 2, 2); else if (eye === 'u') c.fillRect(x + 1, y, 2, 2); else c.fillRect(x + 1, y, 2, 4); }
  return cache[k] = s; };
/* x,y: the middle of the seat. s: one square */
export function noun(c, { x, y, s = 11, eye = 'r', blink = false, legs = 0, hop = 0, m = MAN, legCol = '#26295c', swing = 0 }) {
  c.save(); c.imageSmoothingEnabled = false; const X = Math.round(x - 16 * s), Y = Math.round(y - 32 * s - hop), q = (gx, gy, w, h, f) => { c.fillStyle = f; c.fillRect(X + gx * s, Y + gy * s, w * s, h * s); };
  c.shadowColor = 'rgba(8,28,32,.42)'; c.shadowBlur = 16; c.shadowOffsetX = 8; c.shadowOffsetY = 12;
  if (legs) { const G = [10, 18]; G.forEach((gx, i) => { const d = Math.round((swing || 0) * (i ? -1 : 1)); q(gx, 31.4, 4, 2.2, legCol); q(gx + d * .4, 33, 4, legs - 3.4, legCol); }); c.shadowColor = 'transparent'; G.forEach((gx, i) => { const d = Math.round((swing || 0) * (i ? -1 : 1)); q(gx, 31.4, 4, 1.1, 'rgba(255,255,255,.12)'); q(gx, 33, 4, .5, 'rgba(0,0,0,.25)'); q(gx - .7 + d * .8, 31 + legs - 1.8, 5.4, 1.8, '#1a1420'); q(gx - .7 + d * .8, 31 + legs - 1.8, 5.4, .4, '#4a4152'); }); c.shadowColor = 'rgba(8,28,32,.42)'; }
  c.drawImage(sheet(m, eye, blink), X, Y, 32 * s, 32 * s); c.shadowColor = 'transparent';
  c.restore();
}
