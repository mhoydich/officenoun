/* the picture of a card: for showing somebody, and for the film. it draws on any canvas and knows nothing about the page. CC0 */
import { ALL, SIDE, clock, first, lines, place, short, words } from "./deck.js";

export const COLORS = ["#ffb81f", "#79d3bd", "#ff9fb0", "#8fb4ff", "#ff7a5c", "#c9b5ff"];
const TINTS = "041401301340441404134044303243431413140434024301010310154143103024354143", TOPS = "egfdfchjdckddfhfecgbebfcefddgcffffgeeeehlheefdccgcfecfhfcdfdekdheegdehde";
export const tint = (p) => COLORS[Number(TINTS[p])];
/* the row a party hat sits on, so it's on somebody's head and not over their face */
export const top = (p) => TOPS.charCodeAt(p) - 97;
export const HATS = 72, ACROSS = 16;
export const W = 1080, H = 1350;
const NAVY = "#13204d", DEEP = "#0b1533", CREAM = "#ffeecb", SUN = "#ffb81f", PAPER = "#fbf8f0";

const cell = (c, sheet, p, x, y, z) => { c.imageSmoothingEnabled = false; c.drawImage(sheet, (p % ACROSS) * 32, Math.floor(p / ACROSS) * 32, 32, 32, Math.round(x), Math.round(y), 32 * z, 32 * z); };
const font = (c, px, w = 700) => { c.font = `${w} ${px}px Jost, Futura, "Avenir Next", sans-serif`; };
const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
/* words in a box: as few lines as they need, and smaller if a word won't go */
export function wrap(c, text, px, most, least = 14) {
  for (; ; px -= 1) {
    font(c, px); const out = []; let line = "";
    for (const w of text.split(" ")) { const next = line ? line + " " + w : w; if (c.measureText(next).width > most && line) { out.push(line); line = w; } else line = next; }
    out.push(line); if (px <= least || (out.every((l) => c.measureText(l).width <= most) && out.length <= 4)) return { px, out };
  }
}
const lay = (c, text, px, x, y, most, f) => { const t = wrap(c, text, px, most), gap = t.px * 1.12; c.fillStyle = f; c.textAlign = "center"; c.textBaseline = "alphabetic"; font(c, t.px); t.out.forEach((l, i) => c.fillText(l, x, y + t.px * .36 + (i - (t.out.length - 1) / 2) * gap)); };

/* card: { kind, picks, marks }. extra: say (the big words), foot (the small ones), drop(i) from 0 to 1 while one's landing, hop(i) in pixels, hats */
export function draw(c, sheet, card, extra = {}) {
  const { kind, picks, marks } = card, won = lines(marks), lit = new Set(extra.hats === false ? [] : won.flat()), M = 36, G = 14, S = (W - M * 2 - G * (SIDE - 1)) / SIDE, Y = 208;
  c.fillStyle = DEEP; c.fillRect(0, 0, W, H);
  const say = extra.say ?? "new year’s eve bingo"; c.textAlign = "left"; c.textBaseline = "alphabetic"; let px = 104; for (font(c, px); c.measureText(say).width > W - M * 2 - 8; font(c, px)) px -= 2; c.fillStyle = CREAM; c.fillText(say, M + 2, 138);
  for (let i = 0; i < ALL; i++) {
    const x = M + (i % SIDE) * (S + G), y = Y + Math.floor(i / SIDE) * (S + G), p = place(kind, picks[i]), text = words(kind, picks[i]), d = extra.drop?.(i) ?? 1, on = marks[i] && d > 0;
    if (!on) { box(c, x, y, S, S, 16, PAPER); lay(c, text, 37, x + S / 2, y + S / 2, S - 26, NAVY); continue; }
    if (lit.has(i)) box(c, x - 7, y - 7, S + 14, S + 14, 22, SUN);
    c.save(); c.beginPath(); c.roundRect(x, y, S, S, 16); c.clip(); c.fillStyle = tint(p); c.fillRect(x, y, S, S);
    const z = 5, fall = d < 1 ? (1 - d) * (1 - d) * -S : 0, up = extra.hop?.(i) ?? 0, ny = y + S - 32 * z - 62 + fall - up; cell(c, sheet, p, x + S / 2 - 16 * z, ny, z);
    if (lit.has(i)) cell(c, sheet, HATS + (i % 4), x + S / 2 - 16 * z, ny + (top(p) - 32) * z, z);
    c.fillStyle = NAVY; c.fillRect(x, y + S - 62, S, 62); lay(c, text, 24, x + S / 2, y + S - 32, S - 16, CREAM);
    c.fillStyle = NAVY; c.textAlign = "left"; font(c, 28); c.fillText(short(marks[i]), x + 14, y + 36); c.restore();
  }
  const b = first(marks), n = marks.filter(Boolean).length, foot = extra.foot ?? (b ? `bingo at ${clock(b.at)}` : n ? `${n} so far` : "four in a line is bingo");
  c.textAlign = "right"; font(c, 40, 500); c.fillStyle = CREAM; c.fillText("officenoun.xyz/bingo", W - M - 2, H - 44); const room = W - M * 2 - c.measureText("officenoun.xyz/bingo").width - 40;
  c.textAlign = "left"; px = 52; for (font(c, px); c.measureText(foot).width > room; font(c, px)) px -= 1; c.fillStyle = SUN; c.fillText(foot, M + 2, H - 44);
}
