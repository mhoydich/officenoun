/* the drawing: whole Nouns, brown parcels, rings and the picture to save. canvas and svg, flat shapes only. */
import { unpack } from "../pets/pets.js";
import { hash, num, circleOf } from "./rules.js";

export const C = { wall: "#b9d8c6", hole: "#8fbba6", kraft: "#d7ae74", kraft2: "#c4965a", ink: "#1c2744", label: "#fbf3df", red: "#c4301c", brass: "#e0a83a" };
const data = () => window.OfficeStaffData;
const grids = new Map();
/* body, accessory, head, glasses, all 32 by 32 */
export function grid(n) {
  const key = [n.head, n.body, n.accessory, n.glasses].join("|");
  if (!grids.has(key)) {
    const D = data(), g = Array.from({ length: 32 }, () => new Array(32).fill(0));
    for (const [kind, name] of [["bodies", n.body], ["accessories", n.accessory], ["heads", n.head], ["glasses", n.glasses]]) { const part = D.images[kind].find((x) => x[0] === name); if (part) unpack(part[1], g); }
    grids.set(key, g.map((r) => r.map((v) => v ? "#" + D.palette[v] : "")));
  }
  return grids.get(key);
}
const runs = (g, each) => g.forEach((r, y) => { for (let x = 0; x < 32;) { const c = r[x]; let e = x + 1; while (e < 32 && r[e] === c) e++; if (c) each(c, x, y, e - x); x = e; } });
export function nounSvg(n) {
  const by = {}; runs(grid(n), (c, x, y, w) => { by[c] = (by[c] || "") + `M${x} ${y}h${w}v1h${-w}z`; });
  return `<svg viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${Object.entries(by).map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join("")}</svg>`;
}
/* drawn straight onto the screen's own pixels: a whole number of them to each of the Noun's, on whole pixels, whatever the screen */
export function noun(ctx, n, x, y, z) {
  const m = ctx.getTransform(), k = Math.max(1, Math.round(z * m.a)), left = Math.round(m.e + (x + 16 * z) * m.a - 16 * k), top = Math.round(m.f + y * m.d);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  runs(grid(n), (c, i, j, w) => { ctx.fillStyle = c; ctx.fillRect(left + i * k, top + j * k, w * k, k); });
  ctx.restore();
}

/* ---- a parcel on the shelf. four shapes, two browns, all from the id. 120 by 76, sitting on the bottom ---- */
export function parcel(id) {
  const h = hash("parcel:" + id), shape = h % 4, k = (h >>> 3) % 2 ? C.kraft : C.kraft2, dark = k === C.kraft ? C.kraft2 : "#a97c45", w = (h >>> 5) % 16;
  const path = (d, f) => `<path d="${d}" fill="${f}"/>`, twine = (d) => `<path class="twine" d="${d}"/>`, box = (x, y, bw, bh) => path(`M${x} ${y}h${bw}v${bh}h${-bw}z`, k) + path(`M${x + bw - 12} ${y}h12v${bh}h-12z`, dark);
  let art, pin;
  if (shape === 0) { const x = 18 - w / 2, bw = 84 + w, y = 16; art = box(x, y, bw, 60) + twine(`M${x} 46h${bw}M60 ${y}v60M60 ${y}c-16 -14 -20 2 0 0c16 -14 20 2 0 0`); pin = [x + 4, y + 4]; }
  else if (shape === 1) { const x = 8, bw = 104, y = 34 - w / 2, bh = 76 - y; art = box(x, y, bw, bh) + twine(`M${x} ${y + bh / 2}h${bw}M40 ${y}v${bh}M80 ${y}v${bh}`) + path(`M86 ${y + 6}h14v14h-14z`, C.red); pin = [x + 4, y + 4]; }
  else if (shape === 2) { const y = 6 + w / 2, x = 34 - w / 2, bw = 52 + w; art = box(x, y, bw, 76 - y) + twine(`M${x} ${y + 18}h${bw}M${x} 58h${bw}M60 ${y}v${76 - y}`); pin = [x + 4, y + 4]; }
  else { art = path("M16 76C8 52 22 34 48 30L42 12C54 18 66 18 78 12L72 30C98 34 112 52 104 76Z", k) + path("M84 34C102 44 108 60 104 76L88 76C94 62 92 46 84 34Z", dark) + twine("M46 30C56 36 64 36 74 30M58 34C50 52 50 64 54 76M62 34C74 48 76 62 72 76"); pin = [60, 31]; }
  return { svg: `<svg viewBox="0 0 120 76" aria-hidden="true">${art}</svg>`, pin };
}

/* ---- rings ---- */
const cut = (ctx, text, width, most) => {
  const out = []; let line = "";
  /* break at spaces, and after a hyphen */
  for (let [word] of String(text).matchAll(/[^\s-]*-+\s*|[^\s-]+\s*/g)) {
    const joined = line + (line && !line.endsWith("-") ? " " : "") + word.trim(); word = word.trim();
    if (line && ctx.measureText(joined).width <= width) { line = joined; continue; }
    if (line) out.push(line);
    while (ctx.measureText(word).width > width) { const c = [...word]; let i = c.length - 1; while (i > 1 && ctx.measureText(c.slice(0, i).join("")).width > width) i--; out.push(c.slice(0, i).join("")); word = c.slice(i).join(""); }
    line = word;
  }
  if (line) out.push(line);
  if (out.length > most) { out.length = most; let last = out[most - 1]; while (last && ctx.measureText(last + "…").width > width) last = [...last].slice(0, -1).join(""); out[most - 1] = last + "…"; }
  return out;
};
const font = (z, w = 700) => `${w} ${z}px Jost, Futura, "Noto Sans CJK SC", sans-serif`;

/* where everybody stands. members are { noun, name, thing }. `words`: put the names and things on */
export function layout(ctx, members, { width, z, text, words = true, most = 5, minHeight = 0, maxHeight = 1e9, space }) {
  const n = members.length, pad = text * .5, nw = 32 * z;
  let boxW = words ? Math.min(Math.max(nw, text * 8.6), n === 1 ? width : n === 2 ? width * .44 : width * .37) : nw;
  const angle = (i) => (n === 2 ? Math.PI : -Math.PI / 2) + i * Math.PI * 2 / n, gap = space ?? (words ? Math.max(30, text * 2.2) : Math.max(14, text));
  /* two who stand at the same height can't be moved apart by a taller ring (the bottom pair of five), so they get narrower parcels */
  const level = (w) => members.some((_, i) => members.some((__, j) => j > i && Math.abs(Math.sin(angle(i)) - Math.sin(angle(j))) < .01 && Math.abs(Math.cos(angle(i)) - Math.cos(angle(j))) * ((width - w) / 2 - 2) < w + gap));
  if (words && n > 2) while (boxW > Math.max(nw, text * 6) && level(boxW)) boxW -= 2;
  const boxes = members.map((m) => {
    ctx.font = font(text, 500); const name = words ? cut(ctx, m.name, boxW - 4, 2) : [];
    ctx.font = font(text); const thing = words ? cut(ctx, m.thing, boxW - pad * 2 - 4, most) : [];
    return { m, w: boxW, name, thing, h: nw + (words ? name.length * text * 1.25 + thing.length * text * 1.2 + pad * 1.6 + 6 : 0) };
  });
  const tall = Math.max(...boxes.map((b) => b.h)), rx = (width - boxW) / 2 - 2;
  const place = (ry) => boxes.map((b, i) => ({ ...b, x: width / 2 + rx * Math.cos(angle(i)), y: ry * Math.sin(angle(i)) }));
  const clash = (p) => p.some((a, i) => p.some((b, j) => j > i && Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + gap));
  let ry = n === 2 ? tall / 2 + nw * .45 : Math.max(tall * .55, rx * .7);
  /* Nouns on their own go round a plain circle: stretching it until two that are side by side come apart only makes it taller */
  if (words) while (n > 2 && clash(place(ry)) && ry < 4000) ry += 6;
  else if (n > 2) ry = Math.min(rx, Math.max(190, nw * n / 4));
  const extent = (p, r) => n === 2 ? [Math.min(-r - 10, -tall / 2), Math.max(r + 10, tall / 2)] : [Math.min(...p.map((b) => b.y - b.h / 2), -r - 6), Math.max(...p.map((b) => b.y + b.h / 2), r + 6)];
  let p = place(ry), [top, bottom] = extent(p, ry);
  while (bottom - top < minHeight && ry < maxHeight) { ry += 6; p = place(ry); [top, bottom] = extent(p, ry); }
  for (const b of p) b.y -= top;
  return { boxes: p, height: Math.ceil(bottom - top), cx: width / 2, cy: -top, rx, ry, angle, z, text, pad, words };
}
export function ring(ctx, L, x0 = 0, y0 = 0) {
  const { boxes, cx, cy, rx, ry, angle, z, text, pad } = L, n = boxes.length, nw = 32 * z, line = Math.max(3, z * 1.2), head = Math.max(10, z * 4);
  ctx.save(); ctx.translate(x0, y0);
  /* the Noun and its parcel, each on their own, so an arm can reach into the corner beside a Noun without touching it */
  const inside = (px, py, b) => { const top = b.y - b.h / 2, m = line * (L.words ? 2.5 : 1.2), near = (w, y1, y2) => Math.abs(px - b.x) < w / 2 + m && py > y1 - m && py < y2 + m; return near(nw * .8, top, top + nw) || (L.words && near(b.w, top + nw, top + b.h)); };
  /* an arm of string from each to the next one's parcel */
  if (n > 1) boxes.forEach((a, i) => {
    const b = boxes[(i + 1) % n], from = angle(i), pts = [];
    for (let k = 0; k <= 240; k++) { const t = from + (Math.PI * 2 / n) * k / 240, px = cx + rx * Math.cos(t), py = cy + ry * Math.sin(t); if (!inside(px, py, a) && !inside(px, py, b)) pts.push([px, py]); }
    if (pts.length < 2) return;
    const end = pts[pts.length - 1], back = pts.find((q) => Math.hypot(q[0] - end[0], q[1] - end[1]) < head) || pts[0], dir = Math.atan2(end[1] - back[1], end[0] - back[0]);
    ctx.strokeStyle = C.red; ctx.lineWidth = line; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); pts.forEach((q, k) => { if (Math.hypot(q[0] - end[0], q[1] - end[1]) >= head * .6 || !k) ctx[k ? "lineTo" : "moveTo"](q[0], q[1]); }); ctx.stroke();
    ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(end[0] + Math.cos(dir) * line, end[1] + Math.sin(dir) * line); ctx.lineTo(end[0] - Math.cos(dir - .55) * head, end[1] - Math.sin(dir - .55) * head); ctx.lineTo(end[0] - Math.cos(dir + .55) * head, end[1] - Math.sin(dir + .55) * head); ctx.closePath(); ctx.fill();
  });
  for (const b of boxes) {
    let y = Math.round(b.y - b.h / 2);
    noun(ctx, b.m.noun, b.x - nw / 2, y, z); y += nw;
    if (!L.words) continue;
    const h = b.thing.length * text * 1.2 + pad * 1.6, x = b.x - b.w / 2;
    ctx.fillStyle = C.kraft; ctx.fillRect(x, y, b.w, h);
    ctx.fillStyle = C.label; ctx.fillRect(x + 4, y + 4, b.w - 8, h - 8);
    ctx.fillStyle = C.ink; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(text);
    b.thing.forEach((t, k) => ctx.fillText(t, b.x, y + pad * .8 + text * 1.2 * (k + .5)));
    y += h + 6; ctx.font = font(text, 500);
    b.name.forEach((t, k) => ctx.fillText(t, b.x, y + text * 1.25 * (k + .5)));
  }
  ctx.restore();
}

/* the biggest whole scale that leaves room for an arm between neighbours */
const bare = (n, width) => { let z = 2; while (z > 1 && n > 2 && (width - 32 * z) * Math.sin(Math.PI / n) < 32 * z + 22) z--; return z; };

/* a canvas the width it's shown at, sharp on any screen */
export function ringCanvas(canvas, members, width, { words = true } = {}) {
  const n = members.length, dpr = Math.max(1, window.devicePixelRatio || 1), probe = canvas.getContext("2d");
  const small = width < 560, z = !words ? bare(n, width) : n <= 3 ? (small ? 3 : 6) : n <= 6 ? (small ? 3 : 5) : (small ? 2 : 3);
  const L = layout(probe, members, { width, z, text: small ? 16 : 19, words });
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(L.height * dpr);
  /* shown at exactly its own pixels, so nothing gets stretched */
  canvas.style.width = canvas.width / dpr + "px"; canvas.style.height = canvas.height / dpr + "px";
  const ctx = canvas.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false; ring(ctx, L);
}

/* ---- the picture: 1080 by 1350 ---- */
export function picture(canvas, members, size = members.length) {
  canvas.width = 1080; canvas.height = 1350;
  const ctx = canvas.getContext("2d"), shown = members.slice(0, 8), n = shown.length, more = size - n;
  ctx.fillStyle = C.wall; ctx.fillRect(0, 0, 1080, 1350);
  /* the pigeonholes, faintly, so it's still the post */
  ctx.fillStyle = "#aed0bd"; for (let x = 0; x < 1080; x += 216) ctx.fillRect(x, 0, 6, 1010); for (let y = 0; y <= 1010; y += 202) ctx.fillRect(0, y, 1080, 6);
  /* never shrunk to fit: the Nouns get a smaller whole scale, the words get tighter, until it goes in */
  const room = 940, fits = ([z, text, most = 5, space]) => layout(ctx, shown, { width: 1000, z, text, most, space, minHeight: room - 60, maxHeight: 520 });
  const tries = n <= 3 ? [[8, 36], [7, 34], [6, 32]] : n <= 4 ? [[6, 32], [5, 30], [4, 28]] : n <= 6 ? [[5, 28], [4, 26], [3, 24]] : [[4, 25], [3, 23], [3, 20], [2, 19]];
  tries.push([3, 22, 3, 14], [2, 19, 3, 12], [2, 17, 2, 8], [2, 15, 1, 4]);
  let L; for (const t of tries) { L = fits(t); if (L.height <= room) break; }
  const top = Math.round(36 + (room - L.height) / 2);
  ctx.save(); ctx.translate(40, top); ring(ctx, L); ctx.restore();
  if (more > 0) { ctx.fillStyle = C.ink; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(52); ctx.fillText(`and ${num(more)} more`, 540, top + L.cy); }
  ctx.fillStyle = C.ink; ctx.fillRect(0, 1010, 1080, 340);
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = C.label;
  const big = circleOf(size) + "."; let z = 140; for (; z > 60; z -= 4) { ctx.font = font(z); if (ctx.measureText(big).width <= 1000) break; }
  ctx.fillText(big, 540, 1140);
  ctx.fillStyle = C.brass; ctx.font = font(68); ctx.fillText("we swapped.", 540, 1228);
  ctx.fillStyle = C.label; ctx.font = font(30, 500); ctx.textAlign = "left"; ctx.fillText("@officenoun", 40, 1310); ctx.textAlign = "right"; ctx.fillText("officenoun.xyz/returns", 1040, 1310);
}
