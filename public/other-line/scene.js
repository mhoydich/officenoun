/* whole Nouns, in lines */
import { grid } from "/returns/art.js";
import { DEEP, LINES } from "./lines.js";
export const W = 1080, H = 980, ROW = 196;
const cl = (k) => Math.min(1, Math.max(0, k)), io = (k) => { k = cl(k); return k * k * (3 - 2 * k); }, out = (k) => 1 - (1 - cl(k)) ** 3, G = new Map(), N = (l) => { const k = Object.values(l).join(); if (!G.has(k)) G.set(k, grid(l)); return G.get(k); };
const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const man = (c, l, cx, y, z, hop = 0) => { N(l).forEach((r, j) => r.forEach((v, i) => { if (v) { c.fillStyle = v; const X = Math.round(cx + (i - 16) * z), Y = Math.round(y - hop + (j - 32) * z); c.fillRect(X, Y, Math.round(cx + (i - 15) * z) - X, Math.round(y - hop + (j - 31) * z) - Y); } })); };
const HEADS = ["bear", "pie", "flower", "rabbit", "cake", "tiger", "cherry", "robot", "panda", "pizza", "pineapple", "cookie", "film strip", "toaster", "banana", "ring", "noodles", "paintbrush", "satellite", "cheese", "fax machine", "vending machine", "saguaro", "moon", "snowman", "owl", "tuba", "piano", "couch", "crown", "fox"], BODIES = ["peachy a", "teal", "gold", "purple", "green", "red", "magenta", "computerblue", "redpinkish", "slimegreen", "bluegrey", "orange"], SPECS = ["square red", "square black", "square blue", "square yellow saturated"];
export const YOU = { body: "orange", head: "mug", glasses: "square black" };
/* different people every morning */
export function people(rnd = Math.random) { const h = [...HEADS]; for (let i = h.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [h[i], h[j]] = [h[j], h[i]]; } return Array.from({ length: LINES }, (_, l) => Array.from({ length: DEEP }, (_, k) => { const n = l * DEEP + k; return { body: BODIES[(n * 5 + l) % BODIES.length], head: h[n % h.length], glasses: SPECS[(n + l) % 4] }; })); }
const X0 = 860, GAP = 158;
/* s.m when everybody's done, s.who they are, s.you your line (or -1), s.t how long it's been, s.won the line that's done, s.bars 0 to 1, s.count how often each line's been first, s.most */
export function draw(c, s) {
  const { m, who, you, t, won, bars, count, most, clock } = s;
  for (let l = 0; l < LINES; l++) {
    const y = l * ROW, mine = l === you; R(c, 0, y, W, ROW, "#ffeecb"); R(c, 0, y, W, ROW - 10, mine ? "#ffb81f" : "#8fb4ff"); R(c, 0, y + ROW - 40, W, 30, mine ? "#e39a10" : "#6f97ea");
    if (bars < 1) {
      const done = t < 0 ? 0 : m[l].filter((v) => v <= t).length, slide = t < 0 ? 0 : (1 - io((t - (done ? m[l][done - 1] : -9)) / .32)) * -GAP; c.save(); c.beginPath(); c.rect(0, y, W, ROW - 10); c.clip();
      for (let k = DEEP - 1; k >= 0; k--) { const gone = k < done, at = gone ? t - m[l][k] : -1, x = gone ? X0 + out(at / .5) * 420 : X0 - (k - done) * GAP + slide; if (x > 1240) continue; man(c, mine && k === DEEP - 1 ? YOU : who[l][k], x - bars * 1300, y + ROW - 16, 4.9, !gone && Math.abs(slide) > 4 ? Math.abs(Math.sin(clock * 14)) * 8 : 0); }
      R(c, 950 - bars * 1300, y + 96, 130, ROW - 106, "#13204d"); R(c, 940 - bars * 1300, y + 86, 140, 14, "#33488f"); c.restore();
      if (l === won && !bars && t > m[l][DEEP - 1] + .45) { R(c, 640, y + 34, 292, 88, l === you ? "#0b7a5b" : "#c92c12"); c.font = "700 60px Jost"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#fffaf0"; c.fillText("first.", 786, y + 98); }
      if (mine && !bars) { const left = m[l].length - done, x = X0 - (left - 1) * GAP; if (x > 260) { c.font = "700 56px Jost"; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = "#13204d"; c.fillText("you", 30, y + 112); } }
    }
    if (bars > 0) { c.globalAlpha = bars; R(c, 0, y, W, ROW - 10, mine ? "#ffe3a0" : "#c9dafc"); const w = count[l] / Math.max(30, most) * 700; R(c, 160, y + 34, w, ROW - 78, mine ? "#ffb81f" : "#8fb4ff"); man(c, mine ? YOU : who[l][DEEP - 1], 82, y + ROW - 20, 4.4); c.font = "700 74px Jost"; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = "#13204d"; c.fillText(String(count[l]), 160 + w + 20, y + 118); c.globalAlpha = 1; }
  }
}
