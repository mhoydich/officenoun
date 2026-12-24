/* the room: everything that doesn't move, drawn once in daylight colours and then lit two ways (the dark, and what
   the fire adds). coordinates are the channel's (renderer/fire/room.py): the fireplace opening is 420 by 240 at 430,360. */
import { random } from "./flames.js";

export const OX = 430, OY = 360, OW = 420, OH = 240, MANTEL = 306;
const BULB = ["#ff5f3f", "#ffb81f", "#79d3bd", "#8fb4ff", "#ff9fb0"];
export const bulb = (i) => { const x = 14 + i * 38, u = (x % 214) / 214; return [x, Math.floor(9 + 17 * 4 * u * (1 - u)) + 4, BULB[((i % 5) + 5) % 5]]; };

/* two arrangements of the same room: the channel's wide one, and one for a phone held up */
export const WIDE = {
  chimney: [390, 890], win: [36, 42, 346, 200], cal: [1118, 82], sofa: true,
  bounds: [0, 0, 1280, 684],
  nouns: [ /* where each one sits: the left of it and the top, in room units. side: which way the fire is */
    { x: 150, y: 476, side: 1, level: .62 }, { x: 958, y: 340, side: -1, level: .5 }, { x: 1112, y: 340, side: -1, level: .36 },
  ],
};
export const TALL = {
  chimney: [530, 750], win: [320, 62, 506, 236], cal: [790, 112], sofa: false,
  bounds: [310, 0, 970, 838],
  nouns: [{ x: 330, y: 650, side: 1, level: .66 }, { x: 790, y: 650, side: -1, level: .5 }, { x: 560, y: 668, side: -1, level: .42 }],
};

const rect = (c, x0, y0, x1, y1, fill) => { c.fillStyle = fill; c.fillRect(x0, y0, x1 - x0, y1 - y0); };
const line = (c, x0, y0, x1, y1, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
const poly = (c, pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y)); c.closePath(); c.fill(); };
const round = (c, x0, y0, x1, y1, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x0, y0, x1 - x0, y1 - y0, r); c.fill(); };
const circle = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

function brick(c, x0, y0, x1, y1, seed) {
  const r = random(seed * 131), bw = 46, bh = 20;
  rect(c, x0, y0, x1, y1, "#a98a78");
  for (let row = 0, y = y0; y < y1; row++, y += bh) for (let x = x0 - (row % 2 ? bw / 2 : 0); x < x1; x += bw) {
    const a = Math.max(x0, x + 1), b = Math.min(x1, x + bw - 1);
    const col = ["#a8452f", "#9a3d2b", "#b24e33", "#8e3a2c", "#a6492f"][Math.floor(r() * 5)];
    if (b <= a) continue;
    rect(c, a, y + 1, b, Math.min(y1, y + bh - 1), col); rect(c, a, y + 2, b, y + 3, "rgba(255,220,200,.14)");
  }
}

/* v: the edges of what can be seen, in room units */
export function still(c, L, v, date) {
  const [x0, y0, x1, y1] = v;
  rect(c, x0, y0, x1, 596, "#6d7fa6");
  for (let x = Math.floor(x0 / 64) * 64; x < x1; x += 64) rect(c, x, y0, x + 28, 610, "#687aa0");
  rect(c, x0, 596, x1, 610, "#d9c8a8");
  rect(c, x0, 610, x1, y1, "#96603c");
  const r = random(3);
  for (let y = 610, k = 0; y < y1; k++, y += Math.min(30, 16 + k * 3)) {
    line(c, x0, y, x1, y, "#6e4228", 2);
    for (let x = Math.floor(x0 / 230) * 230 + Math.floor(r() * 200); x < x1; x += 230) line(c, x, y, x, y + Math.min(30, 16 + k * 3), "#6e4228", 2);
  }
  /* a rug */
  poly(c, [[372, 634], [908, 634], [952, 668], [328, 668]], "#c65a48");
  c.strokeStyle = "#ffcf86"; c.lineWidth = 2; c.beginPath(); c.moveTo(388, 640); c.lineTo(892, 640); c.lineTo(920, 662); c.lineTo(360, 662); c.closePath(); c.stroke();
  /* chimney and surround */
  const [ca, cb] = L.chimney;
  brick(c, ca, Math.floor((y0 - MANTEL) / 20) * 20 + MANTEL, cb, MANTEL, 11);
  line(c, ca, y0, ca, MANTEL, "#5e2a20", 4); line(c, cb, y0, cb, MANTEL, "#5e2a20", 4);
  brick(c, 340, MANTEL + 26, 940, 604, 12);
  rect(c, OX - 14, OY - 16, OX + OW + 14, OY, "#4a2a22");
  for (let x = OX - 14; x < OX + OW + 14; x += 20) rect(c, x, OY - 16, Math.min(x + 18, OX + OW + 14), OY - 3, ["#8e3a2c", "#7c3226"][Math.floor(x / 20) % 2]);
  rect(c, OX - 6, OY, OX + OW + 6, OY + OH, "#3a2420");
  rect(c, 318, 600, 962, 628, "#b8a594"); rect(c, 318, 600, 962, 605, "#d5c4b0");
  for (let x = 318; x < 962; x += 92) line(c, x, 606, x, 628, "#8f7d6e", 2);
  rect(c, 318, 628, 962, 633, "#6e5f54");
  /* the mantel */
  rect(c, 318, MANTEL, 962, MANTEL + 18, "#a4683c"); rect(c, 318, MANTEL, 962, MANTEL + 4, "#cd915a"); rect(c, 330, MANTEL + 19, 950, MANTEL + 27, "#7a4a2a");
  /* lanyards, hung like stockings */
  [[364, "#c92c12", 76], [402, "#2f8f78", 92], [878, "#33488f", 92], [916, "#d99410", 76]].forEach(([x, col, drop], i) => {
    const y = MANTEL + 24;
    line(c, x - 13, y, x - 1, y + drop - 40, col, 6); line(c, x + 13, y, x + 1, y + drop - 40, col, 6);
    rect(c, x - 5, y + drop - 44, x + 5, y + drop - 36, "#c7ccd6");
    round(c, x - 16, y + drop - 36, x + 16, y + drop + 8, 4, col); round(c, x - 13, y + drop - 33, x + 13, y + drop + 5, 2, "#f4efe2");
    rect(c, x - 9, y + drop - 27, x + 9, y + drop - 12, ["#8fb4ff", "#ff9fb0", "#79d3bd", "#ffb81f"][i]);
    line(c, x - 10, y + drop - 6, x + 10, y + drop - 6, "#4a5070", 2); line(c, x - 10, y + drop, x + 4, y + drop, "#4a5070", 2);
  });
  /* the mug, the cards, a tree made of sticky notes, the desk bell */
  round(c, 452, MANTEL - 40, 486, MANTEL, 6, "#fbf8f0");
  c.strokeStyle = "#fbf8f0"; c.lineWidth = 6; c.beginPath(); c.arc(486, MANTEL - 22, 10, -1.57, 1.57); c.stroke();
  rect(c, 452, MANTEL - 26, 486, MANTEL - 17, "#ff5f3f");
  [[522, 36, 46, "#fbf8f0"], [566, 44, 34, "#ffb81f"], [618, 32, 42, "#ff9fb0"]].forEach(([x, w, h, col], k) => {
    poly(c, [[x, MANTEL - h], [x + w, MANTEL - h + 3], [x + w - 2, MANTEL], [x + 2, MANTEL]], col);
    const cx = x + w / 2, cy = MANTEL - h / 2 - 2;
    if (k === 0) poly(c, [[cx - 9, cy + 9], [cx, cy - 12], [cx + 9, cy + 9]], "#2f8f78");
    else if (k === 1) circle(c, cx, cy, 9, "#c92c12");
    else { line(c, x + 7, cy - 5, x + w - 7, cy - 5, "#33488f", 3); line(c, x + 9, cy + 5, x + w - 11, cy + 5, "#33488f", 3); }
  });
  let y = MANTEL - 15;
  [4, 3, 2, 1].forEach((row, n) => {
    for (let i = 0; i < row; i++) { const x = 726 - row * 10 + i * 20; poly(c, [[x, y - 17], [x + 18, y - 18], [x + 19, y], [x + 1, y]], ["#6fc46a", "#4fae62", "#85d172"][(n + i) % 3]); }
    y -= 17;
  });
  rect(c, 718, MANTEL - 14, 734, MANTEL, "#a4683c"); rect(c, 721, y - 6, 731, y + 4, "#ffd54a");
  rect(c, 796, MANTEL - 8, 848, MANTEL, "#2a2f45");
  c.fillStyle = "#d9c178"; c.beginPath(); c.ellipse(822, MANTEL - 8, 22, 26, 0, Math.PI, 2 * Math.PI); c.fill();
  rect(c, 819, MANTEL - 42, 825, MANTEL - 34, "#d9c178"); circle(c, 822, MANTEL - 44, 6, "#efe0a8");
  /* a calendar, open at the right day */
  const [kx, ky] = L.cal;
  line(c, kx + 46, ky - 20, kx + 20, ky, "#2a2f45", 2); line(c, kx + 46, ky - 20, kx + 72, ky, "#2a2f45", 2);
  rect(c, kx, ky, kx + 92, ky + 108, "#fbf8f0"); rect(c, kx, ky, kx + 92, ky + 28, "#c92c12");
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fbf8f0"; c.font = "700 17px Jost, Futura, sans-serif"; c.fillText(date.month, kx + 46, ky + 15);
  c.fillStyle = "#13204d"; c.font = "700 58px Jost, Futura, sans-serif"; c.fillText(date.day, kx + 46, ky + 68);
  if (L.sofa) {
    round(c, 950, 424, 1300, 566, 30, "#3f8f86"); line(c, 1108, 436, 1108, 500, "#2f716a", 4);
    round(c, 944, 496, 1300, 548, 16, "#55aaa0"); rect(c, 944, 540, 1300, 622, "#35807a"); round(c, 926, 466, 966, 612, 16, "#4a9a91");
    rect(c, 940, 622, 952, 640, "#4a2a1a"); rect(c, 1262, 622, 1274, 640, "#4a2a1a");
    /* a stool for the one who sees to the fire */
    round(c, 166, 636, 296, 656, 8, "#a4683c"); rect(c, 180, 656, 192, 682, "#7a4a2a"); rect(c, 270, 656, 282, 682, "#7a4a2a");
  } else {
    for (const n of L.nouns) { /* a cushion each */
      round(c, n.x + 4, n.y + 148, n.x + 156, n.y + 176, 14, "#35807a"); round(c, n.x + 10, n.y + 144, n.x + 150, n.y + 162, 9, "#55aaa0");
    }
  }
  /* the window frame */
  const [wx0, wy0, wx1, wy1] = L.win;
  rect(c, wx0 - 10, wy0 - 10, wx1 + 10, wy1 + 4, "#e6d8ba");
  /* the wire the lights hang on */
  c.strokeStyle = "#1c2036"; c.lineWidth = 2; c.beginPath();
  for (let x = Math.floor(x0 / 214) * 214 - 214; x <= x1 + 6; x += 6) { const u = (((x % 214) + 214) % 214) / 214; c[x > Math.floor(x0 / 214) * 214 - 214 ? "lineTo" : "moveTo"](x, y0 + 9 + 17 * 4 * u * (1 - u)); }
  c.stroke();
}

/* out of the window: night over the sea, the airport's lights, the moon, a palm. these don't take the firelight */
export function view(c, L) {
  const [x0, y0, x1, y1] = L.win, w = x1 - x0, h = y1 - y0, horizon = h - 38, r = random(8);
  c.save(); c.translate(x0, y0); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  for (let y = 0; y < h; y += 8) { const u = y / h; rect(c, 0, y, w, y + 8, `rgb(${14 + 30 * u},${24 + 42 * u},${52 + 60 * u})`); }
  for (let i = 0; i < 38; i++) { const x = 2 + r() * (w - 5), y = 3 + r() * (horizon - 30); rect(c, x, y, x + 2, y + 2, r() < .7 ? "#beaa96" : "#ebebeb"); }
  circle(c, 58, 40, 30, "#445270"); circle(c, 58, 40, 22, "#faeccd");
  for (const [cx, cy, rr] of [[50, 34, 5], [66, 46, 4], [62, 29, 3]]) circle(c, cx, cy, rr, "#e8d6b4");
  rect(c, 0, horizon, w, h, "#142442");
  for (let i = 0; i < 46; i++) { const y = horizon + 2 + r() * (h - horizon - 5), x = 58 + (r() - r()) * (8 + (y - horizon)); rect(c, x, y, x + 4 + r() * 6, y + 2, "#82a0aa"); }
  for (let x = Math.min(150, w * .5); x < w - 4; x += 11) { const y = horizon - 2 + (r() * 3 | 0) - 1; rect(c, x, y, x + 3, y + 3, ["#ffb43c", "#ebe1d2", "#ffc850", "#eb6464"][r() * 4 | 0]); }
  /* the palm */
  const ink = "#0a101e", px = Math.min(98, w * .52);
  c.strokeStyle = ink; c.lineWidth = 7; c.lineCap = "round"; c.beginPath();
  for (let i = 0; i <= 11; i++) { const u = i / 11; c[i ? "lineTo" : "moveTo"](px + 16 * (1 - u) ** 2, h - u * 98); }
  c.stroke();
  const cx = px, cy = h - 98;
  for (const [ang, ln] of [[-175, 46], [-140, 42], [-105, 30], [-65, 34], [-30, 44], [5, 40], [168, 30]]) {
    const t = ang * Math.PI / 180, pts = [...Array(9)].map((_, i) => { const u = i / 8; return [cx + Math.cos(t) * ln * u, cy + Math.sin(t) * ln * u + 24 * u * u]; });
    poly(c, [...pts.map(([x, y], i) => [x, y - 7 * Math.sin(Math.PI * i / 8)]), ...pts.map(([x, y], i) => [x, y + 3 * Math.sin(Math.PI * i / 8) + (i % 2 ? 3 : 0)]).reverse()], ink);
  }
  c.restore();
}
export function frame(c, L) {
  const [x0, y0, x1, y1] = L.win, mid = (x0 + x1) / 2;
  rect(c, mid - 3, y0, mid + 3, y1, "#968a7a");
  rect(c, x0 - 18, y1, x1 + 18, y1 + 12, "#c8b496"); rect(c, x0 - 18, y1 + 9, x1 + 18, y1 + 12, "#867460");
}

/* how much firelight reaches a place */
export function light(x, y) {
  const d = ((x - 640) / 470) ** 2 + ((y - 500) / (y < 500 ? 300 : 250)) ** 2;
  let l = 1.3 / (1 + 1.6 * d ** 1.15);
  if (y >= 604) l *= 1 + .35 * Math.exp(-(((x - 640) / 300) ** 2));
  return Math.min(l, 1.15);
}

const sheetOf = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
/* the room for one size of screen, twice over: in the dark, and what the fire adds to it. S: pixels to a room unit, at OXP, OYP */
export function lit(W, H, S, OXP, OYP, L, date) {
  const base = sheetOf(W, H), b = base.getContext("2d"), v = [-OXP / S, -OYP / S, (W - OXP) / S, (H - OYP) / S];
  b.setTransform(S, 0, 0, S, OXP, OYP); still(b, L, v, date);
  const dark = sheetOf(W, H), d = dark.getContext("2d");
  d.drawImage(base, 0, 0); d.globalCompositeOperation = "multiply"; d.fillStyle = "rgb(72,77,101)"; d.fillRect(0, 0, W, H); d.globalCompositeOperation = "source-over";
  /* how far the firelight gets, worked out small and stretched */
  const lw = 160, lh = Math.max(2, Math.round(lw * H / W)), map = sheetOf(lw, lh), m = map.getContext("2d"), im = m.createImageData(lw, lh);
  for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
    const ux = ((x + .5) / lw * W - OXP) / S, uy = ((y + .5) / lh * H - OYP) / S;
    let l = light(ux, uy); if (uy < MANTEL && ux > L.chimney[0] && ux < L.chimney[1]) l *= .78; if (uy > MANTEL + 19 && uy < MANTEL + 30 && ux > 318 && ux < 962) l *= .75;
    im.data.set([179 * l, 112 * l, 56 * l, 255], (y * lw + x) * 4);
  }
  m.putImageData(im, 0, 0);
  const add = sheetOf(W, H), a = add.getContext("2d");
  a.drawImage(base, 0, 0); a.globalCompositeOperation = "multiply"; a.drawImage(map, 0, 0, W, H); a.globalCompositeOperation = "source-over";
  /* the night outside doesn't care about the fire */
  d.setTransform(S, 0, 0, S, OXP, OYP); view(d, L);
  a.setTransform(S, 0, 0, S, OXP, OYP); a.fillStyle = "#000"; a.fillRect(L.win[0], L.win[1], L.win[2] - L.win[0], L.win[3] - L.win[1]);
  return { dark, add, v };
}

/* the wire in-tray in front of the fire, seen a little from above. drawn at 344 by 66 */
export function tray(c) {
  const w = 344, h = 66, steel = "#a0a5aa", shine = "#f0ece8", dim = "#5c5a60";
  line(c, 28, 8, w - 29, 8, dim, 3); line(c, 28, 8, 6, 26, steel, 3); line(c, w - 29, 8, w - 7, 26, steel, 3);
  for (let x = 20; x < w - 14; x += 24) line(c, x, 27, x + (w / 2 - x) * .05, h - 5, steel, 2);
  line(c, 4, 26, w - 5, 26, shine, 4); line(c, 14, h - 4, w - 15, h - 4, steel, 4); line(c, 4, 26, 14, h - 4, steel, 4); line(c, w - 5, 26, w - 15, h - 4, steel, 4);
  const x = w / 2 - 34; rect(c, x, 33, x + 68, 60, "#ffeecb"); c.strokeStyle = "#1e283c"; c.lineWidth = 2; c.strokeRect(x, 33, 68, 27);
  c.fillStyle = "#13204d"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "700 23px Jost, Futura, sans-serif"; c.fillText("IN", w / 2, 47);
}
