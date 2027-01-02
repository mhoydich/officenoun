/* three plans and a small warning */
import { R, noun } from "../chairs/room.js";
import { warn } from "./plans.js";
export const W = 1080, H = 1350, TOP = 190, TALL = 312, GAP = 24, INK = "#13204d", PAPER = "#fffaf0";
export async function load() { await Promise.all(["700 60px Jost", "500 40px Jost"].map((f) => document.fonts.load(f))); }
export const which = (y) => { for (let i = 0; i < 3; i++) { const a = TOP + i * (TALL + GAP); if (y >= a && y < a + TALL) return i; } return -1; };
const fit = (c, s, w, z, max, low = 20) => { do c.font = `${w} ${z}px Jost`; while (c.measureText(s).width > max && z-- > low); return z; };
function tick(c, x, y, f) { for (const [i, j] of [[0, 2], [1, 3], [2, 4], [3, 3], [4, 2], [5, 1], [6, 0]]) R(c, x + i * 5, y + j * 5, 7, 9, f); }
/* o: what plans.js offers. hop: three numbers, how far off the ground everybody is */
export function board(c, o, hop = [0, 0, 0]) {
  R(c, 0, 0, W, H, "#79d3bd"); for (let x = 0; x < W; x += 72) R(c, x, 0, 36, H, "#70c9b3"); c.textBaseline = "alphabetic"; c.fillStyle = INK; c.textAlign = "center"; let z = fit(c, `choose your ${o.name}.`, 700, 104, 1000); c.fillText(`choose your ${o.name}.`, W / 2, 84 + z * .36);
  o.plans.forEach((p, i) => {
    const y = TOP + i * (TALL + GAP), best = i === 1, paper = best ? "#ffd76b" : PAPER; R(c, 50, y + 10, 1000, TALL, "#13204d33"); R(c, 40, y, 1000, TALL, INK); R(c, 48, y + 8, 984, TALL - 16, paper); R(c, 48, y + 8, 246, TALL - 16, ["#8fb4ff", "#ff9f7a", "#ffb3c1"][i]);
    noun(c, p.who, 171, y + TALL - 18 - (hop[i] || 0), p.who.z || 7.3, false); c.textAlign = "left"; c.fillStyle = INK;
    c.font = "700 36px Jost"; const pw = Math.ceil(c.measureText(p.price).width) + 36; z = fit(c, p.name, 700, 62, 1008 - 322 - pw - 20); c.fillText(p.name, 322, y + 74); R(c, 1012 - pw, y + 26, pw, 58, i === 1 ? "#c92c12" : INK); c.fillStyle = PAPER; c.font = "700 36px Jost"; c.fillText(p.price, 1012 - pw + 18, y + 67);
    const list = i ? [`everything in ${o.plans[i - 1].name}, and:`, ...p.lines] : p.lines; list.forEach((s, j) => { const v = y + 138 + j * 60, more = i && !j; c.fillStyle = more ? "#4b4a63" : INK; if (!more) { tick(c, 324, v - 27, "#1e6b4f"); c.fillStyle = INK; } fit(c, s, 500, 41, more ? 690 : 640); c.fillText(s, more ? 322 : 374, v); });
    if (best) { c.save(); c.translate(170, y + 4); c.rotate(-.05); R(c, -118, -24, 236, 48, INK); R(c, -112, -18, 224, 36, "#ff5f3f"); c.fillStyle = PAPER; c.font = "700 27px Jost"; c.textAlign = "center"; c.fillText("most popular", 0, 10); c.restore(); }
  });
  c.textAlign = "center"; c.fillStyle = INK; const s = warn(o.name); z = fit(c, s, 700, 42, 1000); c.fillText(s, W / 2, 1254); c.font = "500 31px Jost"; c.fillText(o.small, W / 2, 1304);
}
