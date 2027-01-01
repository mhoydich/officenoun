/* one player: eight small numbers, a name, and how to draw them. CC0 */
import { ACROSS, COLORS, FIRST, GLASSES, HEADS, LEFT, SHIRTS } from "./parts.js";
export const PADDLES = [["Yellow", "#ffe14a", "#c79f00"], ["Red", "#f3322c", "#a31713"], ["Teal", "#2bb8aa", "#10796e"], ["Pink", "#ff8ac2", "#c64c87"], ["White", "#f8f3e6", "#b7ae98"], ["Black", "#2a2f35", "#0b0d10"], ["Blue", "#2f82ff", "#134fae"], ["Wood", "#cb9150", "#8a5926"], ["Lime", "#b8e42e", "#7ba00d"]];
/* the name on the wall behind you: paper on the dark ones, ink on the pale ones */
export const COURTS = [["Sunrise", 0, "#17473b"], ["Two suns", 0, "#16392b"], ["Lime", 1, "#2a78bd"], ["Target", 0, "#d9502c"], ["Big wave", 1, "#7fbfae"], ["Palm", 1, "#7fb0cf"], ["Sunset", 0, "#e08a62"], ["Arches", 0, "#2b8fb0"], ["Tunnel", 0, "#8fa31f"], ["Teal house", 0, "#1f8f7c"]];
export const SIDES = ["Left side", "Right side", "Either side"];
export const KNOWN = ["the poach", "the soft stuff", "hitting it very hard", "the lob", "getting everything back", "one more game", "saying sorry", "a theory about the wind", "bringing the good balls", "knowing the score"];
const ok = (k, n, skip = []) => [...Array(n).keys()].filter((i) => !skip.includes(i));
/* what there is to choose from, in the order the numbers go in */
export const PICKS = { head: ok("head", HEADS.length, LEFT.head), glasses: ok("glasses", GLASSES.length), shirt: ok("shirt", SHIRTS.length, LEFT.shirt), color: ok("color", COLORS), paddle: ok("paddle", PADDLES.length), court: ok("court", COURTS.length), side: ok("side", SIDES.length), known: ok("known", KNOWN.length) };
export const KEYS = Object.keys(PICKS);
export const label = (k, i) => ({ head: HEADS[i], glasses: GLASSES[i], shirt: SHIRTS[i], color: `${PICKS.color.indexOf(i) + 1} of ${COLORS}`, paddle: PADDLES[i]?.[0], court: COURTS[i]?.[0], side: SIDES[i], known: KNOWN[i] })[k];
export const code = (p) => KEYS.map((k) => p[k]).join(".");
export function decode(s) { const v = String(s ?? "").split("."); if (v.length !== KEYS.length || !v.every((x) => /^\d{1,3}$/.test(x))) return null; const p = {}; KEYS.forEach((k, i) => { p[k] = Number(v[i]); }); return KEYS.every((k) => PICKS[k].includes(p[k])) ? p : null; }
export const anybody = (r = Math.random) => Object.fromEntries(KEYS.map((k) => [k, PICKS[k][Math.floor(r() * PICKS[k].length)]]));
export const step = (p, k, by) => { const l = PICKS[k], n = l.length; return { ...p, [k]: l[(l.indexOf(p[k]) + by + n) % n] }; };
/* what goes on the public board. people read the words, pages read the numbers */
export const imIn = (p) => `I’m in. ${SIDES[p.side]}, known for ${KNOWN[p.known]}. (noun ${code(p)})`;
export const whoIs = (body) => { const m = /^I’m in\. .{4,80} \(noun ([\d.]{15,40})\)$/.exec(String(body ?? "").trim()), p = m && decode(m[1]); return p && imIn(p) === String(body).trim() ? p : null; };
export const makeMine = (p, name, to) => `Please make this one: ${name}. (noun ${code(p)}) It’s for ${to}`;

const cell = (i) => [(i % ACROSS) * 32, Math.floor(i / ACROSS) * 32];
const sheet = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
function tint(src, col) { const c = sheet(src.width, src.height), g = c.getContext("2d"); g.drawImage(src, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; }
/* the whole Noun, 32 by 32, always body, shirt, head and glasses */
export function noun(parts, p) { const c = sheet(32), g = c.getContext("2d"); for (const k of ["color", "shirt", "head", "glasses"]) { const [x, y] = cell(FIRST[k] + p[k]); g.drawImage(parts, x, y, 32, 32, 0, 0, 32, 32); } return c; }
const PAD = [".eeeeeee.", "efffffsse", "effffssfe", "efffssffe", "effssfffe", "efssffffe", "essfffffe", "esffffffe", "efffffffe", ".eefffee.", "...eee...", "...kkk...", "...kwk...", "...kkk...", "...kwk...", "..kkkkk.."];
const BALL = ["..yyy..", ".yoyoy.", "yyyyyyy", "yoyyyoy", "yyyyyyd", ".yoyod.", "..ddd.."];
function pixels(rows, col) { const c = sheet(rows[0].length, rows.length), g = c.getContext("2d"); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== ".") { g.fillStyle = col[ch]; g.fillRect(x, y, 1, 1); } })); return c; }
const pale = (c) => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.5 + 127).toString(16).padStart(2, "0")).join("")}`;
export const paddle = (i) => pixels(PAD, { f: PADDLES[i][1], e: PADDLES[i][2], s: pale(PADDLES[i][1]), k: "#16231f", w: "#f4efe3" });
/* stuck on like a paper cut-out: a shadow on the wall, a paper edge, then the thing itself */
function stick(g, src, x, y, s, edge, drop) {
  const w = src.width * s, h = src.height * s, dark = tint(src, "#071410"), paper = tint(src, "#f4efe3"); g.imageSmoothingEnabled = false;
  if (drop) { g.globalAlpha = 0.36; g.drawImage(dark, x + drop, y + drop * 0.55, w, h); g.globalAlpha = 1; }
  for (let a = 0; a < 16; a++) { const t = (a / 16) * Math.PI * 2; g.drawImage(paper, x + Math.cos(t) * edge, y + Math.sin(t) * edge, w, h); } g.drawImage(src, x, y, w, h); g.imageSmoothingEnabled = true;
}
export const W = 1080, H = 1500, ART = 1320, CELL = 30, OX = 22, OY = ART - 32 * CELL;
const fit = (g, t, font, max, size, min) => { let z = size; do { g.font = font(z); z -= 4; } while (g.measureText(t).width > max && z > min); return z + 4; };
const HEAD = (z) => `800 ${z}px 'Barlow Condensed',sans-serif`;
/* the card. A is { parts, court, date } */
export function draw(g, p, name, A) {
  const word = (name || HEADS[p.head]).toUpperCase(); g.clearRect(0, 0, W, H); g.textAlign = "left"; g.textBaseline = "alphabetic";
  if (A.court) g.drawImage(A.court, 0, 0, W, ART); else { g.fillStyle = COURTS[p.court][2]; g.fillRect(0, 0, W, ART); }
  const z = fit(g, word, HEAD, 1000, 620, 120), m = g.measureText(word), base = Math.min(560, 64 + z * 0.72 + Math.max(0, (430 - z * 0.72) * 0.55)); g.fillStyle = COURTS[p.court][1] ? "#16231f" : "#f4efe3"; g.fillText(word, (W - m.width) / 2 - (m.actualBoundingBoxLeft < 0 ? m.actualBoundingBoxLeft / 2 : 0), base);
  g.save(); g.beginPath(); g.rect(0, 0, W, ART); g.clip();
  stick(g, noun(A.parts, p), OX, OY, CELL, 9, 46); stick(g, paddle(p.paddle), OX + 23 * CELL, OY + 12.6 * CELL, CELL, 9, 30); stick(g, pixels(BALL, { y: "#e9ff3c", o: "#16231f", d: "#b7cc1d" }), OX + CELL * 0.6, OY + 22.4 * CELL, CELL * 0.92, 8, 24); g.restore();
  g.fillStyle = "#f4efe3"; g.fillRect(0, ART, W, H - ART); g.fillStyle = "#16231f"; g.font = HEAD(82); g.fillText(`${SIDES[p.side]}.`, 42, ART + 84); g.font = "600 36px Barlow,sans-serif"; g.fillText(`Known for ${KNOWN[p.known]}.`, 44, ART + 142);
  g.textAlign = "right"; g.font = "600 27px Barlow,sans-serif"; g.fillText("Pickleball Noun", 1038, ART + 52); g.fillStyle = "#586661"; g.font = "500 27px Barlow,sans-serif"; g.fillText(A.date, 1038, ART + 88); if (KNOWN[p.known].length < 21) g.fillText("officenoun.xyz/pickleball", 1038, ART + 142); else g.fillText("officenoun.xyz/pickleball", 1038, ART + 122); g.textAlign = "left";
}
/* which part is under your finger. x and y are card pixels */
export function partAt(x, y) { const cx = (x - OX) / CELL, cy = (y - OY) / CELL; if (y > ART) return "known"; if (cx >= 23 && cy >= 12) return "paddle"; if (cx < 7 || cx > 28 || cy < 1) return "court"; if (cy >= 10.5 && cy <= 16.5) return "glasses"; if (cy < 21) return "head"; return cx >= 8.5 && cx <= 23 ? "shirt" : "court"; }
