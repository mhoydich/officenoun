import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { compile, decode } from "../scripts/addendum.mjs";

const read = async (file) => readFile(new URL(`../public/addendum/${file}`, import.meta.url), "utf8");
const committed = JSON.parse(await read("v1/image-data.json"));
const manifest = JSON.parse(await read("v1/addendum.json"));
const page = await read("index.html");
const built = await compile({ write: false });
const OFFICIAL = globalThis.OFFICE_TRAITS;
const mask = (grid) => grid.map((row) => row.map((index) => (index ? 1 : 0)).join("")).join("\n");
const rowsUsed = (grid) => grid.map((row, y) => (row.some(Boolean) ? y : -1)).filter((y) => y >= 0);

test("the committed files match the source drawings", () => {
  assert.deepEqual(committed, built.imageData);
  assert.deepEqual(manifest, built.manifest);
});

test("twelve parts: five heads, three glasses, three accessories, one body, all CC0", () => {
  const count = Object.fromEntries(Object.entries(committed.images).map(([type, list]) => [type, list.length]));
  assert.deepEqual(count, { bodies: 1, accessories: 3, heads: 5, glasses: 3 });
  assert.equal(manifest.license, "CC0-1.0");
  assert.match(manifest.terms.dedication, /waived all copyright/);
});

test("the palette is the official Nouns palette, untouched", () => {
  assert.deepEqual(committed.palette, OFFICIAL.palette.map((hex) => hex.replace("#", "").toLowerCase()));
});

test("each part sits where its kind sits on a Noun", () => {
  const body = decode(OFFICIAL.bodies[0].data);
  for (const [type, list] of Object.entries(committed.images)) {
    for (const { filename, data } of list) {
      const grid = decode(data);
      const rows = rowsUsed(grid);
      if (type === "heads") assert.ok(rows.at(-1) <= 20, `${filename} runs into the body`);
      if (type === "glasses") assert.ok(rows[0] >= 9 && rows.at(-1) <= 16, `${filename} is off the face`);
      if (type === "accessories") assert.ok(rows[0] >= 21, `${filename} is above the body`);
      if (type === "bodies") assert.equal(mask(grid), mask(body), `${filename} changes the body shape`);
    }
  }
});

test("every showcase is a whole Noun with its art on disk, never noggles alone", async () => {
  assert.equal(manifest.nouns.length, 12);
  for (const noun of manifest.nouns) {
    assert.deepEqual(noun.parts.map((part) => part.split("-")[0]), ["body", "accessory", "head", "glasses"], noun.slug);
    await access(new URL(`../public/addendum/v1/nouns/${noun.slug}.png`, import.meta.url));
    await access(new URL(`../public/addendum/v1/nouns/${noun.slug}.svg`, import.meta.url));
  }
  const featured = new Set(manifest.nouns.map((noun) => noun.features));
  for (const trait of manifest.traits) assert.ok(featured.has(trait.filename), `${trait.filename} has no showcase Noun`);
});

test("the paid pack is a sketch with no prices", () => {
  assert.match(manifest.pack_sketch.status, /no prices are set/);
  assert.doesNotMatch(JSON.stringify(manifest.pack_sketch), /\btez\b|\$|\bSOL\b|\bUSD\b|\d+\s*(?:ꜩ|xtz)/i);
  assert.match(page, /Nothing is for sale, and no prices are set\./);
});

test("the page says CC0 and unofficial, and links the data", () => {
  assert.match(page, /href="v1\/image-data\.json"/);
  assert.match(page, /href="v1\/addendum\.json"/);
  assert.match(page, /creativecommons\.org\/publicdomain\/zero\/1\.0/);
  assert.match(page, /not endorsed by Nouns DAO/);
  assert.doesNotMatch(page, /<script/);
});
