/* the museum of junk: one thing out of somebody's drawer, in a glass case, with a proper label */
import { who } from "/vision-board/board.js";
import { thing, find, number } from "./things.js";
export const W = 1080, H = 1350, INK = "#13204d", PAPER = "#fffaf0";
export const OWL = { head: "owl", body: "purple", accessory: "none", glasses: "square honey" };
const r = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
export const ready = () => Promise.all([document.fonts.load("700 60px Jost"), document.fonts.load("500 30px Jost")]);
const CUT = new Map();
/* drawn once, big enough that every edge lands on a whole pixel, and cut out round the edges */
function cut(id) { if (CUT.has(id)) return CUT.get(id); const t = thing(id), m = 20, o = document.createElement("canvas"); o.width = 34 * m; o.height = 26 * m; const g = o.getContext("2d", { willReadFrequently: true }), fill = (a, b, w, h, f) => { g.fillStyle = f; g.fillRect(Math.round((a + 1) * m), Math.round((b + 1) * m), Math.round(w * m), Math.round(h * m)); };
  const disc = (a, b, rad, f, plain) => { for (const [q, col] of plain ? [[rad, f]] : [[rad + .7, INK], [rad, f]]) for (let j = -Math.ceil(q); j <= Math.ceil(q); j += .5) { const v = Math.round(Math.sqrt(Math.max(0, q * q - j * j)) * 2) / 2; if (v) fill(a - v, b + j, v * 2, .5, col); } };
  t.draw(fill, (a, b, w, h, f) => { fill(a - .6, b - .6, w + 1.2, h + 1.2, INK); fill(a, b, w, h, f); }, disc);
  const px = g.getImageData(0, 0, o.width, o.height).data; let x0 = o.width, x1 = 0, y0 = o.height, y1 = 0; for (let j = 0; j < o.height; j++) for (let i = 0; i < o.width; i++) if (px[(j * o.width + i) * 4 + 3]) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  const r = { o, m, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; CUT.set(id, r); return r; }
/* one of the things, k pixels to a square, with its bottom in the middle at x, y */
export function object(c, id, x, y, k) { const t = cut(id), s = k / t.m; c.drawImage(t.o, t.x, t.y, t.w, t.h, Math.round(x - t.w * s / 2), Math.round(y - t.h * s), Math.round(t.w * s), Math.round(t.h * s)); return t.h * s; }
export function wrap(c, s, max, lines) { const out = []; let a = ""; for (const w of s.split(" ")) { const b = a ? a + " " + w : w; if (a && c.measureText(b).width > max) { out.push(a); a = w; } else a = b; } if (a) out.push(a); return out.length <= lines && out.every((q) => c.measureText(q).width <= max) ? out : null; }
export function scene(c, d, { hop = 0, bare = false } = {}) {
  r(c, 0, 0, W, H, "#1f5f5b"); for (let x = 0; x < W; x += 120) r(c, x, 0, 60, H, "#226862"); r(c, 0, 1262, W, H, "#7a4a2c"); r(c, 0, 1244, W, 18, "#f0c17a");
  /* the lamp */
  const cx = 540; r(c, cx - 5, 0, 10, 62, INK); r(c, cx - 96, 56, 192, 44, INK); r(c, cx - 86, 66, 172, 26, "#f0c17a"); let g = c.createLinearGradient(0, 100, 0, 820); g.addColorStop(0, "rgba(255,236,190,.5)"); g.addColorStop(1, "rgba(255,236,190,.08)"); c.fillStyle = g; c.beginPath(); c.moveTo(cx - 86, 100); c.lineTo(cx + 86, 100); c.lineTo(cx + 470, 800); c.lineTo(cx - 470, 800); c.fill();
  /* the case */
  const x0 = 170, y0 = 150, w = 740, h = 560; r(c, x0 - 11, y0 - 11, w + 22, h + 22, INK); r(c, x0, y0, w, h, "#cbe9e3"); g = c.createLinearGradient(x0, y0, x0 + w, y0 + h); g.addColorStop(0, "rgba(255,255,255,.8)"); g.addColorStop(.5, "rgba(255,255,255,.1)"); g.addColorStop(1, "rgba(255,255,255,.35)"); c.fillStyle = g; c.fillRect(x0, y0, w, h);
  c.fillStyle = INK; c.beginPath(); c.roundRect(cx - 250, y0 + h - 132, 500, 132, [44, 44, 0, 0]); c.fill(); c.fillStyle = "#c92c12"; c.beginPath(); c.roundRect(cx - 240, y0 + h - 122, 480, 122, [35, 35, 0, 0]); c.fill(); c.fillStyle = "#a3210c"; c.beginPath(); c.ellipse(cx, y0 + h - 98, 176, 18, 0, 0, 7); c.fill(); for (const e of [-1, 1]) { c.fillStyle = "#ffcf5a"; c.beginPath(); c.arc(cx + e * 214, y0 + h - 34, 15, 0, 7); c.fill(); }
  if (!bare) object(c, d.pic || find(d.what).id, cx, y0 + h - 96, 17);
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 26; c.beginPath(); c.moveTo(x0 + 30, y0 + 250); c.lineTo(x0 + 250, y0 + 30); c.stroke(); c.lineWidth = 11; c.beginPath(); c.moveTo(x0 + 84, y0 + 262); c.lineTo(x0 + 292, y0 + 54); c.stroke(); c.restore();
  r(c, x0 - 44, y0 + h + 11, w + 88, 44, INK); r(c, x0 - 33, y0 + h + 22, w + 66, 22, "#f5ead4");
  /* the label */
  const lx = 52, ly = 806, lw = 716, lh = 408; c.fillStyle = "rgba(6,20,30,.35)"; c.fillRect(lx + 10, ly + 14, lw, lh); r(c, lx - 9, ly - 9, lw + 18, lh + 18, INK); r(c, lx, ly, lw, lh, PAPER); c.textBaseline = "alphabetic"; c.textAlign = "left"; c.fillStyle = INK; { let z = 92, A, B; const M = lw - 76; for (; z >= 40; z -= 2) { c.font = `700 ${z}px Jost`; A = wrap(c, d.what, M, 2); const q = Math.max(34, Math.round(z * .6)); c.font = `500 ${q}px Jost`; B = d.now ? wrap(c, d.now, M, 2) : []; if (A && B && 26 + A.length * z + (B.length ? 12 + B.length * q * 1.1 : 0) < lh - 112) break; } if (z < 40) { z = 40; } const q = Math.max(34, Math.round(z * .6)), cut = (s, f, n) => { c.font = f; const L = []; let a = ""; for (const ch of s) { if (c.measureText(a + ch).width > M) { L.push(a); a = ch; } else a += ch; } L.push(a); return L.slice(0, n); }; A = A || cut(d.what, `700 ${z}px Jost`, 2); B = B || cut(d.now, `500 ${q}px Jost`, 2); c.font = `700 ${z}px Jost`; A.forEach((s, i) => c.fillText(s, lx + 38, ly + 22 + z * .86 + i * z)); c.fillStyle = "#c92c12"; c.font = `500 ${q}px Jost`; B.forEach((s, i) => c.fillText(s, lx + 38, ly + 34 + A.length * z + q * .86 + i * q * 1.1)); } c.fillStyle = "#5a6590"; c.font = "500 36px Jost"; const loan = d.who ? `On loan from ${d.who}` : "On loan"; let z = 36; while (c.measureText(loan).width > lw - 76 && z > 22) { z -= 1; c.font = `500 ${z}px Jost`; } c.fillText(loan, lx + 38, ly + lh - 72); c.font = "500 30px Jost"; c.fillText(number(d), lx + 38, ly + lh - 30);
  who(c, OWL, 916, 1268, { S: 9, hop });
  c.font = "500 27px Jost"; c.textAlign = "right"; c.fillStyle = "#fffaf0cc"; c.fillText("officenoun.xyz/junk", W - 22, H - 18); }
