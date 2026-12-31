/* one day, as a picture you can keep. 1080 by 1350 */
import * as D from "./days.js"; import { words, wrap, wide } from "./hand.js"; import { bricks, chalk, plan, draw, where, FACE, side } from "./wall.js"; 
export const CW = 1080, CH = 1350;
export function card(c, him, n, last) {
  const t = D.date(n), back = FACE[side(t.y)][0], r = D.rnd(n * 5 + 1), pad = 74; bricks(c, CW, CH, t.y);
  const put = (text, x, y, size, color, weight = .095) => { for (const s of words(text, x, y, size, r, .8)) chalk(c, s, color, size * weight, back, r); };
  put(D.said(n), pad, 168, 74, D.CHALK.blue);
  const what = D.diary(n), fits = (z, m) => { const l = wrap(what, z, CW - pad * 2); return l.length <= m && l.every((x) => wide(x) * z / 9 <= CW - pad * 2) ? l : null; }; let size = 0, lines;
  for (const [m, big] of [[1, 150], [2, 104], [3, 78]]) { for (let z = big; z >= big * .74 && !lines; z -= 2) { lines = fits(z, m); size = z; } if (lines) break; }
  let y = 168 + 58 + size; for (const l of lines) { put(l, pad, y, size, D.CHALK.cream); y += size * 1.36; }
  /* that year, with that day lit up */
  const a = D.span(t.y, last), top = y - size * .3, cols = 15, w = (CW - pad * 2) / cols, k = Math.floor((n - a[0]) / 5), rows = Math.ceil((a[1] - a[0] + 1) / 5 / cols), row = Math.floor(k / cols), room4 = Math.max(2, Math.floor((846 - top) / (w * 1.28))), from = Math.max(0, Math.min(rows - room4, row - Math.floor(room4 / 2)));
  const pl = { y: t.y, width: CW, height: CH, unit: w, size: 0, items: [] }; for (let g = from * cols; g < Math.min((from + room4) * cols, rows * cols); g++) { const days = []; for (let i = 0; i < 5; i++) { const d = a[0] + g * 5 + i; if (d <= a[1]) days.push(d); } if (days.length) pl.items.push({ kind: "five", days, x: pad + (g % cols) * w, y: top + (Math.floor(g / cols) - from) * w * 1.28, w: w * .93, h: w }); }
  draw(c, pl, { wall: false, mark: n });
  /* him, on his stool, all of him */
  const F = CH - 128, K = 8, X = 752, P = (x, yy, ww, h, col) => { c.fillStyle = col; c.fillRect(X + x * K, F + yy * K, ww * K, h * K); };
  const g = c.createRadialGradient(X + 17 * K, F - 330, 20, X + 17 * K, F - 130, 430); g.addColorStop(0, "rgba(255,231,173,.26)"); g.addColorStop(1, "rgba(255,231,173,0)"); c.fillStyle = g; c.fillRect(0, F - 520, CW, 648);
  c.fillStyle = "#0b1533"; c.fillRect(0, F, CW, 128); c.fillStyle = "#33488f"; c.fillRect(0, F, CW, 9); c.fillStyle = "rgba(255,231,173,.10)"; c.beginPath(); c.ellipse(X + 17 * K, F + 40, 330, 60, 0, 0, 7); c.fill();
  P(7, -14, 22, 3, "#a8703a"); P(7, -12, 22, 1, "#7d4f25"); P(10, -11, 2, 11, "#7d4f25"); P(24, -11, 2, 11, "#7d4f25"); P(12, -5, 12, 1, "#7d4f25"); c.imageSmoothingEnabled = false; c.drawImage(him, X, F - 46 * K, 32 * K, 32 * K); c.imageSmoothingEnabled = true;
  c.fillStyle = "#ffeecb"; c.font = "700 45px Jost"; c.textBaseline = "alphabetic"; c.fillText("the man in our basement", pad, CH - 218); c.fillText("has been down there since 1999.", pad, CH - 164); c.font = "500 40px Jost"; c.fillStyle = "#ffb81f"; c.fillText("officenoun.xyz/y2k", pad, CH - 50);
}
