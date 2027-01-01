/* the ad. t is seconds, 0 to 10. the sign's a painting, whoever's behind the counter is squares */
import { INK, PAPER, who } from "/vision-board/board.js";
import { grid } from "/returns/art.js";
import { END, LONG, ONE, SIGNS, TWO, spot, wrap } from "./ad.js";
export const W = 1080, H = 1350; const NAVY = "#0b1533", CREAM = "#ffeecb", GOLD = "#ffb81f", FEET = H - 44;
const cl = (k) => Math.min(1, Math.max(0, k)), back = (k) => { k = cl(k); const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }, nod = (t, at, len = .24) => { const a = (t - at) / len; return a > 0 && a < 1 ? Math.sin(Math.PI * a) : 0; };
const got = new Map(); export const art = (k) => { if (!got.has(k)) got.set(k, (async () => { const i = new Image(); i.src = new URL(`art/${k}.webp`, import.meta.url).href; await i.decode(); return i; })().catch((e) => { got.delete(k); throw e; })); return got.get(k); };
export const ready = () => Promise.all(["700 60px Jost", "500 30px Jost"].map((f) => document.fonts.load(f)));
const bar = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); }, shade = (c, far = 1) => { c.shadowColor = "rgba(20,14,44,.34)"; c.shadowBlur = 20 * far; c.shadowOffsetX = 8 * far; c.shadowOffsetY = 13 * far; }, flat = (c) => { c.shadowColor = "transparent"; c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0; };
const fit = (c, text, max, room, big, small, most = 3) => { let z = big, L = null; for (; z >= small; z -= 2) { c.font = `700 ${z}px Jost`; L = wrap((s) => c.measureText(s).width, text, max - z * .84, most); if (L && L.length * z * 1.1 + z * .56 <= room) break; L = null; } if (!L) { z = small; c.font = `700 ${z}px Jost`; L = [text]; } return [L, z]; };
function bubble(c, text, x, y, k, max, room) { if (k <= 0 || !text) return; const [L, z] = fit(c, text, max, room, 148, 44), w = Math.ceil(Math.max(...L.map((s) => c.measureText(s).width))) + z * .84, h = Math.round(L.length * z * 1.1 + z * .56), leg = 42, a = Math.round(Math.max(28, Math.min(W - 28 - w, x + (x < 400 ? 60 : 0) - w / 2))), b = Math.round(y - h - leg), e = back(k), o = 8; c.save(); c.translate(x, y); c.scale(e, e); c.translate(-x, -y); bar(c, a - o, b - o, w + o * 2, h + o * 2, INK); bar(c, x - 26, b + h, 52, leg, INK); bar(c, a, b, w, h, PAPER); bar(c, x - 26 + o, b + h - 2, 52 - o * 2, leg - o + 2, PAPER); c.fillStyle = INK; c.textAlign = "center"; c.textBaseline = "alphabetic"; L.forEach((s, i) => c.fillText(s, a + w / 2, b + z * 1.03 + i * z * 1.1)); c.restore(); }
/* the sign hangs on two bits of chain, except the ones that stand on the floor */
const STANDS = new Set(["pole", "bike", "basket", "dog", "horse", "coffee", "flowers", "mortar"]);
const LOW = 486; /* where a hanging one stops, so there's room to talk */
function sign(c, s, pic, t, end) {
  if (!pic) return; const stand = STANDS.has(s.id), big = !stand && !end, boxW = big ? 790 : 440, boxH = stand ? (s.id === "pole" ? 620 : 470) : big ? LOW - 76 : 560, k = Math.min(boxW / s.w, boxH / s.h), w = s.w * k, h = s.h * k, x = big ? W / 2 : 818; c.save();
  if (stand) { const u = back((t - .05) / .3); c.translate(x, FEET + 10); c.scale(1, Math.max(.01, u)); shade(c, .8); c.drawImage(pic, -w / 2, -h, w, h); }
  else { const top = end ? 470 + Math.max(0, (420 - h) * .3) : 76 + (LOW - 76 - h) * .5, y0 = end ? 330 : 0, d = end ? 0 : (1 - back((t - .02) / .34)) * -700; c.translate(x, y0 + d); c.rotate(Math.exp(-t * .6) * Math.sin(t * 3.1 + .6) * .07 + Math.sin(t * 1.3) * .008); c.strokeStyle = "#3a3140"; c.lineWidth = 7; c.setLineDash([13, 7]); for (const q of [-1, 1]) { c.beginPath(); c.moveTo(q * w * .29, -800); c.lineTo(q * w * .29, top - y0 + h * .05); c.stroke(); } c.setLineDash([]); shade(c, .9); c.drawImage(pic, -w / 2, top - y0, w, h); }
  c.restore();
}
export function draw(c, a, pic, t) {
  const s = SIGNS[spot(a.id)], end = t >= END; c.globalAlpha = 1; flat(c); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; bar(c, 0, 0, W, H, s.wall); for (let x = 0; x < W; x += 120) bar(c, x, 0, 60, H, "rgba(255,255,255,.14)"); bar(c, 0, FEET - 64, W, H, "#c98749"); bar(c, 0, FEET - 78, W, 18, PAPER); bar(c, 0, FEET + 4, W, 5, "#bb7a3e");
  sign(c, s, pic, t, end); const up = !STANDS.has(s.id) && !end, S = up ? 16 : 18, x = up ? W / 2 : 300, first = grid(s.p).findIndex((r) => r.some(Boolean)), head = FEET - (32 - first) * S; who(c, s.p, x, FEET, { S, hop: Math.round(Math.max(nod(t, ONE), nod(t, TWO), nod(t, END + .25, .3) * 1.6) * 1.3) * S });
  if (!end) { const top = head - 14, room = top - 42 - (up ? LOW + 22 : 56); bubble(c, a.one, x, top, t < TWO - .15 ? (t - ONE) / .13 : 0, 1000, room); bubble(c, a.two, x, top, (t - TWO) / .13, 1000, room); }
  else { const k = back((t - END) / .22), name = a.name || s.trade, where = a.where || "come and see us."; c.save(); c.translate(0, (1 - k) * -380); bar(c, 0, 0, W, 336, NAVY); c.textAlign = "center"; c.textBaseline = "alphabetic"; let z = 124; for (; z > 40; z -= 2) { c.font = `700 ${z}px Jost`; if (c.measureText(name).width <= W - 80) break; } c.fillStyle = CREAM; c.fillText(name, W / 2, 166 + (z - 124) * .2); let q = 62; for (; q > 30; q -= 2) { c.font = `700 ${q}px Jost`; if (c.measureText(where).width <= W - 80) break; } c.fillStyle = GOLD; c.fillText(where, W / 2, 268); c.restore(); }
  c.font = "500 25px Jost"; c.textAlign = "right"; c.textBaseline = "alphabetic"; c.fillStyle = "#3d1c10"; if (end) c.fillText("this ad was free. officenoun.xyz/your-ad", W - 20, H - 10);
}
export { LONG };
