/* one thing, and what everybody says it's for, on one picture */
import { grid } from "/returns/art.js";
import { WHO } from "./rules.js";
export const INK = "#13204d", PAPER = "#fffaf0", PEOPLE = { owl: { body: "slimegreen", head: "owl", glasses: "square yellow saturated" }, pencil: { body: "blue sky", head: "pencil tip", glasses: "square red" }, couch: { body: "blue sky", head: "couch", glasses: "square red" } };
export const person = (c, who, x, y, S) => grid(PEOPLE[who]).forEach((r, j) => r.forEach((q, i) => { if (q) { c.fillStyle = q; c.fillRect(x + i * S, y + j * S, S, S); } }));
/* fit a picture in a box, with a bit of shadow under it */
export function stick(c, p, x, y, w, h, { blur = 20, dx = 9, dy = 16, turn = 0 } = {}) { if (!p?.naturalWidth) return; const k = Math.min(w / p.naturalWidth, h / p.naturalHeight), a = p.naturalWidth * k, b = p.naturalHeight * k; c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(turn); c.shadowColor = "rgba(19,32,77,.4)"; c.shadowBlur = blur; c.shadowOffsetX = dx; c.shadowOffsetY = dy; c.drawImage(p, -a / 2, -b / 2, a, b); c.restore(); }
function two(c, text, max) { const w = text.split(" "); if (c.measureText(text).width <= max) return [text]; let best = [text], low = Infinity; for (let i = 1; i < w.length; i++) { const a = [w.slice(0, i).join(" "), w.slice(i).join(" ")], m = Math.max(...a.map((s) => c.measureText(s).width)); if (m < low) { low = m; best = a; } } return best; }
export function card(c, t, pic) {
  const W = 1080, H = 1350; c.fillStyle = t.color; c.fillRect(0, 0, W, H); c.fillStyle = INK; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.font = "700 92px Jost"; c.fillText("what’s this for?", W / 2, 110); stick(c, pic, 90, 146, 900, 570, { turn: -.015 });
  WHO.forEach((w, i) => { const y = 758 + i * 180; c.fillStyle = "#13204d26"; c.fillRect(52, y + 9, 992, 166); c.fillStyle = PAPER; c.fillRect(44, y, 992, 166); person(c, w, 58, y + 6, 5); c.fillStyle = INK; c.textAlign = "left"; let z = 56, l; for (;; z -= 2) { c.font = `700 ${z}px Jost`; l = two(c, t.lines[w], 760); if (z <= 40 || Math.max(...l.map((s) => c.measureText(s).width)) <= 760) break; } l.forEach((s, n) => c.fillText(s, 246, y + 83 + (n - (l.length - 1) / 2) * z * 1.08 + z * .34)); });
  c.font = "500 27px Jost"; c.textAlign = "right"; c.fillStyle = "#13204dcc"; c.fillText("officenoun.xyz/whats-this-for", W - 44, 1332);
}
