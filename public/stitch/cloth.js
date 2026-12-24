/* Him in thread: two strokes to a square on woven cloth. Used by the film hook and for the card. */
import { order } from "./pattern.js";

export const CLOTH = "#eadcb4";
export function weave(g, x, y, w, h, cell, ox, oy) {
  g.fillStyle = CLOTH; g.fillRect(x, y, w, h);
  const sx = ((ox - x) % cell + cell) % cell + x - cell, sy = ((oy - y) % cell + cell) % cell + y - cell;
  g.fillStyle = "rgba(255,250,232,.5)";
  for (let i = sx; i < x + w; i += cell) for (let j = sy; j < y + h; j += cell) { g.fillRect(i + cell * .14, j + cell * .14, cell * .72, cell * .72); }
  g.fillStyle = "rgba(92,66,24,.34)";
  for (let i = sx; i < x + w + cell; i += cell) for (let j = sy; j < y + h + cell; j += cell) { g.beginPath(); g.arc(i, j, cell * .09, 0, 7); g.fill(); }
}
const mix = (hex, to, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + parseInt(to.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
export function cross(g, px, py, s, color) {
  const a = s * .12, b = s - a;
  const stroke = (x1, y1, x2, y2, width, style, dx = 0, dy = 0) => { g.strokeStyle = style; g.lineWidth = width; g.beginPath(); g.moveTo(px + x1 + dx, py + y1 + dy); g.lineTo(px + x2 + dx, py + y2 + dy); g.stroke(); };
  g.lineCap = "round";
  for (const [x1, y1, x2, y2] of [[a, b, b, a], [a, a, b, b]]) {
    stroke(x1, y1, x2, y2, s * .34, "rgba(48,32,8,.36)", s * .04, s * .08);
    stroke(x1, y1, x2, y2, s * .32, mix(color, "#000000", .12));
    const nx = (y1 > y2 ? 1 : -1) * s * .05, ny = s * .05;
    stroke(x1, y1, x2, y2, s * .11, color, -nx, -ny);
    stroke(x1, y1, x2, y2, s * .06, mix(color, "#ffffff", .38), nx, ny);
  }
}
/* the first n stitches, in the order a person would do them, with him at (x, y) */
export function sew(g, p, n, x, y, s) { order(p).slice(0, Math.max(0, n)).forEach(([cx, cy, c]) => cross(g, x + cx * s, y + cy * s, s, c)); }
export function film(canvas, p, n) {
  canvas.width = 1080; canvas.height = 1350;
  const g = canvas.getContext("2d"), s = 31, x = (1080 - 32 * s) / 2, y = (1350 - 32 * s) / 2;
  weave(g, 0, 0, 1080, 1350, s, x, y);
  sew(g, p, n, x, y, s);
}
