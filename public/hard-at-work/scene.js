/* the front of our office, and the side of it. there are no vanishing points, so nobody gets big when they're close */
import { grid } from "/returns/art.js";
export const W = 1080, H = 980, KNOCK = { OVER: 0, FALL: 1.6, RISE: 2.7, DONE: 3.3 };
const cl = (k) => Math.min(1, Math.max(0, k)), out = (k) => 1 - (1 - cl(k)) ** 3, mix = (a, b, k) => a + (b - a) * cl(k), G = new Map(), N = (l) => { const k = Object.values(l).join(); if (!G.has(k)) G.set(k, grid(l)); return G.get(k); };
export const MUG = { body: "orange", head: "mug", glasses: "square black" }, GAVEL = { body: "redpinkish", head: "gavel", glasses: "square blue" }, CRAIG = { body: "red", head: "stapler", glasses: "square blue" };
const CARD = "#c69a5f", BACK = "#a97d45";
/* k is how far round you've walked: 0 is the front and 1 is the side. x goes right, y goes up, z goes away */
export function view(k) {
  const a = 1.2 * k, p = .3 * k, S = mix(1, .575, k), ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(p), sp = Math.sin(p), fx = 790 * sa / Math.sin(1.2) * k, by = mix(825, 800, k);
  const P = (x, y, z) => [540 + (x * ca + z * sa - fx) * S, by - (y * cp + (-x * sa + z * ca) * sp) * S];
  P.S = S; P.far = (x, z) => -x * sa + z * ca; P.k = k; return P;
}
const quad = (c, P, pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => { const [x, y] = P(...p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); c.fill(); };
const face = (c, P, x0, y0, x1, y1, z, col) => quad(c, P, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], col);
const top = (c, P, x0, z0, x1, z1, y, col) => quad(c, P, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], col);
const end = (c, P, x, y0, z0, y1, z1, col) => quad(c, P, [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], col);
const box = (c, P, x0, y0, z0, x1, y1, z1, a, b, d) => { face(c, P, x0, y0, x1, y1, z0, b); end(c, P, x1, y0, z0, y1, z1, d); top(c, P, x0, z0, x1, z1, y1, a); };
/* somebody made of cardboard */
function board(c, P, l, x, y, z, s, left) { N(l).forEach((r, j) => { const y1 = y + (32 - j) * s, y0 = y1 - s, at = (n) => n >= 0 && n < 32 && r[left ? 31 - n : n]; for (let i = 0; i < 32; i++) { const v = at(i); if (!v) continue; const x0 = x + (i - 16) * s; if (P.k > .01 && !at(i + 1)) quad(c, P, [[x0 + s, y0 - .6, z], [x0 + s, y1 + .6, z], [x0 + s, y1 + .6, z + 13], [x0 + s, y0 - .6, z + 13]], CARD); quad(c, P, [[x0 - .5, y0 - .5, z], [x0 + s + .5, y0 - .5, z], [x0 + s + .5, y1 + .5, z], [x0 - .5, y1 + .5, z]], v); } }); }
const prop = (c, P, x, h, z, w, deep) => { quad(c, P, [[x + w, h, z], [x + w, h - 30, z], [x + w, 0, z + deep - 24], [x + w, 0, z + deep]], BACK); quad(c, P, [[x, h, z], [x + w, h, z], [x + w, 0, z + deep], [x, 0, z + deep]], CARD); };
/* somebody real. whole, and facing us, like everybody here */
const real = (c, P, l, x, y, z, s, left) => { const [X, Y] = P(x, y, z), w = s * P.S; N(l).forEach((r, j) => r.forEach((v, i) => { if (v) { c.fillStyle = v; const a = Math.round(X + ((left ? 31 - i : i) - 16) * w), b = Math.round(Y + (j - 32) * w); c.fillRect(a, b, Math.round(X + ((left ? 31 - i : i) - 15) * w) - a, Math.round(Y + (j - 31) * w) - b); } })); };
const bat = (c, P, x, y, z, dir, up) => { const [X, Y] = P(x, y, z), s = P.S; c.fillStyle = "#8f5c2a"; c.fillRect(X - 7 * s, Y - 10 * s, 14 * s, 44 * s); c.fillStyle = "#13204d"; c.fillRect(X - 34 * s + dir * up * 30 * s, Y - 78 * s - up * 16 * s, 68 * s, 72 * s); };
/* it bounces once on the other side, like it's supposed to */
export const BOUNCE = .62;
const ball = (n, q) => { const d = n % 2, b = BOUNCE; return { z: mix(d ? 1470 : 800, d ? 800 : 1470, q), y: q < b ? mix(262, 168, (q / b) ** 1.7) + Math.sin(q / b * Math.PI) * 34 : 168 + Math.sin((q - b) / (1 - b) * Math.PI * .62) * 104 }; };
/* o.k how far round, o.n hits so far, o.q how far the ball's got, o.gap how long a hit takes, o.over seconds since it came over the wall (or -1), o.t the time, o.still nobody's moving */
export function draw(c, o) {
  const { k, n, q, gap, over, t, still } = o, P = view(k); c.fillStyle = "#ffeecb"; c.fillRect(0, 0, W, H); if (k > .01) { c.fillStyle = "#fbe7bf"; for (let x = 0; x < W; x += 72) c.fillRect(x, 0, 36, H); }
  box(c, P, -760, -900, -300, 760, 0, 1900, "#c98a4a", "#b87a3c", "#9c632c"); for (let z = -230; z < 1900; z += 90) top(c, P, -760, z, 760, z + 9, 1, "#b67b3e"); for (let y = -60; y > -900; y -= 60) face(c, P, -760, y, 760, y + 6, -300.5, "#a86d38");
  const things = [], put = (x, z, f) => things.push([P.far(x, z) + (z > 262 ? 9000 : z === 262 ? 5000 : 0), f]);
  if (k > .01) {
    const b = ball(n, q), swing = (d) => { const s = n % 2 === d ? (n ? q * gap : 9) : (1 - q) * gap; return Math.max(0, 1 - s * 7); };
    put(-60, 1130, () => { box(c, P, -170, 138, 830, 170, 160, 1440, "#2f6b57", "#24533f", "#24533f"); top(c, P, -170, 830, 170, 842, 161, "#fffaf0"); top(c, P, -170, 1428, 170, 1440, 161, "#fffaf0"); top(c, P, 158, 830, 170, 1440, 161, "#fffaf0"); top(c, P, -6, 830, 6, 1440, 161, "#fffaf0"); for (const z of [880, 1364]) end(c, P, 150, 0, z, 138, z + 26, "#13204d"); });
    put(0, 1135, () => { end(c, P, 180, 161, 1130, 218, 1140, "#13204d"); quad(c, P, [[-180, 161, 1135], [180, 161, 1135], [180, 214, 1135], [-180, 214, 1135]], "rgba(255,250,240,.9)"); });
    put(-420, 1140, () => { box(c, P, -500, 0, 1060, -350, 190, 1220, "#8fb4ff", "#33488f", "#26387a"); real(c, P, GAVEL, -425, 190, 1140, 8.6, still && n % 2 === 1); });
    put(40, 660, () => { const h = swing(0); real(c, P, MUG, 40, h * 10, 660, 9, false); bat(c, P, 40, 150 + h * 16, 815, 1, h); }); put(40, 1620, () => { const h = swing(1); real(c, P, CRAIG, 40, h * 10, 1620, 9, true); bat(c, P, 40, 150 + h * 16, 1462, -1, h); });
    put(120, b.z, () => { const [x, y] = P(60, b.y, b.z), s = 21 * P.S; c.fillStyle = "#c92c12"; c.fillRect(Math.round(x - s), Math.round(y - s), s * 2, s * 2); });
  }
  /* the wall's a sheet of cardboard as well */
  put(0, 262, () => { prop(c, P, -500, 620, 280, 26, 250); face(c, P, -760, 0, 620, 1500, 262, "#79d3bd"); for (let x = -756; x < 620; x += 72) face(c, P, x, 300, x + 36, 1500, 261.5, "#74cdb7"); face(c, P, -760, 0, 620, 300, 261, "#5fb9a4"); face(c, P, -760, 290, 620, 314, 260, "#fffaf0"); face(c, P, 250, 560, 470, 800, 260, "#fffaf0"); face(c, P, 266, 576, 454, 784, 259, "#8fb4ff"); face(c, P, 352, 560, 368, 800, 258, "#fffaf0"); end(c, P, 620, 0, 262, 1500, 282, CARD); prop(c, P, 560, 620, 282, 26, 250); });
  const tip = over < KNOCK.FALL ? 0 : Math.min(1.5, ((over - KNOCK.FALL) / .5) ** 2 * 1.5), up = out((over - KNOCK.RISE) / .5), down = over >= KNOCK.FALL;
  for (const [l, x, left] of [[MUG, -344, false], [GAVEL, 0, false], [CRAIG, 344, true]]) {
    put(x, 120, () => {
      const his = l === CRAIG && down; if (!his) { prop(c, P, x - 10, 250, 126, 20, 110); board(c, P, l, x, 60, 110, 9.6, left); return; }
      const [, desk] = P(x, 140, 40); c.save(); c.beginPath(); c.rect(0, 0, W, desk); c.clip();
      if (over < KNOCK.FALL + 1.1) { const [X, Y] = P(x + 120, 60, 110); c.save(); c.translate(X, Y + tip * 90); c.rotate(tip); for (const [dx, dy, flat] of [[5, -4, CARD], [0, 0, ""]]) N(l).forEach((r, j) => r.forEach((v, i) => { if (v) { c.fillStyle = flat || v; c.fillRect(-120 + ((left ? 31 - i : i) - 16) * 9.6 + dx, (j - 32) * 9.6 + dy, 10.2, 10.2); } })); c.restore(); }
      if (up > 0) { const d = (1 - up) * 330; real(c, P, CRAIG, x, 60 - d, 110, 9.6, true); bat(c, P, x - 128, 250 - d, 100, -1, 0); } c.restore();
    });
    put(x, 20, () => { box(c, P, x - 156, 0, 30, x + 156, 140, 96, "#d69a58", "#b87a3c", "#8f5c2a"); face(c, P, x - 156, 130, x + 156, 140, 29, "#d69a58"); const e = k < .01 && Math.floor(t * 6 + x) % 3 === 0 ? 3 : 0; box(c, P, x - 142, 140 + e, 44, x - 46, 204 + e, 52, "#33488f", "#33488f", "#26387a"); face(c, P, x - 106, 164 + e, x - 82, 184 + e, 43, "#8fb4ff"); });
  }
  things.sort((a, b) => b[0] - a[0]); for (const [, f] of things) f();
  /* over the top, off his head, onto the desk */
  if (over >= 0) { const hops = [[0, .62, 0, 900, 158], [.62, .98, 158, 110, 158], [.98, 1.2, 158, 50, 158]]; let y = 158, x = mix(120, 268, over / 1.3); for (const [a, b, from, h, to] of hops) if (over >= a && over < b) { const u = (over - a) / (b - a); y = a ? to + Math.sin(u * Math.PI) * h : mix(1250, to, u * u); void from; } if (over > 1.2) x = mix(268, 330, (over - 1.2) / .5); const [X, Y] = P(x, y, 28), s = 15 * P.S; c.fillStyle = "#c92c12"; c.fillRect(Math.round(X - s), Math.round(Y - s), s * 2, s * 2); }
  /* you can hear it from the front */
  else if (k < .3 && still) { c.textBaseline = "alphabetic"; c.font = "700 54px Jost"; for (const [w, x, y, s] of [["tock", 300, 190, n ? q * gap : 9], ["tick", 440, 250, q > BOUNCE ? (q - BOUNCE) * gap : 9]]) { const a = Math.max(0, 1 - s / .42) * (1 - k / .3); if (a > 0) { c.globalAlpha = a * .8; c.fillStyle = "#13204d"; c.fillText(w, x + (n % 2) * 90, y - (1 - a) * 22); } } c.globalAlpha = 1; }
}
