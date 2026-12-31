/* the corner. 216 by 270 little squares, the same two judges, and a wet road */
import { PUFF, STAR } from "./dust.js";
export const W = 216, H = 270, TAU = Math.PI * 2, NAVY = "#13204d", DEEP = "#0b1533", CREAM = "#ffeecb", SUN = "#ffb81f", CORAL = "#ff5f3f", MINT = "#79d3bd", SKY = "#8fb4ff", PINK = "#ff9fb0", VIO = "#b79bff", HOT = "#ff4f8b";
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, { sin, cos, exp, round, floor, PI, abs, min, max } = Math;
const rgb = (c) => (typeof c === "string" ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c);
export const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((x, i) => round(x + (b[i] - x) * t)); }, css = (c) => (typeof c === "string" ? c : `rgb(${c.join(",")})`);
export const make = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
/* whole squares only: a box, an oval and a line, with no soft edges */
export const box = (c, x0, y0, x1, y1, col) => { x0 = round(x0); y0 = round(y0); c.fillStyle = css(col); c.fillRect(x0, y0, round(x1) - x0 + 1, round(y1) - y0 + 1); };
export function oval(c, x0, y0, x1, y1, col) { c.fillStyle = css(col); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 + .35, ry = (y1 - y0) / 2 + .35; for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) { const k = 1 - ((y - cy) / ry) ** 2; if (k <= 0) continue; const h = rx * Math.sqrt(k), a = Math.ceil(cx - h), b = floor(cx + h); if (b >= a) c.fillRect(a, y, b - a + 1, 1); } }
export function line(c, x0, y0, x1, y1, col, w = 1) { x0 = round(x0); y0 = round(y0); x1 = round(x1); y1 = round(y1); c.fillStyle = css(col); const o = floor((w - 1) / 2), dx = abs(x1 - x0), dy = -abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { c.fillRect(x0 - o, y0 - o, w, w); if (x0 === x1 && y0 === y1) break; const q = 2 * e; if (q >= dy) { e += dy; x0 += sx; } if (q <= dx) { e += dx; y0 += sy; } } }
export const dot = (c, x, y, col) => { c.fillStyle = css(col); c.fillRect(round(x), round(y), 1, 1); };

/* a thing drawn four times too big, then turned, then made of squares */
export class Big {
  constructor(w, h, ox, oy, K = 4) { Object.assign(this, { w, h, ox, oy, K, cv: make(w * K, h * K) }); this.c = this.cv.getContext("2d", { willReadFrequently: false }); this.c.lineJoin = "round"; }
  wipe() { this.c.clearRect(0, 0, this.cv.width, this.cv.height); return this; }
  P(pts, col) { const c = this.c, K = this.K; c.fillStyle = css(col); c.beginPath(); pts.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"]((x + this.ox) * K, (y + this.oy) * K)); c.fill(); return this; }
  R(x, y, w, h, col) { const K = this.K; this.c.fillStyle = css(col); this.c.fillRect((x + this.ox) * K, (y + this.oy) * K, w * K, h * K); return this; }
  E(x, y, rx, ry, col) { const c = this.c, K = this.K; c.fillStyle = css(col); c.beginPath(); c.ellipse((x + this.ox) * K, (y + this.oy) * K, rx * K, ry * K, 0, 0, TAU); c.fill(); return this; }
  L(pts, col, w = 1) { const c = this.c, K = this.K; c.strokeStyle = css(col); c.lineWidth = w * K; c.beginPath(); pts.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"]((x + this.ox) * K, (y + this.oy) * K)); c.stroke(); return this; }
  put(c, x, y, angle = 0, about = [0, 0], scale = 1) { const ax = about[0] + this.ox, ay = about[1] + this.oy; c.save(); c.imageSmoothingEnabled = false; c.translate(round(x) + ax * scale, round(y) + ay * scale); c.rotate(-angle * PI / 180); c.scale(scale / this.K, scale / this.K); c.drawImage(this.cv, -ax * this.K, -ay * this.K); c.restore(); }
}
export const turn = (x, y, deg) => { const a = deg * PI / 180; return [x * cos(a) + y * sin(a), -x * sin(a) + y * cos(a)]; };

/* letters, as squares */
const JP = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP","Yu Gothic",system-ui,sans-serif', APART = /^[\u0020-\u024f\u0370-\u04ff\u1e00-\u1eff\u2010-\u2030\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]*$/, seen = new Map();
const desk = make(8, 8), dc = desk.getContext("2d", { willReadFrequently: true });
function letter(s, size, font) {
  dc.font = font; const w = Math.ceil(dc.measureText(s).width) + size * 2, h = size * 3; if (desk.width < w || desk.height < h) { desk.width = max(desk.width, w); desk.height = max(desk.height, h); }
  dc.clearRect(0, 0, desk.width, desk.height); dc.font = font; dc.fillStyle = "#000"; dc.textBaseline = "alphabetic"; dc.fillText(s, size, size * 2); const d = dc.getImageData(0, 0, w, h).data; let a = w, b = -1; const on = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 112) { on[y * w + x] = 1; if (x < a) a = x; if (x > b) b = x; }
  return b < 0 ? { w: max(3, floor(size / 4)), h, get: () => 0 } : { w: b - a + 1, h, get: (x, y) => on[y * w + x + a] };
}
export function mask(text, size, jp = false) {
  const key = `${size}|${jp}|${text}`; if (seen.has(key)) return seen.get(key);
  const font = `700 ${size}px ${jp ? "" : "Jost,"}${JP}`, parts = (APART.test(text) ? [...text] : [text]).map((s) => letter(s, size, font)), w = parts.reduce((n, p) => n + p.w + 1, -1), h = size * 3; let on = new Uint8Array(w * h), X = 0, a = h, b = -1;
  for (const p of parts) { for (let y = 0; y < h; y++) for (let x = 0; x < p.w; x++) if (p.get(x, y)) { on[y * w + X + x] = 1; if (y < a) a = y; if (y > b) b = y; } X += p.w + 1; }
  if (b < 0) { a = 0; b = 0; } on = on.slice(a * w, (b + 1) * w); const m = { w, h: b - a + 1, on, at: (x, y) => x >= 0 && y >= 0 && x < w && y <= b - a && on[y * w + x] }; if (seen.size > 160) seen.clear(); seen.set(key, m); return m;
}
export const stand = (m) => { const on = new Uint8Array(m.w * m.h), w = m.h, h = m.w; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.at(x, y)) on[x * w + y] = 1; return { w, h, on, at: (x, y) => x >= 0 && y >= 0 && x < w && y < h && on[y * w + x] }; };
export function stamp(c, m, x, y, col) { c.fillStyle = css(col); for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (m.on[j * m.w + i]) { let n = 1; while (i + n < m.w && m.on[j * m.w + i + n]) n++; c.fillRect(round(x) + i, round(y) + j, n, 1); i += n; } }
function tube(m, color, k) { const cv = make(m.w, m.h), c = cv.getContext("2d"), a = mix("#1a1020", color, k), b = mix(a, "#ffffff", .55 * k); stamp(c, m, 0, 0, a); c.fillStyle = css(b); for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) if (m.at(x, y) && m.at(x - 1, y) && m.at(x + 1, y) && m.at(x, y - 1) && m.at(x, y + 1)) c.fillRect(x, y, 1, 1); return cv; }
/* the light a sign throws */
function bloom(list) {
  const h = 160, ch = [0, 1, 2].map(() => new Float32Array(W * h)); for (const [m, X, Y, color] of list) { const q = rgb(color); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.at(x, y)) { const i = (Y + y) * W + X + x; if (X + x >= 0 && X + x < W && Y + y < h && Y + y >= 0) q.forEach((v, k) => { ch[k][i] = v; }); } }
  const R = 4; for (const a of ch) for (let pass = 0; pass < 3; pass++) { const t = new Float32Array(W * h); for (let y = 0; y < h; y++) { let s = 0; for (let x = -R; x < W; x++) { if (x + R < W) s += a[y * W + x + R]; if (x - R - 1 >= 0) s -= a[y * W + x - R - 1]; if (x >= 0) t[y * W + x] = s / 9; } } for (let x = 0; x < W; x++) { let s = 0; for (let y = -R; y < h; y++) { if (y + R < h) s += t[(y + R) * W + x]; if (y - R - 1 >= 0) s -= t[(y - R - 1) * W + x]; if (y >= 0) a[y * W + x] = s / 9; } } }
  const cv = make(W, h), c = cv.getContext("2d"), im = c.createImageData(W, h); for (let i = 0; i < W * h; i++) { for (let k = 0; k < 3; k++) im.data[i * 4 + k] = floor(floor(ch[k][i] / 10) * 10 * .62); im.data[i * 4 + 3] = 255; } c.putImageData(im, 0, 0); return cv;
}

const TALL = "十点満点"; /* ten out of ten */
export function street({ wall, name, c1 = HOT, c3 = MINT, frame = SKY, road, shine = 1 }) {
  const still = make(W, H), c = still.getContext("2d"); box(c, 0, 0, W, H, DEEP); for (let y = 0; y < 60; y++) box(c, 0, y, W, y, mix("#0b1022", "#2a2a66", min(1, floor(y / 6) * 6 / 54)));
  for (const [x, y0, h, s] of [[14, 50, 30, 1], [158, 50, 22, -1]]) { for (let i = 0; i < h; i++) { const X = x + round(sin(i / h * 1.4) * 3 * s); box(c, X, y0 - i, X + 1, y0 - i, "#0b1022"); } const X = x + round(sin(1.4) * 3 * s), Y = y0 - h; for (const a of [-2.9, -2.4, -1.9, -1.2, -.6, -.1, .25, 3]) for (let k = 0; k < 13; k++) for (const e of [0, 1]) dot(c, X + round(cos(a) * k), Y + e + round(sin(a) * k * .7 + k * k * .045), "#0b1022"); }
  c.imageSmoothingEnabled = false; c.drawImage(wall, 4, 46);
  let size = 23, m; do m = mask(name, --size); while (size > 9 && m.w > 174); const nx = max(8, 8 + round((178 - m.w) / 2)), ny = 44 - m.h, on = tube(m, c1, 1), off = tube(m, c1, .35);
  const sx = 192, sy = 20, tall = [...TALL].map((ch, i) => { const q = mask(ch, 15, true); return { m: q, x: sx + floor((16 - q.w) / 2), y: sy + 1 + i * 16 + floor((15 - q.h) / 2), on: tube(q, c3, 1), off: tube(q, c3, .45) }; }), hh = 16 * tall.length; box(c, sx - 3, sy - 3, sx + 18, sy + hh + 3, frame); box(c, sx - 2, sy - 2, sx + 17, sy + hh + 2, "#07090f");
  box(c, 0, 184, W, 190, "#4b4a63"); box(c, 0, 184, W, 184, "#6a6985"); box(c, 0, 191, W, 193, "#2b2a3e"); for (let x = 20; x < W; x += 34) line(c, x, 184, x - 3, 190, "#3c3b52");
  if (road) road(c); else for (let y = 194; y < H; y++) box(c, 0, y, W, y, mix("#141628", "#0a0c17", (y - 194) / 76));
  const g1 = bloom([[m, nx, ny, c1]]), g3 = bloom(tall.map((q) => [q.m, q.x, q.y, c3])), lying = [[nx + 4, m.w - 6, rgb(c1), 0], [190, 20, rgb(c3), 2], [40, 8, rgb(PINK), 3], [130, 10, rgb(CORAL), 4]];
  let flick = false;
  return {
    under(o, t) {
      const u = t % 1; flick = (u > .52 && u < .55) || (u > .6 && u < .615); o.drawImage(still, 0, 0);
      for (const [x, y, p] of STAR) if (sin(TAU * (t + p)) > -.6 && y < 33) dot(o, x, y, p < .3 ? CREAM : SKY);
      o.drawImage(flick ? off : on, nx, ny); tall.forEach((q, i) => o.drawImage(floor(u * 12) % 8 === i ? q.off : q.on, q.x, q.y));
      const im = o.getImageData(0, 194, W, 76), d = im.data;
      for (const [x, w, col, s] of lying) for (let y = 196; y < H; y++) { const k = (sin(y * .9 + s * 2 + TAU * t * 2) + sin(y * .37 + s - TAU * t)) * .5; if (k <= .05) continue; const sh = round(sin(y * .5 + s) * 3), f = max(0, (1 - (y - 196) / 90) * .42 * k * (flick && s === 0 ? .35 : 1) * shine); for (let X = max(0, x + sh); X < min(W, x + w + sh); X++) { const i = ((y - 194) * W + X) * 4; for (let q = 0; q < 3; q++) d[i + q] += (col[q] - d[i + q]) * f; } }
      o.putImageData(im, 0, 194);
    },
    over(o) { o.save(); o.globalCompositeOperation = "lighter"; o.globalAlpha = flick ? .35 : 1; o.drawImage(g1, 0, 0); o.globalAlpha = 1; o.drawImage(g3, 0, 0); o.restore(); },
  };
}

let sheet = null; export const setNouns = (img) => { sheet = img; };
export const noun = (c, i, x, y) => { c.imageSmoothingEnabled = false; c.drawImage(sheet, i * 32, 0, 32, 32, round(x), round(y), 32, 32); };
export function judge(c, i, x, sign, up, by = 0, jp = false) {
  const y = 152 - round(by); noun(c, i, x, y); if (up <= 0) return; const hx = x + 32, yy = y + 4 + round((1 - min(1, up)) * 9), m = mask(sign, 11, jp);
  box(c, hx - 1, yy + 12, hx, y + 26, "#a8703a"); box(c, hx - 7, yy - 2, hx + 7, yy + 12, NAVY); box(c, hx - 6, yy - 1, hx + 6, yy + 11, "#fbf8f0"); stamp(c, m, hx - floor(m.w / 2), yy + 5 - floor(m.h / 2), "#c92c12");
}
export const hop = (t, ph, on) => (on ? abs(sin(TAU * (t * 2 + ph))) * 2 : 0);
export function smoke(c, t, x0, y0, puff, front, run = 58, rise = 34, tint = null) {
  PUFF.forEach(([p, q, r, s]) => {
    if ((s > .8) !== front) return; const u = (t + p) % 1, x = x0 + u * run * (.45 + q) - (front ? 10 : 0) * q, y = y0 + (front ? 7 : 0) - u * rise * (.3 + r) - q * 5, rad = (3 + u * 13 * (.55 + r * .7)) * (u < .75 ? 1 : (1 - u) / .25) * puff; if (rad < 1 || x - rad > W) return;
    let k = front ? mix("#c9cfe0", "#ffffff", r) : mix("#8d9bc9", "#ffffff", .35 + .5 * r); if (tint) k = mix(k, tint, .35);
    oval(c, x - rad, y - rad * .8, x + rad, y + rad * .8, mix(k, DEEP, .42)); oval(c, x - rad, y - rad * .8 - 1.6, x + rad * .86, y + rad * .62 - 1, mix(k, DEEP, .18)); if (rad > 5) oval(c, x - rad * .66, y - rad * .66, x + rad * .3, y + rad * .1, k);
  });
}
export function sparks(c, t, x0, y0, puff) { if (puff > .3) for (let i = 0; i < 7; i++) { const u = (t * 3 + i / 7) % 1; dot(c, x0 + u * 30, y0 - sin(u * 3) * 9 + i % 3, SUN); } }
/* two lines of rubber, going back the way it came */
export function skid(c, x0, x1, ys, dark = .6, bend = () => 0) { c.fillStyle = `rgba(4,5,10,${dark})`; for (let q = round(x0); q < min(W, x1); q++) for (const [y, h] of ys) { const yy = round(y - bend(q)); if (yy >= 194) c.fillRect(q, yy, 1, h); } }

/* what it was for, let down off the roof */
const wide = (l, size) => { dc.font = `700 ${size}px Jost,${JP}`; return dc.measureText(l).width; };
function lay(words, glue, size, room) { const lines = []; let now = ""; for (const w of words) { const n = now ? now + glue + w : w; if (now && wide(n, size) > room) { lines.push(now); now = w; } else now = n; } if (now) lines.push(now); return lines; }
export function fold(text) {
  const spaced = /\s/.test(text) && !text.split(/\s+/).some((w) => wide(w, 9) > 158), words = spaced ? text.split(/\s+/) : [...text], glue = spaced ? " " : "";
  for (let size = 19; size >= 9; size--) {
    let lines = lay(words, glue, size, 158); if (lines.length > (size > 15 ? 3 : size > 12 ? 4 : 5) || lines.some((l) => wide(l, size) > 160) || lines.length * (size + 2) > 64) continue;
    /* the same number of lines, as even as they'll go, so nobody gets a word on its own */
    for (let room = 154; room > 40; room -= 4) { const l = lay(words, glue, size, room); if (l.length > lines.length || l.some((x) => wide(x, size) > room)) break; lines = l; }
    return { size, lines };
  }
  return { size: 9, lines: [[...text].slice(0, 30).join("")] };
}
export function banner(c, f, k, t) {
  if (k <= 0) return; const full = max(34, f.lines.length * (f.size + 2) + 14), u = k < .36 ? (k / .36) ** 2 : 1 + sin((k - .36) * 11) * .07 * exp(-(k - .36) * 5), h = round(full * u), x0 = 13, x1 = 187, y0 = 51;
  box(c, x0 + 2, y0, x1 + 2, y0 + h + 2, "#0b0d18"); box(c, x0, y0, x1, y0 + h, NAVY); box(c, x0 + 1, y0, x1 - 1, y0 + h - 1, "#fbf8f0"); box(c, x0 + 1, y0, x1 - 1, y0 + 2, "#d9d3c2"); if (k < .5) box(c, x0 - 1, y0 + h - 3, x1 + 1, y0 + h, "#d9d3c2");
  c.save(); c.beginPath(); c.rect(x0, y0 + 2, x1 - x0, h - 3); c.clip(); const step = f.size + 2, top = y0 + 3 + (full - f.lines.length * step) / 2; f.lines.forEach((l, i) => { const m = mask(l, f.size), base = top + i * step + f.size * .74, asc = m.h - drop(l, f.size); stamp(c, m, x0 + round((x1 - x0 - m.w) / 2), base - asc, NAVY); }); c.restore();
}
/* how far a line hangs below the line it's written on */
function drop(l, size) { const key = `d${size}|${l}`; if (seen.has(key)) return seen.get(key).h; dc.font = `700 ${size}px Jost,${JP}`; const h = max(0, round(dc.measureText(l).actualBoundingBoxDescent || 0)); seen.set(key, { h }); return h; }
