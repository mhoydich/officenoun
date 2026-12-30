// noun-kits.mjs: a ui kit for every Noun head. run it after changing derive.js or data/noun-outfits.json:
//   node scripts/noun-kits.mjs
// it writes public/kit/nouns/{kits.json, faces.png, NAME.css, NAME.svg}. the test makes sure nobody forgets.
import { readFile, writeFile } from "node:fs/promises";
import { deflateSync, crc32 } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dress, kit, sheet } from "../public/kit/nouns/derive.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "public/kit/nouns");
export const SITE = "https://officenoun.xyz/kit/nouns/";
export const ACROSS = 16;

export function png(w, h, pixels, colors) {          // pixels: an index per pixel. colors: hexes, null for see-through
  const bits = colors.length <= 16 ? 4 : 8, line = Math.ceil(w * bits / 8), data = Buffer.alloc((line + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = pixels[y * w + x], at = y * (line + 1) + 1;
    if (bits === 8) data[at + x] = v; else data[at + (x >> 1)] |= x & 1 ? v : v << 4;
  }
  const chunk = (type, body) => { const t = Buffer.concat([Buffer.from(type), body]), a = Buffer.alloc(4), b = Buffer.alloc(4); a.writeUInt32BE(body.length); b.writeUInt32BE(crc32(t)); return Buffer.concat([a, t, b]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([bits, 3, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", head),
    chunk("PLTE", Buffer.from(colors.map(c => c || "000000").join(""), "hex")), chunk("tRNS", Buffer.from(colors.map(c => c ? 255 : 0))),
    chunk("IDAT", deflateSync(data, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
export function face(grid) {
  const colors = [null, ...new Set(grid.flat().filter(Boolean))];
  return png(32, 32, grid.flat().map(c => colors.indexOf(c)), colors);
}
export function svg(grid, name) {
  const paths = {};
  grid.forEach((row, y) => { for (let x = 0; x < 32;) { const c = row[x]; let e = x; while (e < 32 && row[e] === c) e++; if (c) (paths[c] ||= []).push(`M${x} ${y}h${e - x}v1H${x}z`); x = e; } });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges"><title>${name}, a Noun. CC0.</title>${Object.entries(paths).map(([c, d]) => `<path fill="#${c}" d="${d.join("")}"/>`).join("")}</svg>\n`;
}
export async function build() {
  const traits = JSON.parse(await readFile(path.join(root, "public/bots/build/traits.json"), "utf8"));
  const { voices, grounds, kits: rows } = JSON.parse(await readFile(path.join(root, "data/noun-outfits.json"), "utf8"));
  const part = k => Object.fromEntries(traits[k]), all = { head: part("head"), body: part("body"), accessory: part("accessory"), glasses: part("glasses") };
  const files = {}, kits = [], colors = [null], sheetPixels = [];
  rows.forEach(([head, name, kind, body, glasses, accessory], i) => {
    const wear = { head, body, glasses, accessory }, data = Object.fromEntries(Object.entries(wear).map(([k, v]) => { if (!all[k][v]) throw Error(`${head}: no ${k} called ${v}`); return [k, all[k][v]]; }));
    const id = head.toLowerCase(), grid = dress(data, traits.palette), k = { ...kit(data, traits.palette), voice: voices[kind], ground: grounds[i % grounds.length] };
    const picture = "data:image/png;base64," + face(grid).toString("base64");
    files[id + ".css"] = `/* ${name} · a ui kit from another day at the office · CC0\n   head ${head}, body ${body}, glasses ${glasses}, accessory ${accessory}\n   ${SITE}#${id} */\n@import url("../office-ui.css");\n@import url("noun-parts.css");\n${sheet(k, ".ou", picture)}`;
    files[id + ".svg"] = svg(grid, name);
    kits.push({ id, name, kind, voice: k.voice, wears: wear, corner: k.corner, ground: k.ground, light: k.light, dark: k.dark });
    grid.forEach((row, y) => row.forEach((c, x) => { let n = colors.indexOf(c); if (n < 0) n = colors.push(c) - 1; sheetPixels[((i / ACROSS | 0) * 32 + y) * ACROSS * 32 + (i % ACROSS) * 32 + x] = n; }));
  });
  const high = Math.ceil(rows.length / ACROSS) * 32; for (let i = 0; i < high * ACROSS * 32; i++) sheetPixels[i] ??= 0;
  files["faces.png"] = png(ACROSS * 32, high, sheetPixels, colors);
  const { office } = { office: Object.keys(all.head).length };
  files["kits.json"] = JSON.stringify({
    name: "noun ui kits", license: "CC0 1.0", page: SITE, count: kits.length,
    use: `<link rel="stylesheet" href="${SITE}banana.css"> and class="ou" on the body. every kit has an id.css and an id.svg.`,
    how: "the head gives the main color, the body the second, the glasses the third. corner is how far in each of the first six rows of a corner starts, read off the top of the head.",
    kits
  }).replace(/\{"id"/g, '\n{"id"') + "\n";
  return { files, kits, traits, heads: office };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { files, kits } = await build();
  for (const [name, body] of Object.entries(files)) await writeFile(path.join(out, name), body);
  console.log(`${kits.length} kits, ${Object.keys(files).length} files`);
}
