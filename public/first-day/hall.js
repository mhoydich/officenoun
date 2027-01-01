/* one long hall with everybody in it. all in squares: eight pixels each when you're walking, seven when they're all in, sixteen when somebody wants a word */
import { grid } from "/returns/art.js";
export const draw = (p) => grid({ body: p.body, head: p.head, glasses: p.glasses }), YOU = { body: "yellow", head: "egg", glasses: "square blue" }, BELL = { body: "gold", head: "bell", glasses: "square blue" };
const sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, WALLS = [["#79d3bd", "#73cbb5"], ["#ffb3bd", "#ffabb6"], ["#8fb4ff", "#88acf8"], ["#ffc94a", "#ffc23a"], ["#f2d7a6", "#eccd97"]];
export const FIRST = 152, GAP = 66, wall = (i) => WALLS[((i % 5) + 5) % 5], place = (i) => FIRST + GAP * i; const EDGE = FIRST - 33;
const put = (R, g, x, y, flip) => g.forEach((r, j) => r.forEach((q, i) => { if (q) R(x - 16 + (flip ? 31 - i : i), y - 32 + j, 1, 1, q); }));
function carpet(R, x0, x1, y0, y1) { R(x0, y0, x1 - x0, y1 - y0, "#33488f"); R(x0, y0 - 2, x1 - x0, 3, "#fffaf0"); R(x0, y0 + 1, x1 - x0, 1, "#26387a"); for (let x = Math.floor(x0 / 3) * 3; x < x1; x += 3) for (let y = y0 + 3; y < y1; y += 3) { const q = sd(x * 1.73 + y * 9.1); if (q > .8) R(x + Math.floor(sd(x + y * 3.3) * 3), y + Math.floor(q * 30) % 3, 1, 1, q > .9 ? "#4a62b5" : "#2a3c7d"); } }
/* your things, in a box */
function box(R, x, y) { R(x + 9, y - 13, 15, 11, "#c98a4a"); R(x + 9, y - 13, 15, 2, "#a86d38"); R(x + 12, y - 21, 1, 8, "#2e7d57"); R(x + 10, y - 23, 3, 3, "#3fa06a"); R(x + 13, y - 20, 3, 3, "#3fa06a"); R(x + 18, y - 18, 4, 5, "#fffaf0"); R(x + 22, y - 17, 1, 3, "#fffaf0"); }
/* every room holds two people, with one thing on the wall between them. there are six, and then they start again */
const WALL = [
  (R, x, y) => { R(x - 17, y - 54, 34, 28, "#fffaf0"); R(x - 15, y - 52, 30, 24, "#bfe3f2"); for (let i = 0; i < 6; i++) R(x - 14 + i * 5, y - 33 - sd(i * 3) * 12, 4, 5 + sd(i * 3) * 12, "#7fa9c4"); R(x - 1, y - 52, 2, 24, "#fffaf0"); R(x - 19, y - 26, 38, 2, "#dcc08f"); },
  (R, x, y) => { R(x - 9, y - 50, 18, 22, "#a8693a"); R(x - 7, y - 48, 14, 18, "#ff5f3f"); R(x - 4, y - 44, 8, 8, "#ffb81f"); },
  (R, x, y, t) => { R(x - 15, y - 28, 30, 30, "#fffaf0"); R(x - 15, y - 28, 30, 2, "#dbe1f2"); R(x - 13, y - 23, 12, 23, "#e9edf7"); R(x + 1, y - 23, 12, 23, "#e9edf7"); R(x - 3, y - 13, 1, 4, "#8b93b8"); R(x + 2, y - 13, 1, 4, "#8b93b8"); R(x - 10, y - 44, 14, 16, "#26387a"); R(x - 8, y - 41, 10, 4, "#8fb4ff"); R(x - 6, y - 35, 6, 6, "#13204d"); R(x - 5, y - 32, 4, 3, "#c92c12"); for (let i = 0; i < 3; i++) R(x - 4 + i, y - 47 - ((t * 5 + i * 3) % 7), 1, 2, "#fffaf0"); },
  (R, x, y) => { R(x - 7, y - 9, 14, 11, "#c9644a"); R(x - 8, y - 11, 16, 3, "#a04a36"); for (const [a, b, h] of [[-6, -30, 20], [-1, -37, 27], [4, -28, 18]]) { R(x + a, y + b, 3, h, "#3fa06a"); R(x + a - 2, y + b + 4, 2, 7, "#2e7d57"); R(x + a + 3, y + b + 8, 2, 6, "#57b881"); } },
  (R, x, y) => { R(x - 19, y - 54, 38, 26, "#a9b4c8"); R(x - 17, y - 52, 34, 22, "#fffaf0"); [[-13, 5], [-6, 9], [1, 13], [8, 17]].forEach(([a, h]) => R(x + a, y - 31 - h, 5, h, "#ff5f3f")); R(x - 15, y - 31, 30, 1, "#13204d"); },
  (R, x, y) => { R(x - 17, y - 52, 34, 24, "#a8693a"); R(x - 15, y - 50, 30, 20, "#fffaf0"); for (let i = 0; i < 4; i++) R(x - 12, y - 47 + i * 4, 24 - i * 5, 2, i ? "#8b93b8" : "#13204d"); },
];
/* the one at the end's yours. somebody's left a note on the screen */
function desk(R, x, y) { R(x - 24, y - 28, 52, 4, "#c98a4a"); R(x - 24, y - 24, 52, 1, "#8f5a2c"); R(x - 22, y - 23, 4, 23, "#a86d38"); R(x + 22, y - 23, 4, 23, "#a86d38"); R(x - 14, y - 23, 30, 12, "#b67a42"); R(x + 14, y - 42, 2, 14, "#5b6389"); R(x + 8, y - 43, 13, 5, "#ff5f3f"); R(x + 11, y - 30, 8, 2, "#5b6389"); R(x + 10, y - 38, 9, 1, "#ffe08f"); R(x - 18, y - 43, 20, 13, "#13204d"); R(x - 16, y - 41, 16, 9, "#8fb4ff"); R(x - 10, y - 30, 5, 2, "#13204d"); R(x - 15, y - 40, 7, 7, "#ffe08f"); R(x - 14, y - 38, 5, 1, "#7d5a12"); R(x - 14, y - 36, 4, 1, "#7d5a12"); }
/* going down it. 135 squares across and 120 down */
export function walk(c, { cam = 0, list = [], first = 0, step = 0, hops = [], t = 0, hopBell = 0, hopYou = 0 } = {}) {
  const S = 8, W = 135, H = 120, B = 72, F = 110, R = (x, y, w, h, q) => { c.fillStyle = q; c.fillRect(Math.round((x - cam) * S), Math.round(y * S), Math.ceil(w * S), Math.ceil(h * S)); }, x0 = Math.floor(cam) - 2, x1 = x0 + W + 4;
  for (let n = Math.floor((x0 - EDGE) / 132); EDGE + n * 132 < x1; n++) { const a = EDGE + n * 132, [q, q2] = wall(n + first); R(a, 0, 132, B, q); for (let x = a; x < a + 132; x += 12) R(x, 0, 6, B, q2); R(a - 2, 0, 4, B, "#fffaf0"); }
  for (let n = -1; n * 2 < list.length + 4; n++) { const x = place(n * 2) + GAP / 2; if (n * 2 >= list.length - 1 && x < place(list.length) + 60) continue; if (x > x0 - 24 && x < x1 + 24) WALL[(((n + first) % 6) + 6) % 6](R, x, B - 3, t); }
  carpet(R, x0, x1, B - 2, H); if (list.length) desk(R, place(list.length) + 24, B); list.forEach((p, i) => { const x = place(i); if (x < x0 - 18 || x > x1 + 18) return; R(x - 11, B + 1, 22, 2, "#00000033"); put(R, draw(p), x, B + 2 - (hops[i] || 0)); });
  const b = step ? Math.round(Math.abs(Math.sin(step * Math.PI)) * 2) : 0, b2 = step ? Math.round(Math.abs(Math.cos(step * Math.PI)) * 2) : 0, y = cam + 38, z = cam + 95; R(y - 11, F, 22, 2, "#00000033"); put(R, draw(YOU), y, F + 1 - b - hopYou); box(R, y, F - b - hopYou); R(z - 11, F, 22, 2, "#00000033"); put(R, draw(BELL), z, F + 1 - b2 - hopBell, !step || undefined);
  return { px: (x) => (x - cam) * S, head: (B - 32) * S, bell: [95 * S, (F - 33) * S] };
}
/* somebody wants a word. they're twice the size and there's nobody else about */
export function face(c, p, { wallpaper = 0, hop = 0, H = 960 } = {}) {
  const S = 16, W = 68, hh = H / S, F = hh - 7, R = (x, y, w, h, q) => { c.fillStyle = q; c.fillRect(Math.round(x * S), Math.round(y * S), Math.ceil(w * S), Math.ceil(h * S)); }, [q, q2] = wall(wallpaper);
  R(0, 0, W, hh, q); for (let x = 0; x < W; x += 12) R(x, 0, 6, hh, q2); carpet(R, 0, W, F - 4, hh); R(W / 2 - 12, F, 23, 2, "#00000033"); put(R, draw(p), W / 2, F + 1 - hop); return { head: (F - 32) * S, mid: W / 2 * S };
}
/* everybody at once, under the sign. names is what goes over their heads */
export function party(c, { list, names = [], sign = "welcome, new person", hops = [], H = 960, W = 1080, S = 7, low = 20, sy = 46, sh = 118, wide = 1, by = true } = {}) {
  const w = W / S, hh = H / S, R = (x, y, a, b, q) => { c.fillStyle = q; c.fillRect(Math.round(x * S), Math.round(y * S), Math.ceil(a * S), Math.ceil(b * S)); }, [q, q2] = wall(4), F = Math.round(hh - low), B = F - 44, col = (x) => Math.round(w / 2 + (x - 77) * wide);
  R(0, 0, w, hh, q); for (let x = 0; x < w; x += 16) R(x, 0, 8, hh, q2); carpet(R, 0, w, B - 4, hh);
  /* the sign's as wide as the name needs */ c.font = "700 76px Jost"; let z = 76; while (z > 30 && (c.font = `700 ${z}px Jost`, c.measureText(sign).width > W - 150)) z -= 2; const tw = c.measureText(sign).width, sw = Math.min(W - 60, tw + 90), sx = (W - sw) / 2; c.fillStyle = "#fffaf0"; c.fillRect(sx, sy, sw, sh); c.fillStyle = "#dcc9a0"; c.fillRect(sx, sy, sw, 12); c.fillStyle = "#c92c12"; c.fillRect(sx, sy - 24, 21, 38); c.fillRect(sx + sw - 21, sy - 24, 21, 38); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillText(sign, W / 2, sy + 12 + (sh - 12) / 2 + z * .33);
  const at = [[20, B], [58, B], [96, B], [134, B], [20, F], [134, F]], tags = []; list.slice(0, 6).forEach((p, i) => { const [x, y] = at[i]; R(col(x) - 11, y, 22, 2, "#00000033"); put(R, draw(p), col(x), y + 1 - (hops[i] || 0)); if (names[i]) tags.push([names[i], col(x) * S, (y - 33 - (hops[i] || 0)) * S]); });
  const a = col(57), b = col(100); R(a - 11, F, 22, 2, "#00000033"); put(R, draw(YOU), a, F + 1); box(R, a, F); R(b - 11, F, 22, 2, "#00000033"); put(R, draw(BELL), b, F + 1, true);
  for (const [s, x, y] of tags) tag(c, s, x, y); if (!by) return; c.font = "500 24px Jost"; c.textAlign = "right"; c.fillStyle = "#c3d0f7"; c.fillText("officenoun.xyz/first-day", W - 22, H - 18);
}
function tag(c, s, x, y) { const q = s === "?"; c.font = `700 ${q ? 48 : 38}px Jost`; const w = Math.ceil(c.measureText(s).width) + 26, h = 52; c.fillStyle = q ? "#c92c12" : "#13204d"; c.fillRect(Math.round(x - w / 2), Math.round(y - h), w, h); c.fillStyle = "#fffaf0"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillText(s, x, y - h / 2 + (q ? 17 : 13)); }
/* a square bubble that points down at x. it stays in the picture */
export function says(c, words, x, y, { z = 62, k = 1, W = 1080 } = {}) {
  c.font = `700 ${z}px Jost`; const w = Math.ceil(c.measureText(words).width) + 50, h = Math.round(z * 1.62), a = Math.max(20, Math.min(W - 20 - w, x - w / 2)), b = y - h - 26 + (1 - k) * 14; c.fillStyle = "#13204d"; c.fillRect(a - 7, b - 7, w + 14, h + 14); c.fillRect(x - 19, b + h, 38, 26); c.fillStyle = "#fffaf0"; c.fillRect(a, b, w, h); c.fillRect(x - 12, b + h - 2, 24, 21); c.fillStyle = "#13204d"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillText(words, a + w / 2, b + h / 2 + z * .345);
}
