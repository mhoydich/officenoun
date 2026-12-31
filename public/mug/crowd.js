/* what's in it, if you look closely enough */
import { SEAT } from "./wet.js";
const { floor, min, max, abs, sin, cos, PI, hypot, round, sqrt } = Math;
export const make = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
let art = null, paper = null; export const setArt = (img) => { art = img; };
/* the paper's own threads, for when you're close enough to see them */
function threads() {
  const c = make(640, 640), g = c.getContext("2d"); let a = 7; const R = () => (a = (a * 16807) % 2147483647) / 2147483647; g.lineCap = "round";
  for (let i = 0; i < 260; i++) { let x = R() * 640, y = R() * 640, t = R() * 7; g.lineWidth = 2 + R() * 9; g.strokeStyle = i % 2 ? `rgba(255,255,255,${.1 + R() * .2})` : `rgba(116,84,44,${.03 + R() * .06})`; for (const [ox, oy] of [[0, 0], [640, 0], [-640, 0], [0, 640], [0, -640]]) { let px = x + ox, py = y + oy, tt = t; g.beginPath(); g.moveTo(px, py); for (let k = 0; k < 9; k++) { tt += sin(i * 3.1 + k) * .34; px += cos(tt) * 24; py += sin(tt) * 24; g.lineTo(px, py); } g.stroke(); } }
  return c;
}
const jig = (i, k) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - floor(v); };
/* draw the sheet from very close: (sx, sy) on the paper is in the middle of a w by h picture, zoom times bigger */
export function closer(g, sheet, canvas, sx, sy, w, h, zoom, t, { fade = 1 } = {}) {
  const vw = w / zoom, vh = h / zoom, x0 = sx - vw / 2, y0 = sy - vh / 2; g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = "#faf5e9"; g.fillRect(0, 0, w, h); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(canvas, x0, y0, vw, vh, 0, 0, w, h);
  if (zoom > 5) { paper ??= threads(); const k = min(1, (zoom - 5) / 9), s = zoom / 20, px = ((-x0 * zoom) % (640 * s) - 640 * s) % (640 * s), py = ((-y0 * zoom) % (640 * s) - 640 * s) % (640 * s); g.globalAlpha = k * .8; for (let y = py; y < h; y += 640 * s) for (let x = px; x < w; x += 640 * s) g.drawImage(paper, x, y, 640 * s, 640 * s); g.globalAlpha = 1; }
  /* one of them is SEAT across, so this is where they start to look like somebody */
  const big = SEAT * zoom * 1.24, show = min(1, max(0, (big - 7) / 9)) * fade; let walking = 0, here = 0; if (show > 0) {
    const all = []; for (const q of sheet.dried.concat(sheet.wet)) { if (q.x1 < x0 - 4 || q.x0 > x0 + vw + 4 || q.y1 < y0 - 4 || q.y0 > y0 + vh + 4) continue; for (let i = 0; i < q.us; i++) { const x = q.X[i] + q.ox + .5, y = q.Y[i] + q.oy + .5; if (x > x0 - 3 && x < x0 + vw + 3 && y > y0 - 3 && y < y0 + vh + 4) all.push([x, y, i, q]); } }
    all.sort((a, b) => a[1] - b[1]); g.imageSmoothingEnabled = big < 26; g.globalAlpha = show;
    for (const [x, y, i, q] of all) {
      const k = floor(jig(i, q.ox) * 24), go = !q.done && q.stuck[i] !== 1; let vx = 0, v = 0; if (go && q.stuck[i] === 2) { vx = q.tx[i] - q.X[i]; v = 11; walking++; } else if (go) { const c = q.mask[round(q.Y[i]) * q.w + round(q.X[i])] ? q.at[round(q.Y[i]) * q.w + round(q.X[i])] : -1; if (c >= 0) { const d = max(q.size[i], q.h[c] * (1 - q.t / q.T[c])); vx = q.qx[c] / d; v = hypot(vx, q.qy[c] / d); } walking += min(1, v / 4); } here++;
      const X = (x - x0) * zoom, Y = (y - y0) * zoom, pace = 5 + min(9, v * 1.1), hop = go ? abs(sin(t * pace + i * 1.7)) * big * min(.3, .1 + v * .02) : 0, s = round(big), left = go && vx < -.05;
      if (big > 12) { g.fillStyle = "rgba(52,26,10,.28)"; g.beginPath(); g.ellipse(X, Y + s * .43, s * (.34 - hop / big * .3), s * .09, 0, 0, PI * 2); g.fill(); }
      if (left) { g.save(); g.translate(round(X), 0); g.scale(-1, 1); g.drawImage(art, k * 32, 0, 32, 32, -round(s / 2), round(Y - s * .55 - hop), s, s); g.restore(); } else g.drawImage(art, k * 32, 0, 32, 32, round(X - s / 2), round(Y - s * .55 - hop), s, s);
    }
    g.globalAlpha = 1;
  }
  g.restore(); return { walking, here };
}
