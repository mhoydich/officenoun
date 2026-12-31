/* pictures made of what comes out of a hole punch. no page in here, so the film and the tests can use it too */
const { floor, ceil, round, min, max, abs, sin, cos, PI, hypot, sqrt } = Math;
export const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/* the paper cupboard. nothing in here is mixed: every dot is one of these */
export const PAPER = [
  ["white", "#fbfaf5"], ["ivory", "#f4e8ca"], ["canary", "#ffe464"], ["goldenrod", "#f2a92c"], ["buff", "#e6c08c"], ["salmon", "#f39d79"], ["orange", "#ea6426"], ["cherry", "#c52f2b"], ["pink", "#f2a0b4"], ["rose", "#c9496f"], ["kraft", "#a8774a"], ["brown", "#5e3823"],
  ["mint", "#a9d8bb"], ["green", "#3f9560"], ["pine", "#1d4b39"], ["lime", "#b9cc4a"], ["sky", "#a6cbe8"], ["blue", "#3a70b9"], ["navy", "#1b2750"], ["lilac", "#c3aedb"], ["purple", "#5d4287"], ["gray", "#9a9c9f"], ["slate", "#4d5661"], ["black", "#191a1f"],
];
const lin = (v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lab = (r, g, b) => { const l = Math.cbrt(max(0, .4122214708 * r + .5363325363 * g + .0514459929 * b)), m = Math.cbrt(max(0, .2119034982 * r + .6806995451 * g + .1073969566 * b)), s = Math.cbrt(max(0, .0883024619 * r + .2817188376 * g + .6299787005 * b)); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .8086757660 * s]; };
/* browns and grays are what you get when you mix, so we hold them back and let your eye do it */
const SHY = PAPER.map(([n]) => ({ kraft: .013, brown: .016, slate: .016, gray: .013, buff: .003, black: .004 })[n] || 0);
export const RGB = PAPER.map((p) => hex(p[1])); const LIN = RGB.map((c) => c.map(lin)), LAB = LIN.map((c) => lab(...c));

/* how many go across, and where each one lands. the picture is {data, width, height}, like a canvas gives you */
export function plan(pic, { across = 72, shape = 1.25, seed = 1, rich = 1.22 } = {}) {
  const R = rng(seed), step = 1 / across, high = step * sqrt(3) / 2, rows = ceil(shape / high) + 1, cols = across + 1, n = rows * cols, X = new Float32Array(n), Y = new Float32Array(n), C = new Uint8Array(n), turn = new Float32Array(n), from = new Uint16Array(n), err = [new Float32Array((cols + 2) * 3), new Float32Array((cols + 2) * 3)];
  /* stretch it first: the darkest bit is dark and the lightest is light */
  const tone = new Uint32Array(256); for (let i = 0; i < pic.data.length; i += 4) tone[round(pic.data[i] * .3 + pic.data[i + 1] * .59 + pic.data[i + 2] * .11)]++; let lo = 0, hi = 255; const all = pic.data.length / 4; for (let c = 0; lo < 90 && (c += tone[lo]) < all * .01;) lo++; for (let c = 0; hi > 165 && (c += tone[hi]) < all * .006;) hi--; const lift = Uint8ClampedArray.from({ length: 256 }, (_, v) => 255 * min(1, max(0, (v - lo * .8) / (hi - lo * .8))) ** .84);
  const at = (x, y) => { const { data, width: w, height: h } = pic, px = min(w - 1, max(0, floor(x * w))), py = min(h - 1, max(0, floor(y / shape * h))), i = (py * w + px) * 4; return [lin(lift[data[i]]), lin(lift[data[i + 1]]), lin(lift[data[i + 2]])]; };
  for (let r = 0, i = 0; r < rows; r++) {
    const back = r % 2 === 1, now = err[r % 2], next = err[(r + 1) % 2]; next.fill(0);
    for (let k = 0; k < cols; k++, i++) {
      const c = back ? cols - 1 - k : k, x = (c + (back ? .5 : 0)) * step, y = r * high, t = at(x, y), g = t[0] * .3 + t[1] * .59 + t[2] * .11, w = t.map((v, j) => max(0, g + (v - g) * rich) + now[(c + 1) * 3 + j]);
      const [L, a, b] = lab(...w.map((v) => min(1.1, max(0, v)))); let best = 0, far = 1e9; for (let p = 0; p < LAB.length; p++) { const q = LAB[p], d = (q[0] - L) ** 2 * 1.5 + (q[1] - a) ** 2 * 3 + (q[2] - b) ** 2 * 3 + SHY[p] + R() * .0016; if (d < far) { far = d; best = p; } }
      const side = back ? -1 : 1; for (let j = 0; j < 3; j++) { const e = min(.5, max(-.5, w[j] - LIN[best][j])) * .92; now[(c + 1 + side) * 3 + j] += e * .4; next[(c + 1) * 3 + j] += e * .3; next[(c + 1 + (back ? 1 : -1)) * 3 + j] += e * .3; }
      X[i] = x + (R() - .5) * step * .34; Y[i] = y + (R() - .5) * step * .34; C[i] = best; turn[i] = R() * PI * 2; from[i] = floor(R() * 65535);
    }
    now.fill(0);
  }
  const order = Uint32Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return { n, across, step, shape, X, Y, C, turn, from, order, size: step * .615 };
}

/* ---- the dots themselves ---- */
export const make = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const S = 96, HALF = S / 2, DISC = 40; /* one dot, big enough to read */
let sheet = null, bare = null, light = null, dark = null; const WAYS = 24;
/* bits of whatever it was a hole in */
const WORDS = ["approved by", "total due", "per my last", "please initial", "circle back", "section 4(b)", "do not staple", "attn: whoever", "as discussed", "quarterly", "see attached", "page 2 of 9", "re: re: re:", "in triplicate", "signature", "out of office", "by friday", "to be decided", "net 30 days", "all hands", "for your records", "revised again", "if applicable", "draft, final"];
export function cut() {
  if (sheet) return sheet; bare = make(S * WAYS, S * PAPER.length); const g = bare.getContext("2d"), R = rng(41), edge = [];
  PAPER.forEach(([name, h], p) => {
    const [r, gg, b] = RGB[p], dim = r * .3 + gg * .59 + b * .11 < 110, type = dim ? "rgba(255,255,255,.5)" : p === 0 || p === 1 ? "rgba(22,24,34,.88)" : "rgba(24,20,30,.66)";
    for (let w = 0; w < WAYS; w++) {
      const cx = w * S + HALF, cy = p * S + HALF; g.save(); g.translate(cx, cy); g.beginPath(); g.arc(0, 0, DISC, 0, PI * 2); g.fillStyle = h; g.fill(); g.clip();
      /* most were blank, or a bit of a line, or a rule */
      const kind = R(), a = R() * PI * 2; g.rotate(a); if (kind < (dim ? .28 : .56)) { const big = 22 + R() * 34, t = WORDS[floor(R() * WORDS.length)]; g.fillStyle = type; g.font = `${R() < .3 ? 700 : 500} ${big}px Jost,sans-serif`; const wide = g.measureText(t).width, x = -R() * max(0, wide - 60) - 30, y = (R() - .2) * 30; g.fillText(t, x, y); if (big < 40) { g.fillText(WORDS[floor(R() * WORDS.length)], x - 30, y + big * 1.3); g.fillText(WORDS[floor(R() * WORDS.length)], x - 12, y - big * 1.3); } } else if (kind < .74) { g.fillStyle = type; g.globalAlpha = .55; g.fillRect(-60, (R() - .5) * 50, 120, 2.4); if (R() < .5) g.fillRect((R() - .5) * 50, -60, 2.4, 120); g.globalAlpha = 1; }
      g.restore();
    } edge[p] = dim;
  });
  /* the light's always from the top left, whichever way round a dot lands */
  light = [false, true].map((dim) => { const c = make(S, S), l = c.getContext("2d"); l.translate(HALF, HALF); l.beginPath(); l.arc(0, 0, DISC, 0, PI * 2); l.clip(); const v = l.createLinearGradient(-DISC, -DISC, DISC, DISC); v.addColorStop(0, "rgba(255,255,255,.3)"); v.addColorStop(.42, "rgba(255,255,255,0)"); v.addColorStop(.66, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(20,10,30,.24)"); l.fillStyle = v; l.fillRect(-HALF, -HALF, S, S); l.lineWidth = 2.2; l.strokeStyle = dim ? "rgba(255,255,255,.2)" : "rgba(255,255,255,.55)"; l.beginPath(); l.arc(0, 0, DISC - 1, PI * .86, PI * 1.72); l.stroke(); l.strokeStyle = "rgba(20,10,20,.22)"; l.beginPath(); l.arc(0, 0, DISC - 1, -PI * .16, PI * .72); l.stroke(); return c; }); light.for = edge;
  sheet = make(bare.width, bare.height); const t = sheet.getContext("2d"); t.drawImage(bare, 0, 0); for (let p = 0; p < PAPER.length; p++) for (let w = 0; w < WAYS; w++) t.drawImage(light[+edge[p]], w * S, p * S);
  dark = make(S, S); const d = dark.getContext("2d"), v = d.createRadialGradient(HALF, HALF, DISC * .72, HALF, HALF, HALF); v.addColorStop(0, "rgba(12,8,22,.62)"); v.addColorStop(1, "rgba(12,8,22,0)"); d.fillStyle = v; d.fillRect(0, 0, S, S); return sheet;
}
/* one dot, any way round */
export function one1(g, c, way, x, y, s, turn) { g.save(); g.translate(x, y); g.rotate(turn); g.drawImage(bare, way * S, c * S, S, S, -s / 2, -s / 2, s, s); g.restore(); g.drawImage(light[+light.for[c]], x - s / 2, y - s / 2, s, s); }
/* draw it. (cx, cy) is the middle of the view, in picture widths, and one picture width is `wide` pixels. fall(i) says how far in the air a dot still is, 1 to 0, or -1 for not thrown yet */
export function draw(g, p, cx, cy, wide, w, h, { fall = null, back = "#171a2c", fine = 11 } = {}) {
  cut(); g.fillStyle = back; g.fillRect(0, 0, w, h); const r = p.size * wide, k = r / DISC, s = S * k, x0 = cx * wide - w / 2, y0 = cy * wide - h / 2, air = []; let seen = 0;
  const one = (i, up) => { const x = p.X[i] * wide - x0, y = p.Y[i] * wide - y0, c = p.C[i], way = p.from[i] % WAYS; if (up <= 0) { g.drawImage(dark, x - s / 2 + r * .16, y - s / 2 + r * .22, s, s); if (r > fine) one1(g, c, way, x, y, s, p.turn[i]); else g.drawImage(sheet, way * S, c * S, S, S, x - s / 2, y - s / 2, s, s); return; }
    const e = up * up, a = p.turn[i], dx = cos(a) * e * wide * .1, dy = -e * wide * (.34 + .2 * abs(sin(a * 3))), big = 1 + e * 1.5, flip = abs(cos(up * 9 + a * 2)) * .8 + .2; g.globalAlpha = min(1, (1 - up) * 5); g.drawImage(dark, x - s / 2 + r * .16 + dx * .4 + e * r * 3, y - s / 2 + r * .22 + e * r * 4, s, s); g.save(); g.translate(x + dx, y + dy); g.rotate(a + up * 5); g.scale(big, big * flip); g.drawImage(sheet, way * S, c * S, S, S, -s / 2, -s / 2, s, s); g.restore(); g.globalAlpha = 1; };
  for (let j = 0; j < p.n; j++) { const i = p.order[j], x = p.X[i] * wide - x0, y = p.Y[i] * wide - y0; if (x < -s || y < -s || x > w + s || y > h + s) { if (!fall) continue; const u = fall(i); if (u > 0) air.push([i, u]); continue; } const u = fall ? fall(i) : 0; if (u < 0) continue; seen++; if (u > 0) air.push([i, u]); else one(i, 0); }
  for (const [i, u] of air) one(i, u); return seen;
}
/* which dot is under your finger */
export function under(p, x, y) { let best = -1; for (let j = p.n - 1; j >= 0; j--) { const i = p.order[j]; if (hypot(p.X[i] - x, p.Y[i] - y) < p.size) { best = i; break; } } return best; }
