// The picture people take with them: twelve prints on one sheet, 1080 by 1350.
import { MONTHS, mood } from './moods.js';
export const W = 1080, H = 1350;
const INK = '#1d2b2a', SOFT = '#6b7470', PAPER = '#f3efe4', LINE = '#cfc7b1';
export const place = (i) => { const w = 238, x = 64 + (i % 4) * w, y = 322 + Math.floor(i / 4) * 320; return { x, y, w, cx: x + w / 2, base: y + 240 }; };
export const fit = (w, h, bw = 212, bh = 240) => { const k = Math.min(bw / w, bh / h); return [w * k, h * k]; };
function type(c, text, x, y, size, color, weight = 700, max = 0, align = 'left') {
  c.letterSpacing = size > 100 ? '-5px' : '0px'; // tighter when it's big, where a browser can
  c.fillStyle = color; c.textAlign = align; let s = size; do { c.font = `${weight} ${s}px Jost, sans-serif`; s -= 1; } while (max && c.measureText(text).width > max && s > 14); c.fillText(text, x, y);
}
export function draw(canvas, year, prints, { mine = true, now = -1, title = mine ? 'my 2026,' : 'a 2026,' } = {}) {
  const k = canvas.width / W, c = canvas.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.globalCompositeOperation = 'source-over'; c.fillStyle = PAPER; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic';
  type(c, title, 60, 146, 128, INK); type(c, 'by rembrandt.', 60, 258, 128, INK);
  for (let i = 0; i < 12; i++) {
    const { cx, base } = place(i), l = year[i], m = prints[l];
    if (m) { const [w, h] = fit(m.naturalWidth || m.width, m.naturalHeight || m.height); c.globalCompositeOperation = 'multiply'; c.drawImage(m, cx - w / 2, base - h, w, h); c.globalCompositeOperation = 'source-over'; }
    else { c.strokeStyle = i === now ? INK : LINE; c.lineWidth = i === now ? 4 : 2; c.strokeRect(cx - 92, base - 226, 184, 226); }
    type(c, MONTHS[i], cx, base + 32, 23, SOFT, 500, 0, 'center'); if (l) type(c, mood(l), cx, base + 62, 30, INK, 700, 226, 'center');
  }
  type(c, 'officenoun.xyz/year', 64, 1316, 30, INK); type(c, 'etchings: rembrandt and his studio, 1630–48. national gallery of art.', W - 64, 1315, 20, SOFT, 500, 0, 'right');
}
