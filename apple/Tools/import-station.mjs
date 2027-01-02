// Rebuild the small, offline collection from a full or sparse Office Noun checkout.
// The app never downloads code or needs Node at runtime.
import { readFileSync, mkdirSync, writeFileSync, copyFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, join } from "node:path";
import assert from "node:assert/strict";

const root = resolve(process.argv[2] ?? fileURLToPath(new URL("../../", import.meta.url)));
const out = fileURLToPath(new URL("../Resources/Station/", import.meta.url));
const site = (...p) => join(root, "public", ...p);
const read = path => readFileSync(path, "utf8");
const { svgToGrid } = await import(pathToFileURL(join(root, "scripts/png.mjs")));
await import(pathToFileURL(site("office-traits.js")));
await import(pathToFileURL(site("office-noun.js")));
const { OfficeNoun: roster, OFFICE_TRAITS: traits } = globalThis;
const { startDate, timeZone } = JSON.parse(read(join(root, "site.config.json")));
assert.equal(startDate, "2026-08-24");
assert.equal(timeZone, "America/Los_Angeles");
assert.equal(traits.heads.length, 10);
const palette = [null];
function bitmap(grid, empty = false) {
  const indices = grid.flat().map(hex => {
    if (!palette.includes(hex)) palette.push(hex);
    return palette.indexOf(hex);
  });
  assert.equal(indices.length, 1024);
  assert(palette.length <= 256);
  assert(empty || indices.some(Boolean));
  return Buffer.from(indices).toString("base64");
}
function layer(trait) {
  // Expand the original run lengths once. Transparent pixels retain the layer underneath.
  const data = Buffer.from(trait.data.slice(2), "hex");
  const [, top, right, , left] = data;
  let x = left, y = top;
  const grid = Array.from({length: 32}, () => Array(32).fill(null));
  for (let i = 5; i < data.length; i += 2) {
    for (let count = 0; count < data[i]; ++count) {
      if (data[i+1]) grid[y][x] = traits.palette[data[i+1]];
      if (++x >= right) { x = left; ++y; }
    }
  }
  return { label: trait.label, pixels: bitmap(grid, trait.filename === "accessory-none") };
}
const canon = traits.heads.map((_, i) => {
  const noun = roster.forDay(i+1);
  return { label: noun.traitLine, pixels: bitmap(svgToGrid(read(site(noun.svgPath)))) };
});
const layers = Object.fromEntries(["bodies", "accessories", "heads", "glasses"].map(key =>
  [key, traits[key].map(layer)]
));
const book = { palette: palette.map(c => c ? parseInt(c.slice(1), 16) : 0), canon, ...layers };
mkdirSync(join(out, "cards"), { recursive: true });
writeFileSync(join(out, "Roster.json"), JSON.stringify(book, null, 2) + "\n");
const lessons = site("tv/lessons/lessons.json");
copyFileSync(lessons, join(out, "Lessons.json"));
for (const {slug, card} of JSON.parse(read(lessons)).lessons) {
  assert.match(slug, /^[a-z0-9-]+$/);
  assert.equal(card, slug + ".webp");
  copyFileSync(site("tv/lessons/cards", card), join(out, "cards", card));
}
copyFileSync(site("clock-in/us.png"), join(out, "Office.png"));
copyFileSync(site("live/walls/guards/owl.png"), join(out, "Owl.png"));
