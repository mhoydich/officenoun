/* the mugs, from above */
import { make } from "./crowd.js";
export const PX = 7; /* one of our pixels is seven of the paper's */
const LOOK = { 62: ["#ffc84a", "#ffb81f", "#c78408"], 105: ["#f2664e", "#de3f28", "#9c2413"], 150: ["#5a76c8", "#33488f", "#1f2e63"] }, done = {};
export function cup(r) {
  if (done[r]) return done[r]; const R = r / PX, pad = Math.ceil(R) + 9, n = pad * 2 + 1, c = make(n, n), g = c.getContext("2d"), [hi, mid, lo] = LOOK[r], dot = (x, y, k) => { g.fillStyle = k; g.fillRect(x + pad, y + pad, 1, 1); };
  /* the handle, pointing at three o’clock */
  const ang = 0, ca = Math.cos(ang), sa = Math.sin(ang), wide = r < 80 ? 1.2 : 1.9, far = R + (r < 80 ? 4.6 : 6.4); for (let y = -pad; y <= pad; y++) for (let x = -pad; x <= pad; x++) { const a = x * ca + y * sa, b = -x * sa + y * ca; if (a > R - 2 && a < far && Math.abs(b) <= wide) dot(x, y, b < -wide + 1 ? hi : b > wide - 1 ? lo : mid); }
  for (let y = -pad; y <= pad; y++) for (let x = -pad; x <= pad; x++) { const d = Math.hypot(x, y); if (d > R + .35) continue; const lit = (-x - y) / (d * 1.414 || 1), rim = R - (r < 80 ? 1.5 : 2.1), deep = rim - (r < 80 ? .9 : 1.2); let k = d > rim ? (lit > .45 ? hi : lit < -.55 ? lo : mid) : d > deep ? (lit > .2 ? "#2a1206" : "#5a2c10") : d > deep - 1 ? "#8a4f22" : "#3d1b0a"; if (d <= deep - 1.4) { const a = x + R * .34, b = y + R * .36, s = r < 80 ? 1 : r < 120 ? 1.6 : 2.2; if (Math.abs(a) <= s && Math.abs(b) <= s * 1.3 && Math.abs(a) > .4 && Math.abs(b) > .4) k = "#f6e7cf"; else if (lit < -.3 && d > deep - 2.6) k = "#542810"; } dot(x, y, k); }
  const s = make(n, n), h = s.getContext("2d"); h.drawImage(c, 0, 0); h.globalCompositeOperation = "source-in"; h.fillStyle = "#3a2410"; h.fillRect(0, 0, n, n); return (done[r] = { art: c, dark: s, pad, n });
}
/* up: 0 is on the paper, 1 is held over it. k is how big one paper pixel is drawn */
export function hold(g, r, x, y, up, k, { lean = null, fade = 1 } = {}) {
  const c = cup(r), s = c.n * PX * k, o = (c.pad + .5) * PX * k; g.save(); g.imageSmoothingEnabled = false; const slide = lean === null ? 0 : 9 * k * (1 - up); g.translate(x + (lean === null ? 0 : Math.cos(lean) * slide), y + (lean === null ? 0 : Math.sin(lean) * slide));
  g.globalAlpha = fade * (.34 - up * .16); g.drawImage(c.dark, -o + (4 + up * 26) * k, -o + (6 + up * 40) * k, s, s); g.globalAlpha = fade; g.drawImage(c.art, -o, -o - up * 10 * k, s, s); g.restore();
}
