/* the same minutes as a picture, so they can go in a group chat */
import { grid } from "/returns/art.js";
import { PENCIL } from "./minutes.js";
export const noun = (c, x, y, s) => grid(PENCIL).forEach((r, j) => r.forEach((col, i) => { if (col) { c.fillStyle = col; c.fillRect(x + i * s, y + j * s, s, s); } }));
/* a line at a time, as many words as fit */
export const wrap = (c, text, w) => { const rows = []; let row = ""; for (const word of text.split(" ")) { const next = row ? `${row} ${word}` : word; if (c.measureText(next).width > w && row) { rows.push(row); row = word; } else row = next; } if (row) rows.push(row); return rows; };
export const ring = (c, x, y, r) => { c.save(); c.globalAlpha = .5; c.strokeStyle = "#c9a06a"; c.lineWidth = r * .07; c.beginPath(); c.arc(x, y, r, .35, 6.1); c.stroke(); c.lineWidth = r * .025; c.beginPath(); c.arc(x, y, r * .9, 2, 5.2); c.stroke(); c.restore(); };
export function paint(c, { mins, night, title = "minutes of last night", only = 9, W = 1080, H = 1350, sheet = [48, 48, 984, 1254], site = "officenoun.xyz/last-night", big = 43 } = {}) {
  const [x, y, w, h] = sheet, font = (z, b = 700) => { c.font = `${b} ${z}px Jost`; }, say = (s, a, b, col, al = "left") => { c.fillStyle = col; c.textAlign = al; c.textBaseline = "alphabetic"; c.fillText(s, a, b); };
  c.fillStyle = "#13204d"; c.fillRect(0, 0, W, H); c.fillStyle = "#0b1533"; c.fillRect(x + 14, y + 14, w, h); c.fillStyle = "#fffaf0"; c.fillRect(x, y, w, h); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); ring(c, x + w - 96, y + 92, 104); c.restore(); c.fillStyle = "#c92c12"; c.fillRect(x, y, 14, h);
  let t = y + 104; font(80); say(title, x + 54, t, "#13204d"); t += 50; font(33); say(night, x + 54, t, "#c92c12"); t += 24; c.fillStyle = "#13204d"; c.fillRect(x + 54, t, w - 108, 5); t += 14;
  const items = mins.items.slice(0, only), room = y + h - 250 - t; let z = big + 2, rows; do { z -= 1; font(z); rows = items.map((i) => ({ what: wrap(c, i.what, w - 190), who: i.who ? wrap(c, `Action: ${i.who}`, w - 190) : [] })); } while (rows.reduce((s, r) => s + (r.what.length + r.who.length) * z * 1.2 + z * .55, 0) > room && z > 22);
  const gap = Math.min(z * .95, (room - rows.reduce((s, r) => s + (r.what.length + r.who.length) * z * 1.2, 0)) / Math.max(1, items.length));
  rows.forEach((r, i) => { t += gap; font(z); say(`${i + 1}`, x + 54, t + z, "#8f98bd"); for (const s of r.what) { t += z * 1.2; say(s, x + 116, t - z * .2, "#13204d"); } for (const s of r.who) { t += z * 1.2; say(s, x + 116, t - z * .2, "#c92c12"); } });
  const f = y + h - 224; c.fillStyle = "#13204d"; c.fillRect(x + 54, f, w - 108, 5); noun(c, x + w - 54 - 192, f + 224 - 192, 6); font(31); say("Any other business", x + 54, f + 50, "#5b6796"); wrap(c, mins.other, w - 400).slice(0, 2).forEach((s, i) => say(s, x + 54, f + 90 + i * 38, "#13204d")); font(34); say(site, x + 54, f + 190, "#33488f");
}
