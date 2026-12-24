// /straight-line/. The wall's saved lines, what the build bakes into the page, and the print.
//   node scripts/straight-line.mjs --keep            copies what's new in the room into data/straight-line.json (only the lines, in order)
//   node scripts/straight-line.mjs --print out.png   draws the whole kept wall at 3240x4050, for printing and minting
//   --from room.json and --data lines.json are for tests
// The room holds 600, so --keep wants running before it fills. Both can go on one line.
import { readFile, writeFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { API, ROOM, OPENS, unpack, read, merge, madeUp, tally } from "../public/straight-line/rules.js";
import { layout, thickness, INK, PAPER } from "../public/straight-line/wall.js";
import { encodePng, hexToRgb } from "./png.mjs";
import { paths, staffData } from "./new-starters.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const LOOKER = { body: "blue sky", head: "owl", glasses: "square black" };
export const PRINT = { width: 3240, height: 4050 };

export function keep(data, room) {
  const had = data.lines || [], lines = merge(had, read(room));
  return { data: { ...data, lines }, added: lines.length - merge(had, []).length, changed: JSON.stringify(lines) !== JSON.stringify(had) };
}
export const caption = (n) => (n === 1 ? "1 person drew a straight line." : `${n} people drew a straight line.`);

/* ---- the print. no canvas here, so: round-ended strokes, smoothed at the edges, and Jost saved as little pictures of letters ---- */
function sheet(W, H) {
  const rgb = Buffer.alloc(W * H * 3), paper = hexToRgb(PAPER);
  for (let i = 0; i < rgb.length; i += 3) rgb.set(paper, i);
  const ink = (x, y, a, col) => { const at = (y * W + x) * 3; for (let k = 0; k < 3; k++) rgb[at + k] = Math.round(rgb[at + k] + (col[k] - rgb[at + k]) * a); };
  return { rgb, ink };
}
/* one whole line at once: each pixel takes its nearest bit of line, so the joints don't go dark */
function stroke(s, W, H, pts, thick, col, alpha) {
  const r = thick / 2, cover = new Map();
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy || 1;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - r - 1)); y <= Math.min(H - 1, Math.ceil(Math.max(ay, by) + r + 1)); y++)
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r - 1)); x <= Math.min(W - 1, Math.ceil(Math.max(ax, bx) + r + 1)); x++) {
        const t = Math.max(0, Math.min(1, ((x + .5 - ax) * dx + (y + .5 - ay) * dy) / len));
        const a = Math.min(1, r + .5 - Math.hypot(x + .5 - ax - dx * t, y + .5 - ay - dy * t)), k = y * W + x;
        if (a > 0 && a > (cover.get(k) || 0)) cover.set(k, a);
      }
  }
  for (const [k, a] of cover) s.ink(k % W, Math.floor(k / W), a * alpha, col);
}
function write(s, W, type, text, baseline) {
  const glyphs = [...text].map((ch) => type.glyphs[ch] || type.glyphs[" "]);
  let x = Math.round((W - glyphs.reduce((a, g) => a + g.advance, 0)) / 2);
  const col = hexToRgb(INK);
  for (const g of glyphs) {
    if (g.data) {
      const a = inflateSync(Buffer.from(g.data, "base64"));
      for (let y = 0; y < type.height; y++) for (let i = 0; i < g.width; i++) if (a[y * g.width + i]) s.ink(x + i - type.pad, baseline - type.baseline + y, a[y * g.width + i] / 255, col);
    }
    x += Math.round(g.advance);
  }
}
export function print(lines, type) {
  const { width: W, height: H } = PRINT, s = sheet(W, H), L = layout(lines.length, W, H * .955), thick = thickness(lines.length, W, L.gap);
  const col = hexToRgb(INK), alpha = Math.max(.6, Math.min(1, 1.3 - lines.length / 900));
  lines.forEach((line, i) => stroke(s, W, H, unpack(line).map((v, j) => [L.left + L.width * j / 47, L.y(i) - v * L.width]), thick, col, alpha));
  write(s, W, type, caption(lines.length), Math.round(H * .955));
  return encodePng(W, H, s.rgb);
}

/* ---- what the build bakes in ---- */
/* the wall as a drawing, for anybody without script */
export function wallSvg(lines) {
  const W = 800, H = 1000, L = layout(lines.length, W, H), thick = thickness(lines.length, W, L.gap);
  const d = lines.map((line, i) => "M" + unpack(line).map((v, j) => `${(L.left + L.width * j / 47).toFixed(1)} ${(L.y(i) - v * L.width).toFixed(1)}`).join("L")).join("");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="the wall: ${lines.length} lines drawn by hand, one under another."><rect width="${W}" height="${H}" fill="${PAPER}"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="${thick.toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
export function fill(page, lines, staff, now = Date.now()) {
  const made = !lines.length, shown = made ? madeUp(214) : lines;
  let html = page
    .replace("<!--looker-->", () => `<div class="looker" aria-hidden="true"><svg viewBox="0 0 32 32" shape-rendering="crispEdges">${paths(staff, LOOKER)}</svg></div>`)
    .replace("<!--wall-->", () => `${wallSvg(shown)}\n<small>${made ? "these ones are made up, until somebody draws." : tally(lines.length)}</small>`);
  if (now >= OPENS) html = html.replace('<html lang="en" class="early">', '<html lang="en">').replace('<meta name="robots" content="noindex">\n', "");
  return html;
}
export function genuary(page, now = Date.now()) {
  if (now < OPENS) return page;
  return page.replace(/(<li><label><input type="checkbox" data-d="1">.*?<\/label>)/, '$1 <a id="day-one" href="../straight-line/">draw a straight line</a>');
}
export async function buildStraightLine(root, distDir, now = Date.now()) {
  const file = path.join(distDir, "straight-line/index.html"), calendar = path.join(distDir, "genuary/index.html");
  const data = JSON.parse(await readFile(path.join(root, "data/straight-line.json"), "utf8"));
  const lines = merge(data.lines, []), staff = staffData(await readFile(path.join(root, "public/billion/data.js"), "utf8"));
  await writeFile(file, fill(await readFile(file, "utf8"), lines, staff, now));
  await writeFile(path.join(distDir, "straight-line/straight-line.json"), JSON.stringify({ lines }) + "\n");
  await writeFile(calendar, genuary(await readFile(calendar, "utf8"), now));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? "" : process.argv[i + 1] || ""; };
  const keeping = process.argv.includes("--keep"), out = arg("--print"), from = arg("--from"), file = arg("--data") || path.join(ROOT, "data/straight-line.json");
  if (!keeping && !out) { console.error("usage: node scripts/straight-line.mjs --keep | --print out.png  [--from room.json] [--data lines.json]"); process.exit(1); }
  let data = JSON.parse(await readFile(file, "utf8"));
  if (keeping) {
    let room;
    if (from) room = JSON.parse(await readFile(from, "utf8"));
    else {
      const r = await fetch(`${API}?to=${encodeURIComponent(ROOM)}&since=0`);
      if (!r.ok) throw new Error("the room isn't answering: " + r.status);
      room = await r.json();
    }
    const kept = keep(data, room); data = kept.data;
    if (kept.changed) await writeFile(file, JSON.stringify(data, null, 1) + "\n");
    console.log(kept.changed ? `kept: ${kept.added} new, ${data.lines.length} in all.` : "nothing new to keep.");
  }
  if (out) {
    const lines = merge(data.lines, []);
    if (!lines.length) { console.error("nothing on the wall yet. --keep first."); process.exit(1); }
    await writeFile(out, print(lines, JSON.parse(await readFile(path.join(ROOT, "scripts/straight-line-type.json"), "utf8"))));
    console.log(`${out}: ${PRINT.width}x${PRINT.height}. ${caption(lines.length)}`);
  }
}
