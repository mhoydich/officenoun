// Compare every decoded pixel and caption, including all ten hand-drawn days.
import { createInterface } from "node:readline";
import { readFileSync } from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";
import { resolve, join } from "node:path";
import assert from "node:assert/strict";

const root = resolve(process.argv[2] ?? fileURLToPath(new URL("../../", import.meta.url)));
const { svgToGrid } = await import(pathToFileURL(join(root, "scripts/png.mjs")));
await import(pathToFileURL(join(root, "public/office-traits.js")));
await import(pathToFileURL(join(root, "public/office-noun.js")));
let count = 0;
for await (const row of createInterface({input: process.stdin})) {
  const [number, caption, bytes] = row.split("\t");
  const day = Number(number);
  assert.equal(day, ++count);
  const noun = globalThis.OfficeNoun.forDay(day);
  assert.equal(caption, noun.traitLine, "caption on day " + day);
  const grid = noun.grid ?? svgToGrid(readFileSync(join(root, "public", noun.svgPath), "utf8"));
  const reference = Buffer.from(grid.flat().map(color => color ? color.slice(1) + "ff" : "00000000").join(""), "hex");
  assert(Buffer.from(bytes, "base64").equals(reference), "portrait on day " + day);
}
assert.equal(count, 1024);
console.log(count + " Office Nouns match the website, pixel for pixel, including captions.");
