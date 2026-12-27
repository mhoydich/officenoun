/* draws the desks and the picture people keep · CC0
   one desk is 160 by 104, the same room, lamp and Noun as live-lib/open/board.js draws into the video. */
import { cast, palette } from "./cast.js";
import { seedFor } from "./copied/noun.js";

export const DW = 160, DH = 104;
export const C = { ink: "#13204d", deep: "#0b1533", cream: "#ffeecb", sun: "#ffb81f", coral: "#ff5f3f", red: "#c92c12", navy: "#33488f", blue: "#8fb4ff", paper: "#fffdf6", wood: "#96471f", oak: "#bd6431", dark: "#6e2f14", grey: "#aab0c4", gold: "#d9940f" };
const FONT = "Jost, Futura, system-ui, sans-serif";

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/* the room behind one desk, lamp on or lamp off. drawn once each */
const rooms = {};
function room(lit) {
  if (rooms[lit]) return rooms[lit];
  const cv = sheet(DW, DH), g = cv.getContext("2d");
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const { ink, deep, navy } = C;
  r(0, 0, DW, DH, deep);
  for (let j = 2; j < 100; j++) for (let i = 2; i < DW - 2; i++) {
    let c = lit ? mix(ink, navy, .22) : mix(deep, ink, .55);
    if (lit) {
      const near = Math.hypot((i - 84) * .78, (j - 60) * .95), lamp = Math.hypot((i - 124) * .72, j - 63), half = 11 + (j - 58) * .92, off = Math.abs(i - 124);
      if (near < 92) c = mix(c, mix(navy, C.sun, .16), Math.pow(1 - near / 92, 1.45) * .55);
      if (j >= 58 && i >= 66 && i <= 154 && off < half) c = mix(c, mix(ink, C.cream, .44), Math.min(1, (1 - off / half) * Math.max(.28, 1 - (j - 58) / 72) * .92));
      if (lamp < 82) c = mix(c, mix(ink, C.sun, .34), Math.pow(1 - lamp / 82, 1.65) * .62);
    }
    r(i, j, 1, 1, c);
  }
  const frame = lit ? mix(ink, navy, .55) : mix(deep, ink, .85), star = lit ? mix(C.cream, navy, .35) : mix(C.grey, deep, .65);
  r(8, 12, 26, 42, frame); r(10, 14, 22, 38, deep); r(20, 14, 2, 38, frame); r(10, 32, 22, 2, frame);
  r(14, 19, 2, 2, star); r(26, 24, 2, 2, star); r(15, 42, 2, 2, mix(C.sun, deep, lit ? .45 : .72));
  if (!lit) { const chair = mix(deep, navy, .38), edge = mix(deep, navy, .55); r(42, 68, 36, 32, chair); r(44, 64, 32, 4, chair); r(42, 68, 36, 2, edge); r(42, 68, 2, 32, edge); r(76, 68, 2, 32, edge); }
  const stem = lit ? C.oak : mix(deep, navy, .48), shade = lit ? C.red : mix(ink, navy, .55);
  r(126, 94, 22, 6, lit ? C.gold : mix(deep, navy, .55)); r(130, 92, 14, 2, lit ? C.sun : stem);
  r(136, 62, 4, 30, stem); r(132, 58, 8, 4, stem); r(126, 56, 8, 4, stem);
  r(120, 52, 16, 3, shade); r(116, 55, 22, 4, shade); r(114, 59, 26, 4, lit ? mix(C.red, deep, .35) : ink); r(118, 55, 6, 3, lit ? C.coral : mix(ink, navy, .72));
  if (lit) { r(118, 63, 18, 3, C.sun); r(122, 63, 10, 3, C.cream); r(124, 66, 6, 2, C.paper); }
  r(2, 100, DW - 4, 2, lit ? C.oak : C.dark); r(2, 102, DW - 4, 2, lit ? C.wood : mix(C.dark, deep, .45));
  if (lit) { r(98, 100, 52, 2, mix(C.oak, C.sun, .55)); r(112, 100, 28, 2, mix(C.oak, C.cream, .5)); }
  return (rooms[lit] = cv);
}

/* the whole Noun, 32 squares each way: body, accessory, head, glasses */
function noun(g, name, x, y, k) {
  const q = cast(seedFor(name));
  for (const [, hex] of [q.body, q.acc, q.head, q.glasses]) {
    const b = hex.match(/../g).map((h) => parseInt(h, 16)), [, top, right, , left] = b;
    let i = left, j = top;
    for (let n = 5; n < b.length; n += 2) for (let m = 0; m < b[n]; m++) {
      if (b[n + 1]) { g.fillStyle = "#" + palette[b[n + 1]].replace("#", ""); g.fillRect(x + i * k, y + j * k, k, k); }
      if (++i >= right) { i = left; j++; }
    }
  }
}

/* one desk, with somebody at it or nobody */
export function desk(g, x, y, k, name) {
  g.imageSmoothingEnabled = false;
  g.drawImage(room(!!name), x, y, DW * k, DH * k);
  if (name) noun(g, name, x + 12 * k, y + 4 * k, 3 * k);
}

/* text that gets smaller until it fits */
function fit(g, s, x, y, size, wide, weight = 700) {
  do g.font = `${weight} ${size}px ${FONT}`; while (g.measureText(s).width > wide && (size -= 1) > 8);
  g.fillText(s, x, y);
}

/* the plate under a desk, in the board's colors: dark, gold when finished, blue for an ai */
function plate(g, x, y, k, s) {
  const [rim, back, name, job] = !s ? [mix(C.ink, C.navy, .55), C.ink, C.grey] : s.done ? [C.gold, C.sun, C.deep, C.ink] : s.staff ? [C.navy, C.blue, C.deep, C.ink] : [C.wood, C.ink, C.paper, C.sun];
  const box = (l, t, w, h, c) => { g.fillStyle = c; g.fillRect(x + l * k, y + t * k, w * k, h * k); };
  box(0, 0, DW, 64, C.deep); box(4, 0, 152, 60, rim); box(6, 2, 148, 56, back);
  g.textBaseline = "alphabetic"; g.fillStyle = name;
  if (!s) { g.textAlign = "center"; fit(g, "free", x + 80 * k, y + 37 * k, 21 * k, 140 * k); g.textAlign = "left"; return; }
  g.textAlign = "left";
  fit(g, s.name, x + 12 * k, y + 25 * k, 25 * k, (s.staff ? 100 : 136) * k);
  g.fillStyle = job; fit(g, s.job, x + 12 * k, y + 50 * k, 24 * k, 136 * k);
  if (s.staff) { box(118, 5, 32, 22, C.ink); g.fillStyle = C.paper; g.textAlign = "center"; fit(g, "ai", x + 134 * k, y + 22 * k, 20 * k, 28 * k); g.textAlign = "left"; }
}

/* eight desks, four across and two down: 640 by 336, k times over. page counts from 0 */
export function board(cv, list, page = 0, k = 2) {
  cv.width = 640 * k; cv.height = 336 * k;
  const g = cv.getContext("2d"), at = new Map(list.map((s) => [s.seat, s]));
  for (let i = 0; i < 8; i++) {
    const s = at.get(page * 8 + i + 1), x = (i % 4) * DW * k, y = (i >> 2) * 168 * k;
    desk(g, x, y, k, s?.name);
    plate(g, x, y + DH * k, k, s);
  }
}

/* the picture to keep. 1200 by 675, made here and sent nowhere. p is { name, job, finished: [jobs], date } */
export function keepsake(p) {
  const cv = sheet(1200, 675), g = cv.getContext("2d");
  g.fillStyle = C.deep; g.fillRect(0, 0, 1200, 675);
  desk(g, 40, 58, 4, p.name);
  g.fillStyle = C.wood; g.fillRect(40, 474, 640, 143);
  const gold = p.finished.length > 0;
  g.fillStyle = gold ? C.gold : C.wood; g.fillRect(56, 474, 608, 131);
  g.fillStyle = gold ? C.sun : C.ink; g.fillRect(64, 482, 592, 115);
  g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = gold ? C.deep : C.paper;
  const on = (p.on ?? []).slice(0, 2).join(", ");
  if (on) { fit(g, p.name, 360, 548, 68, 560); fit(g, on, 360, 584, 28, 560, 500); } else fit(g, p.name, 360, 565, 84, 560);
  g.textAlign = "left"; g.fillStyle = C.cream;
  fit(g, gold ? "finished" : "worked on", 740, 110, 40, 420, 500);
  const jobs = gold ? p.finished : [p.job], most = jobs.length > 6 ? 5 : 6, size = jobs.length > 3 ? 54 : 72, step = jobs.length > 3 ? 64 : 88;
  g.fillStyle = C.sun;
  let y = 110 + step;
  for (const j of jobs.slice(0, most)) { fit(g, j, 740, y, size, 420); y += step; }
  g.fillStyle = C.cream;
  if (jobs.length > most) fit(g, `and ${jobs.length - most} more`, 740, y - 8, 40, 420, 500);
  fit(g, p.date, 740, 565, 40, 420, 500);
  g.fillStyle = C.blue; fit(g, "officenoun.xyz/open", 740, 612, 32, 420, 500);
  return cv;
}
