/* the office, furnished by the Cleveland Museum of Art: the chair's from Vienna, about 1904, the table's from Boston, the clock's by Fabergé and the cup's from France. CC0 */
import { noun } from "./man.js";
export const W = 1080, H = 1350, FLOOR = 1170, LAND = 590, G = 2300;
export const STEPS = Array.from({ length: 6 }, (_, k) => ({ x: 88 + 74 * k, y: LAND + (FLOOR - LAND) / 6 * k }));
export const CHAIR = { x: 690, y: 1272, h: 470 }, FACE = [690, 850];
export const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
/* a shadow with the same holes in it as the thing that throws it */
const SHADE = new Map();
function shade(im) { let s = SHADE.get(im); if (s) return s; s = sheet(200, 200); const c = s.getContext("2d"); c.shadowColor = "rgb(12,34,38)"; c.shadowBlur = 18; c.shadowOffsetX = 400; c.drawImage(im, 40 - 400, 40, 120, 120); SHADE.set(im, s); return s; }
/* the light on a plate stays where it is while the plate turns */
let light, soft;
const shine = () => { if (light) return light; light = sheet(200, 200); const c = light.getContext("2d"), g = c.createLinearGradient(30, 30, 170, 170); g.addColorStop(0, "rgba(255,250,230,.16)"); g.addColorStop(.5, "rgba(255,250,230,0)"); g.addColorStop(1, "rgba(6,20,26,.24)"); c.fillStyle = g; c.beginPath(); c.arc(100, 100, 99.5, 0, 7); c.fill(); return light; };
const spot = () => { if (soft) return soft; soft = sheet(200, 200); const c = soft.getContext("2d"), g = c.createRadialGradient(100, 100, 0, 100, 100, 100); g.addColorStop(0, "rgba(8,30,32,.62)"); g.addColorStop(.6, "rgba(8,30,32,.3)"); g.addColorStop(1, "rgba(8,30,32,0)"); c.fillStyle = g; c.fillRect(0, 0, 200, 200); return soft; };
export const under = (c, x, y, w, h, k = 1) => { c.globalAlpha = k; c.drawImage(spot(), x - w / 2, y - h / 2, w, h); c.globalAlpha = 1; };
export function disc(c, im, x, y, r, a, open) { const R = r * 200 / 120; c.save(); c.globalAlpha = .5; c.translate(x + r * .07 + 5, y + r * .1 + 8); c.rotate(a); c.drawImage(shade(im), -R, -R, R * 2, R * 2); c.restore(); c.save(); c.translate(x, y); c.rotate(a); c.drawImage(im, -r, -r, r * 2, r * 2); c.restore(); if (!open) c.drawImage(shine(), x - r, y - r, r * 2, r * 2); }
const put = (c, im, x, y, h) => { const w = h * im.width / im.height; c.drawImage(im, x - w / 2, y - h, w, h); };
/* the chair, the table and whoever's in the chair. hop: how much everything's just jumped */
export function front(c, f, { eye, blink, swing, hop = 0 }) {
  under(c, CHAIR.x + 12, CHAIR.y - 2, 380, 40, .9); under(c, 974, CHAIR.y + 4, 270, 34, .8);
  put(c, f.chair, CHAIR.x, CHAIR.y - hop * .35, CHAIR.h); put(c, f.worktable, 962, CHAIR.y + 6 - hop * .2, 292); put(c, f.clock, 918, CHAIR.y - 262 - hop * .9, 92); put(c, f.cup, 1012, CHAIR.y - 258 - hop * 1.2, 58);
  noun(c, { x: CHAIR.x, y: CHAIR.y - 236, s: 11, eye, blink, legs: 11, hop: Math.round(hop / 4) * 4, swing });
}
/* which way to look to see something at x, y */
export function toward(x, y) { const dx = x - FACE[0], dy = y - FACE[1], low = dy > 130; if (Math.abs(dx) < 110) return low ? "d" : dy < -170 ? "u" : "c"; return (low ? "d" : "") + (dx < 0 ? "l" : "r"); }
