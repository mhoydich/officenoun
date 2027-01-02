/* one plant. it's the stripy one from the front of henri rousseau's "the equatorial jungle", 1909, and if it's watered enough you get the rest of it. the monkeys are from his "tropical forest with monkeys", 1910. both are at the national gallery of art, and so are the cans and the pot, which are from the index of american design. all of it's anybody's. cc0 */
import { PEOPLE, N, bubble, ready } from "/not-at-home/house.js";
import { who } from "/vision-board/board.js";
export const W = 1080, H = 1220, TOP = 130, FEET = 1306, POT = 655, LONG = 2.6;
/* where every bit goes: across, down, wide, high, and the spot it grows from */
const PIECES = {snake: [489, 854, 333, 383, 654, 1208], snake2: [141, 820, 415, 430, 352, 1221], snake3: [0, 834, 214, 407, 44, 1211], grass: [0, 985, 1080, 342, 539, 1298], agave: [672, 409, 408, 866, 943, 1235], reeds: [0, 386, 337, 784, -11, 1140], green: [526, 518, 356, 651, 675, 1140], pale: [15, 446, 596, 694, 187, 1110], heart: [283, 152, 454, 622, 509, 744], teal: [945, 57, 135, 1112, 1156, 1140], tree: [479, 0, 540, 752, 825, 722], top: [312, 0, 768, 249, 1275, -296], palm: [0, 0, 355, 562, -193, 185], dead: [145, 228, 252, 407, 288, 605]}, TOOLS = {can: [256, 214], ewer: [170, 143], bucket: [150, 242], dipper: [230, 89], fire: [132, 239], pot: [138, 145]}, HOME = {hang: [358, 79, 187, 338], upside: [585, 177, 158, 246], langur: [402, 404, 316, 312], ape: [818, 928, 200, 383]};
/* the order it comes up in */
export const STEPS = ["snake", "snake2", "snake3", "grass", "agave", "green", "reeds", "pale", "dead", "heart", "teal", "tree", "top", "palm", "jungle", "ape", "hang", "langur", "upside"], CANS = ["can", "ewer", "dipper", "fire", "bucket"], ALL = STEPS.indexOf("jungle") + 1;
const BACK = ["palm", "top", "teal", "dead", "tree", "heart", "reeds", "pale", "green", "agave", "snake3", "snake2", "grass", "snake"], I = {};
const get = (k) => (I[k] ||= new Promise((ok) => { const i = new Image(); i.onload = () => { I[k] = i; ok(); }; i.onerror = () => { delete I[k]; ok(); }; i.src = new URL(`${k}.webp`, import.meta.url); }));
/* only what's needed to draw it this big, and the next bit along */
export const load = (n, cans = []) => Promise.all([ready(), ...["pot", "snake", ...cans, ...(n >= ALL ? STEPS.slice(ALL - 1, n + 1) : STEPS.slice(0, n + 1))].map(get)]);
const cl = (x) => Math.max(0, Math.min(1, x)), ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, up = (x) => { x = cl(x) - 1; return 1 + 2.5 * x ** 3 + 1.5 * x * x; }, lerp = (a, b, k) => a + (b - a) * k, pic = (c, k, ...a) => { if (I[k] instanceof Image && I[k].naturalWidth) c.drawImage(I[k], ...a); };
function bit(c, k, s) { if (s <= 0) return; if (HOME[k]) { const [x, y, w, h] = HOME[k], drop = (1 - s) * (k === "ape" ? 420 : -420); pic(c, k, x, y + drop, w, h); return; } const [x, y, w, h, bx, by] = PIECES[k]; c.save(); c.translate(bx, by); c.scale(s, s); pic(c, k, x - bx, y - by, w, h); c.restore(); }
function sprinkle(c, t, x, y) { for (let i = 0; i < 9; i++) { const q = (t - i * .07) / .34; if (q < 0 || q > 1) continue; c.fillStyle = "#8fd3ff"; c.fillRect(Math.round(lerp(x, POT + (i % 3 - 1) * 16, q)) - 6, Math.round(lerp(y, FEET - 128, q * q)) - 9, 12, 18); } }
/* somebody with a can, coming in and going out again. u goes from 0 to 1. they hold it out far enough that it never gets in front of their face */
function caller(c, u, me, t) {
  if (u <= 0 || u >= 1) return; const [w, h] = TOOLS[me.can], far = w * .407 + h * .29 - w / 2, out = ease((u - .72) / .28), x = lerp(-170, 549 - w - far, ease(u / .34)) - out * 620, tip = u < .34 || u > .72 ? Math.round(Math.abs(Math.sin(t * 15))) * 9 : 0, tilt = Math.min(ease((u - .34) / .07), 1 - ease((u - .66) / .07)), side = me.can === "ewer" || me.can === "dipper" ? -1 : 1, s = out > 0 ? -1 : 1, X = x + s * (80 + w / 2 + far), Y = FEET - 104 - tip - tilt * 56;
  who(c, me.who, Math.round(x), FEET, { S: 9, flip: out > 0, hop: tip }); c.save(); c.translate(X, Y); c.scale(s * side, 1); c.rotate(tilt * .62 * side); pic(c, me.can, -w / 2 - 22, -h / 2 - 22, w + 44, h + 44); c.restore(); if (u > .4 && u < .8) sprinkle(c, (u - .4) * LONG, X + w / 2 - 8, Y + 8);
}
/* s: { t, n: how many bits are up, grow: when the last one started, night, caller: { at, who, can }, here: [{ who, x, flip, hop }], say: [{ x, lines, at, till, z, mid }] } */
export function garden(c, s) {
  const { t, n, night } = s, g = s.grow === undefined ? 1 : calm(s) ? 1 : (t - s.grow) / .42, all = n >= ALL, k = (i) => (i < n - 1 ? 1 : i === n - 1 ? up(g) : 0); c.save(); c.translate(0, -TOP); c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  c.fillStyle = night ? "#4357a6" : "#ffd98a"; c.fillRect(0, 0, W, 1400); c.fillStyle = night ? "#3c4f9b" : "#fbcf78"; for (let x = 0; x < W; x += 120) c.fillRect(x, 0, 60, 1400); c.fillStyle = night ? "#5d4468" : "#8a5a36"; c.fillRect(0, FEET - 60, W, 200); c.fillStyle = night ? "#8c9bdc" : "#fffaf0"; c.fillRect(0, FEET - 76, W, 18); c.fillStyle = "#0000001a"; c.fillRect(0, FEET - 6, W, 5);
  if (!all || (n === ALL && g < 1)) for (const b of BACK) { const i = STEPS.indexOf(b); if (b === "snake") bit(c, b, n ? lerp(.62, 1, k(0)) : .62); else bit(c, b, all ? 1 : k(i)); }
  if (all) { c.globalAlpha = n === ALL ? cl(g) : 1; pic(c, "jungle", 0, 0, W, 1290); c.globalAlpha = 1; for (const b of STEPS.slice(ALL, n)) bit(c, b, k(STEPS.indexOf(b))); }
  { const [w, h] = TOOLS.pot; pic(c, "pot", POT - w / 2 - 22, FEET + 6 - h - 22, w + 44, h + 44); } for (const p of s.here || []) who(c, p.who, p.x, FEET, { S: 9, flip: !!p.flip, hop: Math.round((p.hop || 0) * 2) * 9 }); if (s.caller) caller(c, (t - s.caller.at) / LONG, s.caller, t);
  if (night) { c.fillStyle = "rgba(11,18,60,.34)"; c.fillRect(0, 0, W, 1400); }
  for (const q of s.say || []) { const a = (t - q.at) / .13; if (a >= 0 && t < q.till) bubble(c, q.lines, q.x, FEET - 300, calm(s) ? 1 : a || .01, { z: q.z || 62, mid: q.mid ?? q.x }); }
  c.restore();
}
const calm = (s) => !!s.calm;
export { PEOPLE, N, who };
