/* the wall. one drawing for the page, the film and the picture you keep */
import * as D from "./days.js"; import { words, wrap } from "./hand.js"; import { DOODLE } from "./doodles.js";
export const FACE = { one: ["#14204c", "#1c2b60", "#101a40"], two: ["#17353f", "#1f4450", "#122b34"] };
export const side = (y) => y < 2010 ? "one" : "two";
/* what goes where in one year's piece of wall. everything's in pixels, `unit` is the width of five days */
export function plan(y, last, width, unit = 27, size = 23, most = 1040) {
  const pad = Math.max(Math.round(unit * .55), Math.round((width - most) / 2)), cols = Math.floor((width - pad * 2) / unit), gap = (width - pad * 2 - cols * unit) / Math.max(1, cols), w = unit + gap, tall = unit * 1.02, [a, b] = D.span(y, last), items = [], notes = new Map(D.WALL.filter((x) => x.n >= a && x.n <= b).map((x) => [x.n, x]));
  let x = 0, top = size * 1.75, n = a; items.push({ kind: "year", text: String(y), x: pad, y: size * 1.15 });
  const rn = y === 2008 ? D.nth(2008, 1, 31) : 0;
  const line = () => { if (x > 0) { x = 0; top += tall * 1.3; } };
  while (n <= b) {
    if (n <= rn) { /* the month of roman numerals */
      const t = D.roman(n - a + 1), wd = Math.max(1, Math.ceil((t.length * 5.2 + 5) * (size * .72 / 9) / w)); if (x + wd > cols) line();
      items.push({ kind: "roman", n, text: t, x: pad + x * w, y: top + tall * .82, w: wd * w, h: tall }); x += wd; if (notes.has(n)) note(n); if (n === rn) line(); n++; continue;
    }
    if (x >= cols) line();
    const five = []; const from = a > rn ? a : rn + 1; do { five.push(n); n++; } while (n <= b && (n - from) % 5 && !five.some((d) => notes.has(d) && false));
    items.push({ kind: "five", days: five, x: pad + x * w, y: top, w: unit, h: tall }); x++;
    for (const d of five) if (notes.has(d)) note(d);
  }
  function note(d) {
    line(); const { text, drew } = notes.get(d), art = drew ? size * 3.5 : 0, lines = wrap(text, size, width - pad * 2 - (art ? art + size * .5 : size * .6)), from = top; top += size * (art && lines.length < 2 ? 1 : .12);
    for (const s of lines) { items.push({ kind: "note", n: d, text: s, x: pad, y: top + size * .95 }); top += size * 1.42; }
    if (art) { items.push({ kind: "drew", n: d, drew, x: width - pad - art, y: from + size * .1, w: art }); top = Math.max(top, from + art + size * .3); } top += size * .16;
  }
  line(); return { y, items, width, height: Math.ceil(top + size * .55), unit, size };
}
export function bricks(c, w, h, y, off = 0) {
  const [face, light, dark] = FACE[side(y)], bw = 62, bh = 26, r = D.rnd(y * 77 + 5); c.fillStyle = face; c.fillRect(0, 0, w, h);
  for (let j = -1, t = -off; t < h; j++, t += bh) for (let i = -1; i * bw < w + bw; i++) { const x = i * bw + (((Math.round((t + off) / bh)) & 1) ? bw / 2 : 0), k = r(); c.fillStyle = k < .16 ? light : k > .86 ? dark : face; c.globalAlpha = .55; c.fillRect(x + 1.5, t + 1.5, bw - 3, bh - 3); c.globalAlpha = 1; }
  c.strokeStyle = dark; c.lineWidth = 1.5; c.globalAlpha = .8; c.beginPath(); for (let j = 0, t = -off; t < h; j++, t += bh) { c.moveTo(0, t); c.lineTo(w, t); for (let x = ((Math.round((t + off) / bh)) & 1) ? bw / 2 : 0; x < w; x += bw) { c.moveTo(x, t); c.lineTo(x, t + bh); } } c.stroke(); c.globalAlpha = 1;
}
/* one line of chalk */
export function chalk(c, p, color, wide, back, r, grain = 1) {
  const go = (dx, dy) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0] + dx, q[1] + dy) : c.moveTo(q[0] + dx, q[1] + dy)); if (p.length === 1) c.lineTo(p[0][0] + .1 + dx, p[0][1] + dy); c.stroke(); };
  c.lineCap = c.lineJoin = "round"; c.setLineDash([]); c.strokeStyle = color; c.globalAlpha = .22; c.lineWidth = wide * 1.7; go(0, 0); c.globalAlpha = .93; c.lineWidth = wide; go(0, 0);
  if (grain && wide > 6) { c.strokeStyle = back; c.lineWidth = wide * .16; for (let k = 0; k < 5; k++) { c.globalAlpha = .34; c.setLineDash([wide * .05, wide * (.25 + r() * .7)]); c.lineDashOffset = r() * 40; go((r() - .5) * wide * .74, (r() - .5) * wide * .74); } c.setLineDash([]); }
  else if (grain) { c.strokeStyle = back; c.globalAlpha = .42 * grain; c.lineWidth = wide * .62; c.setLineDash([wide * .18, wide * (.7 + r() * 1.3)]); c.lineDashOffset = r() * 9; go((r() - .5) * wide * .5, (r() - .5) * wide * .5); c.setLineDash([]); }
  c.globalAlpha = 1;
}
/* the five strokes of a five, as lines */
export function five(it, i, r, shake) {
  const { x, y, w, h } = it, j = (k) => (r() - .5) * w * shake * k;
  if (i < 4) { const u = x + w * (.13 + i * .19) + j(.7), t = y + h * .1 + j(.8), b = y + h * .9 + j(.8), lean = j(.6); return [[u + lean, t], [u + lean * .4 + j(.12), (t + b) / 2], [u - lean * .4, b]]; }
  return [[x + w * -.02 + j(.5), y + h * (.72) + j(.6)], [x + w * .4 + j(.2), y + h * .5 + j(.25)], [x + w * .84 + j(.5), y + h * .24 + j(.6)]];
}
export function draw(c, pl, { mark = 0, upto = 1e9, wall = true } = {}) {
  if (wall) bricks(c, pl.width, pl.height, pl.y, 0); const back = FACE[side(pl.y)][0], W = pl.unit * .085;
  for (const it of pl.items) {
    if (it.kind === "year") { const r = D.rnd(pl.y); for (const s of words(it.text, it.x, it.y, pl.size * .92, r, 1)) chalk(c, s, D.CHALK.blue, pl.size * .085, back, r); continue; }
    if (it.kind === "note") { if (it.n > upto) continue; const h = D.hand(it.n), r = D.rnd(it.n * 3 + it.y); for (const s of words(it.text, it.x, it.y, pl.size, r, h.dark ? 2.6 : 1)) chalk(c, s, D.CHALK[h.color === "nail" ? "cream" : h.color], pl.size * .1, back, r); continue; }
    if (it.kind === "drew") { if (it.n > upto) continue; const h = D.hand(it.n), r = D.rnd(it.n), k = it.w / 10; for (const s of DOODLE[it.drew]) chalk(c, s.map(([a, b]) => [it.x + (a + (r() - .5) * .16) * k, it.y + (b + (r() - .5) * .16) * k]), D.CHALK[h.color === "nail" ? "cream" : h.color], pl.size * .1, back, r); continue; }
    if (it.kind === "roman") { if (it.n > upto) continue; const r = D.rnd(it.n); for (const s of words(it.text, it.x, it.y, pl.size * .72, r, .8)) chalk(c, s, it.n === mark ? "#fff" : D.CHALK.cream, W, back, r); continue; }
    it.days.forEach((n, i) => { if (n > upto) return; const h = D.hand(n), r = D.rnd(n), on = n === mark; const s = five(it, i, r, h.shake); if (on) { c.shadowColor = "#ffb81f"; c.shadowBlur = 14; } chalk(c, s, on ? "#fff3cf" : D.CHALK[h.color], W * h.thick * (on ? 1.7 : 1), back, r, on ? 0 : 1); c.shadowBlur = 0; });
  }
}
/* which day is under a finger */
export function under(pl, x, y) {
  let best = 0, far = 1e9; for (const it of pl.items) {
    if (it.kind === "roman") { if (x >= it.x && x < it.x + it.w && y >= it.y - it.h && y < it.y + it.h * .3) return it.n; continue; }
    if (it.kind !== "five" || y < it.y - it.h * .18 || y > it.y + it.h * 1.14 || x < it.x - it.w * .1 || x > it.x + it.w * 1.12) continue;
    it.days.forEach((n, i) => { const u = i < 4 ? it.x + it.w * (.13 + i * .19) : it.x + it.w * .92, d = Math.abs(x - u); if (d < far) { far = d; best = n; } });
  }
  return best;
}
export const where = (pl, n) => { for (const it of pl.items) { if (it.n === n && it.kind === "roman") return it; if (it.days?.includes(n)) return it; } return null; };
