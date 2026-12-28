/* the picture: a paper tag with your words on it, tied to a piece of wood. one drawing for the page, the shelf and the file you save */
import { grid } from "../returns/art.js";
export const W = 1080, H = 1350, MOST = 60, NAME = 24;
const INK = "#2a2118", SOFT = "#6d5f4c", FLOOR = 1176, TAG = { x: 58, y: 64, w: 964, h: 312 };

/* smallest first. `at` is the left, the top and the width; `tie` is where the string goes on, as parts of the wood; `who` is the Noun: middle, feet, size */
export const WOOD = [
  { id: "pin", on: "a clothespin", so: "I’d be fine", hangs: true, at: [196, 560, 118], ratio: 520 / 185, tie: [.5, .1], who: [660, FLOOR, 15], by: "Ralph Atkinson", year: "about 1938", no: 21510, was: "Clothes Pin" },
  { id: "paddle", on: "a butter paddle", so: "I’d check my pockets", hangs: true, at: [104, 486, 340], ratio: 820 / 461, tie: [.31, .035], who: [748, FLOOR, 13.5], by: "James Drake", year: "about 1936", no: 21223, was: "Butter Paddle" },
  { id: "shovel", on: "a shovel", so: "I’d move the couch", at: [112, 414, 334], ratio: 1100 / 479, tie: [.5, .045], who: [754, FLOOR, 12], by: "Albert Ryder", year: "about 1938", no: 25900, was: "Wooden Shovel" },
  { id: "sled", on: "a sled", so: "I’d turn the car around", at: [84, 812, 924], ratio: 511 / 1300, tie: [.012, .66], who: [606, 958, 11], by: "Wayne White", year: "about 1940", no: 20023, was: "Sled" },
  { id: "door", on: "a door", so: "I’d miss the flight", at: [70, 392, 576], ratio: 1180 / 867, tie: [.262, .582], who: [832, FLOOR, 9], by: "Fritz Boehmer", year: "about 1938", no: 16052, was: "Zoar Door" },
  { id: "cabinet", on: "a wardrobe", so: "I’d call my mother", at: [190, 396, 432], ratio: 1200 / 662, tie: [.345, .262], who: [806, FLOOR, 7], by: "Grace Bolser", year: "about 1940", no: 18036, was: "Cabinet" },
  { id: "bandwagon", on: "a bandwagon", so: "I’d hire a detective", at: [44, 606, 992], ratio: 801 / 1394, tie: [.052, .1], who: [500, FLOOR + 8, 5], by: "H. Langden Brown", year: "about 1939", no: 20981, was: "Bishop Hill: Bandwagon" },
  { id: "circus", on: "a circus wagon", so: "don’t even say that", at: [62, 366, 952], ratio: 1205 / 1400, tie: [.665, .077], right: true, who: [476, FLOOR + 12, 4], by: "Howard Weld", year: "about 1938", no: 19933, was: "“Age of Chivalry” Circus Wagon" }
];
export const because = (h) => `On ${WOOD[h].on}, because ${WOOD[h].so}.`;

/* on the screen's own pixels, a whole number of them to each of the Noun's, and standing on its feet whatever the size */
function stand(c, n, mx, feet, z) {
  const m = c.getTransform(), k = Math.max(1, Math.round(z * m.a)), left = Math.round(m.e + mx * m.a - 16 * k), top = Math.round(m.f + feet * m.d) - 32 * k;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  grid(n).forEach((row, y) => { for (let x = 0; x < 32;) { const color = row[x]; let e = x + 1; while (e < 32 && row[e] === color) e++; if (color) { c.fillStyle = color; c.fillRect(left + x * k, top + y * k, (e - x) * k, k); } x = e; } });
  c.restore();
}

const got = new Map();
export function load(id) {
  if (!got.has(id)) got.set(id, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { got.delete(id); ok(null); }; i.src = new URL(`wood/${id}.webp`, import.meta.url); }));
  return got.get(id);
}
const FACE = (px, w = 700) => `${w} ${px}px Jost, Futura, "Avenir Next", "Hiragino Sans", "Noto Sans JP", "Noto Sans CJK JP", "PingFang SC", "Microsoft YaHei", "Apple SD Gothic Neo", sans-serif`;

const LEAD = 1.04;
/* words that fit. a long word, or writing without spaces, breaks where it has to */
function lines(c, text, width, height, sizes) {
  const bits = [];
  for (const word of text.split(" ")) {
    const parts = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uac00-\ud7af\uff00-\uffef]/.test(word) ? [...word] : [word];
    parts.forEach((p, i) => bits.push({ t: p, gap: i === 0 && bits.length > 0 }));
  }
  for (const px of sizes) {
    c.font = FACE(px); const out = [""];
    for (const b of bits) {
      const now = out[out.length - 1], next = now + (b.gap && now ? " " : "") + b.t;
      if (c.measureText(next).width <= width || !now) out[out.length - 1] = next;
      else if (/^[、。，．！？!?）」』】ー…]$/.test(b.t)) out[out.length - 1] = next;
      else out.push(b.t);
    }
    if (out.length * px * LEAD <= height && out.every((l) => c.measureText(l).width <= width)) return { px, out };
  }
  const px = sizes[sizes.length - 1]; c.font = FACE(px); const out = [""];
  for (const ch of text) { if (c.measureText(out[out.length - 1] + ch).width > width) out.push(""); out[out.length - 1] += ch; }
  return { px, out: out.slice(0, Math.floor(height / (px * LEAD))) };
}

function string(c, a, b, slack) {
  const mid = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + slack], path = () => { c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(...mid, ...b); };
  c.save(); c.lineCap = "round"; c.strokeStyle = "rgba(60,40,20,.22)"; c.lineWidth = 9; c.translate(5, 7); path(); c.stroke(); c.restore();
  c.save(); c.lineCap = "round"; c.strokeStyle = "#8d6b41"; c.lineWidth = 8.5; path(); c.stroke();
  c.lineCap = "butt"; c.strokeStyle = "#c7a673"; c.lineWidth = 5; c.setLineDash([7, 6]); path(); c.stroke(); c.restore();
}

/* s: { words, how, name, noun }. `drop` runs from 0 to 1 while the wood lands. the pictures have to be loaded already */
export function draw(c, s, art, drop = 1) {
  const k = WOOD[s.how], [x, y0, w] = k.at, h = w * k.ratio, y = y0 - (1 - drop) * 90;
  c.save(); c.fillStyle = "#f2e9da"; c.fillRect(0, 0, W, H); if (art.paper) c.drawImage(art.paper, 0, 0, W, H);

  /* the wood goes on the way the painter's color did, over the paper */
  if (art.wood) {
    if (!k.hangs) { c.save(); c.globalAlpha = .16 * drop; c.fillStyle = "#4a3520"; c.filter = "blur(10px)"; c.beginPath(); c.ellipse(x + w * .5, Math.min(y0 + h, FLOOR) + 4, w * .46, 15, 0, 0, 7); c.fill(); c.restore(); }
    c.save(); c.globalAlpha = Math.min(1, drop * 1.6); c.globalCompositeOperation = "multiply"; c.drawImage(art.wood, x, y, w, h); c.restore();
  }

  /* who it belongs to. a whole Noun, always */
  if (s.noun) {
    const [mx, feet, z] = k.who;
    c.save(); c.globalAlpha = .26; c.fillStyle = "#3a2a18"; c.beginPath(); c.ellipse(mx, feet + 1, z * 8.5, z * 1.15 + 3, 0, 0, 7); c.fill(); c.restore();
    stand(c, s.noun, mx, feet, z);
  }

  /* the tag */
  const { x: tx, y: ty, w: tw, h: th } = TAG, hole = k.right ? tw - 66 : 66, tilt = (k.right ? 1 : -1) * .012, cx = tx + tw / 2, cy = ty + th / 2;
  const turn = (px, py) => { const dx = px - cx, dy = py - cy; return [cx + dx * Math.cos(tilt) - dy * Math.sin(tilt), cy + dx * Math.sin(tilt) + dy * Math.cos(tilt)]; };
  const shape = () => { const cut = 62, r = 12; c.beginPath(); const L = k.right ? r : cut, R = k.right ? cut : r; c.moveTo(L, 0); c.lineTo(tw - R, 0); c.lineTo(tw, k.right ? cut : r); c.lineTo(tw, th - (k.right ? cut : r)); c.lineTo(tw - R, th); c.lineTo(L, th); c.lineTo(0, th - (k.right ? r : cut)); c.lineTo(0, k.right ? r : cut); c.closePath(); };
  c.save(); c.translate(cx, cy); c.rotate(tilt); c.translate(-tw / 2, -th / 2);
  c.save(); c.shadowColor = "rgba(58,38,16,.38)"; c.shadowBlur = 20 * c.getTransform().a; c.shadowOffsetY = 9 * c.getTransform().a; c.fillStyle = "#e9cb97"; shape(); c.fill(); c.restore();
  c.save(); shape(); c.clip(); if (art.paper) { c.globalCompositeOperation = "multiply"; c.globalAlpha = .75; c.drawImage(art.paper, 0, 300, 900, 300, 0, 0, tw, th); } c.restore();
  c.strokeStyle = "rgba(122,84,34,.5)"; c.lineWidth = 2; shape(); c.stroke();
  c.fillStyle = "#b4452c"; c.beginPath(); c.arc(hole, th / 2, 31, 0, 7); c.fill(); c.strokeStyle = "rgba(70,20,10,.35)"; c.lineWidth = 2; c.stroke();
  c.fillStyle = "#4b3a26"; c.beginPath(); c.arc(hole, th / 2, 13, 0, 7); c.fill();
  const left = k.right ? 40 : 122, wide = tw - 162, mid = left + wide / 2, text = s.words || "something", under = 62, fit = lines(c, text, wide, th - under - 26, [116, 108, 100, 92, 86, 80, 74, 69, 64, 60, 56, 52, 48, 44, 40]);
  c.fillStyle = INK; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.font = FACE(fit.px);
  const lh = fit.px * LEAD, top = 16 + (th - under - 18 - lh * fit.out.length) / 2;
  if (!s.words) c.globalAlpha = .28; fit.out.forEach((l, i) => c.fillText(l, mid, top + lh * i + fit.px * .82)); c.globalAlpha = 1;
  let px = 33; const back = s.name ? `If found, please return to ${s.name}` : "If found, please return"; do c.font = FACE(px, 500); while (c.measureText(back).width > wide && --px > 18);
  c.fillStyle = "#6a4e28"; c.fillText(back, mid, th - 32); c.restore();

  /* the string goes from the tag to the wood, over everything */
  const knot = [x + w * k.tie[0], y + h * k.tie[1]], from = turn(tx + hole, cy); string(c, from, knot, 18);
  c.fillStyle = "#8d6b41"; c.beginPath(); c.arc(...knot, 9, 0, 7); c.fill(); c.fillStyle = "#c7a673"; c.beginPath(); c.arc(knot[0] - 1.5, knot[1] - 2, 5, 0, 7); c.fill();

  /* what it says underneath */
  c.textAlign = "center"; c.fillStyle = INK; let p = 41; do c.font = FACE(p, 500); while (c.measureText(because(s.how)).width > 980 && --p > 24); c.fillText(because(s.how), W / 2, 1252);
  c.fillStyle = SOFT; c.font = FACE(30, 500); c.fillText("What don’t you want to lose?  officenoun.xyz/hang-on", W / 2, 1309); c.restore();
}
