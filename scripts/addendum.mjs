// Compiles the Office Noun Addendum (CC0) from data/addendum/v1.json into public/addendum/v1/.
//   node scripts/addendum.mjs
// Writes image-data.json in the same shape as @nouns/assets (palette + images with Nouns RLE data),
// addendum.json (labels, showcase Nouns, terms, pack sketch), one SVG per trait and an SVG + PNG per showcase Noun.
// Needs no install: the palette and the official parts it composes with come from public/office-traits.js.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createCanvas } from "./png.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SIZE = 32;
const BACKGROUND = "#d5d7e1";
const TYPES = ["bodies", "accessories", "heads", "glasses"];

await import(pathToFileURL(path.join(root, "public/office-traits.js")));
const OFFICIAL = globalThis.OFFICE_TRAITS;
const PALETTE = OFFICIAL.palette.map((hex) => hex.replace("#", "").toLowerCase());

// Standard Nouns RLE: palette index, bounds (top, right, bottom, left), then (run length, color index) pairs.
export function encode(grid, paletteIndex = 0) {
  const rows = grid.map((row, y) => (row.some(Boolean) ? y : -1)).filter((y) => y >= 0);
  const cols = [...Array(SIZE).keys()].filter((x) => grid.some((row) => row[x]));
  if (!rows.length) throw new Error("empty trait");
  // As in @nouns/assets: right is one past the last column, bottom is the last row itself.
  const top = rows[0], bottom = rows.at(-1), left = cols[0], right = cols.at(-1) + 1;
  const bytes = [paletteIndex, top, right, bottom, left];
  let run = null, length = 0;
  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      const color = grid[y][x];
      if (color === run && length < 255) length += 1;
      else {
        if (run !== null) bytes.push(length, run);
        run = color;
        length = 1;
      }
    }
  }
  bytes.push(length, run);
  return "0x" + Buffer.from(bytes).toString("hex");
}

export function decode(data) {
  const bytes = Buffer.from(data.slice(2), "hex");
  const [, top, right, , left] = bytes;
  const grid = Array.from({ length: SIZE }, () => new Array(SIZE).fill(0));
  let x = left, y = top;
  for (let i = 5; i < bytes.length; i += 2) {
    for (let n = 0; n < bytes[i]; n += 1) {
      grid[y][x] = bytes[i + 1];
      x += 1;
      if (x >= right) { x = left; y += 1; }
    }
  }
  return grid;
}

// A trait's 32 text rows -> a grid of palette indexes. Throws on a color the Nouns palette doesn't have.
export function parseTrait(trait) {
  if (trait.rows.length !== SIZE || trait.rows.some((row) => row.length !== SIZE)) throw new Error(`${trait.filename}: needs 32 rows of 32`);
  return trait.rows.map((row) =>
    [...row].map((ch) => {
      if (ch === ".") return 0;
      const hex = trait.key[ch];
      const index = PALETTE.indexOf((hex || "").toLowerCase());
      if (index < 1) throw new Error(`${trait.filename}: '${ch}' (${hex}) is not in the Nouns palette`);
      return index;
    })
  );
}

function svg(grid, background) {
  const cell = 10, size = SIZE * cell;
  let out = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">`;
  if (background) out += `<rect width="100%" height="100%" fill="${background}" />`;
  grid.forEach((row, y) => {
    for (let x = 0; x < SIZE; ) {
      const index = row[x];
      let end = x + 1;
      while (index && end < SIZE && row[end] === index) end += 1;
      if (index) out += `<rect width="${(end - x) * cell}" height="${cell}" x="${x * cell}" y="${y * cell}" fill="#${PALETTE[index]}" />`;
      x = end;
    }
  });
  return out + "</svg>\n";
}

function layer(grids) {
  const out = Array.from({ length: SIZE }, () => new Array(SIZE).fill(0));
  for (const grid of grids) grid.forEach((row, y) => row.forEach((index, x) => { if (index) out[y][x] = index; }));
  return out;
}

export async function compile({ write = true } = {}) {
  const source = JSON.parse(await readFile(path.join(root, "data/addendum/v1.json"), "utf8"));
  const official = new Map(TYPES.flatMap((type) => OFFICIAL[type].map((trait) => [trait.filename, decode(trait.data)])));
  const parts = new Map();
  const images = Object.fromEntries(TYPES.map((type) => [type, []]));

  for (const trait of source.traits) {
    if (!TYPES.includes(trait.type)) throw new Error(`${trait.filename}: unknown type ${trait.type}`);
    if (official.has(trait.filename) || parts.has(trait.filename)) throw new Error(`${trait.filename}: name already taken`);
    const grid = parseTrait(trait);
    const data = encode(grid);
    if (JSON.stringify(decode(data)) !== JSON.stringify(grid)) throw new Error(`${trait.filename}: RLE round trip failed`);
    parts.set(trait.filename, grid);
    images[trait.type].push({ filename: trait.filename, data });
  }

  const nouns = source.nouns.map((noun) => {
    const grids = noun.parts.map((name) => {
      const grid = parts.get(name) ?? official.get(name);
      if (!grid) throw new Error(`${noun.slug}: no part named ${name}`);
      return grid;
    });
    if (noun.parts.length !== 4) throw new Error(`${noun.slug}: a whole Noun has a body, an accessory, a head and glasses`);
    return { ...noun, grid: layer(grids) };
  });

  const base = "https://officenoun.xyz/addendum/v1/";
  const imageData = { palette: PALETTE, images };
  const manifest = {
    spec: source.spec,
    name: source.name,
    volume: source.volume,
    edition: source.edition,
    date: source.date,
    license: source.license,
    about: source.about,
    image_data: base + "image-data.json",
    format: "Nouns RLE, the same as @nouns/assets image-data.json. Palette index 0 is the official Nouns palette, unchanged.",
    traits: source.traits.map(({ filename, type, label, line }) => ({ filename, type, label, line, svg: `${base}traits/${filename}.svg` })),
    nouns: nouns.map(({ slug, name, features, parts: names }) => ({ slug, name, features, parts: names, svg: `${base}nouns/${slug}.svg`, png: `${base}nouns/${slug}.png` })),
    terms: source.terms,
    pack_sketch: source.pack_sketch
  };

  if (write) {
    const out = path.join(root, "public/addendum/v1");
    await mkdir(path.join(out, "traits"), { recursive: true });
    await mkdir(path.join(out, "nouns"), { recursive: true });
    await writeFile(path.join(out, "image-data.json"), JSON.stringify(imageData, null, 2) + "\n");
    await writeFile(path.join(out, "addendum.json"), JSON.stringify(manifest, null, 2) + "\n");
    for (const [filename, grid] of parts) await writeFile(path.join(out, `traits/${filename}.svg`), svg(grid, null));
    for (const noun of nouns) {
      await writeFile(path.join(out, `nouns/${noun.slug}.svg`), svg(noun.grid, BACKGROUND));
      const canvas = createCanvas(320, 320, BACKGROUND);
      canvas.grid(noun.grid.map((row) => row.map((index) => (index ? "#" + PALETTE[index] : null))), 0, 0, 10);
      await writeFile(path.join(out, `nouns/${noun.slug}.png`), canvas.png());
    }
  }
  return { imageData, manifest, parts, nouns };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { manifest } = await compile();
  console.log(`addendum v${manifest.volume}: ${manifest.traits.length} traits, ${manifest.nouns.length} showcase Nouns -> public/addendum/v1/`);
}
