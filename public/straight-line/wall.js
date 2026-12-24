/* the wall: every line, top to bottom in the order they came, closing up so it's always full */
import { unpack } from "./rules.js";

export const INK = "#13204d", RED = "#c92c12", PAPER = "#fdfbf5";

/* where everything goes, for a sheet W by H */
export function layout(n, W, H) {
  const left = W * .07, width = W - left * 2, top = H * .065, gap = (H - top * 2) / Math.max(n, 1);
  return { left, width, top, gap, y: (i) => top + gap * (i + .5) };
}
export const path = (c, ys, x, y, width) => {
  c.beginPath();
  ys.forEach((v, i) => { const px = x + width * i / (ys.length - 1), py = y - v * width; i ? c.lineTo(px, py) : c.moveTo(px, py); });
  c.stroke();
};
export const thickness = (n, W, gap) => Math.max(W >= 2000 ? W / 1500 : .6, Math.min(W / 420, gap * .34));
export function drawWall(c, lines, W, H, { red = -1, hot = -1 } = {}) {
  const L = layout(lines.length, W, H), thick = thickness(lines.length, W, L.gap);
  c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
  c.lineJoin = c.lineCap = "round"; c.strokeStyle = INK; c.lineWidth = thick;
  c.globalAlpha = Math.max(.6, Math.min(1, 1.3 - lines.length / 900));
  lines.forEach((s, i) => { if (i !== red && i !== hot) path(c, unpack(s), L.left, L.y(i), L.width); });
  c.globalAlpha = 1;
  for (const i of new Set([red, hot])) {
    if (i < 0 || i >= lines.length) continue;
    const ys = unpack(lines[i]);
    /* a little paper round it, so it can be found among five hundred */
    c.strokeStyle = PAPER; c.lineWidth = thick + W / 60; path(c, ys, L.left, L.y(i), L.width);
    c.strokeStyle = RED; c.lineWidth = Math.max(thick * 2, W / 170); path(c, ys, L.left, L.y(i), L.width);
  }
}
/* the line under a finger: the one passing nearest, if any's near */
export function nearest(lines, W, H, x, y) {
  const L = layout(lines.length, W, H), t = Math.max(0, Math.min(47, (x - L.left) / L.width * 47)), i0 = Math.floor(t), i1 = Math.min(47, i0 + 1);
  let best = -1, far = W * .05;
  lines.forEach((s, i) => {
    const ys = unpack(s), v = ys[i0] + (ys[i1] - ys[i0]) * (t - i0), d = Math.abs(L.y(i) - v * L.width - y);
    if (d < far) { far = d; best = i; }
  });
  return best;
}
