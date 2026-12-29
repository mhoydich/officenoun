import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildDiscovery } from "../scripts/discovery.mjs";
import { buildMagazine, openMagazine, renderMagazinePage } from "../scripts/magazine.mjs";
import { ISSUE_META, renderMagazineDocument } from "../scripts/magazine-render.mjs";
import { staffData } from "../scripts/new-starters.mjs";

const root = path.resolve(import.meta.dirname, "..");
const read = (file) => readFile(path.join(root, file), "utf8");
const [template, css, billion, exits, getIn, nineToFive, pathways, squads] = await Promise.all([
  "src/magazine.template.html",
  "public/magazine/magazine.css",
  "public/billion/data.js",
  "data/exits.json",
  "data/get-in.json",
  "data/nine-to-five.json",
  "data/pathways.json",
  "data/squads.json"
].map(read));

const staff = staffData(billion);
const datasets = {
  exits: JSON.parse(exits),
  getIn: JSON.parse(getIn),
  nineToFive: JSON.parse(nineToFive),
  pathways: JSON.parse(pathways),
  squads: JSON.parse(squads)
};

test("16-page print magazine document renders cleanly with whole Nouns only and no broken fields", () => {
  const doc = renderMagazineDocument({ mode: "bleed", fontDirUrl: "file:///lights", datasets, staff });
  assert.equal((doc.match(/<section class="page /g) ?? []).length, 16);
  assert.doesNotMatch(doc, /\[object Object\]|undefined|NaN|\[\[[a-z]/);
  assert.doesNotMatch(doc, /\u2014/);
  assert.doesNotMatch(doc, /class="noggles"/i);
  assert.ok((doc.match(/<svg class="noun[^"]*" viewBox="0 0 32 32"/g) ?? []).length >= 25);
  assert.match(doc, /@page\{size:8\.75in 11\.25in;margin:0\}/);
});

test("both 16-page press-ready PDFs and social card exist, fit size limits and have valid headers", async () => {
  const bleed = await readFile(path.join(root, "public/magazine/office-noun-issue-01-press-bleed.pdf"));
  const letter = await readFile(path.join(root, "public/magazine/office-noun-issue-01-letter.pdf"));
  const card = await readFile(path.join(root, "public/magazine/card.jpg"));

  assert.equal(bleed.subarray(0, 5).toString("ascii"), "%PDF-");
  assert.equal(letter.subarray(0, 5).toString("ascii"), "%PDF-");
  assert.equal((bleed.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? []).length, 16);
  assert.equal((letter.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? []).length, 16);
  assert.ok(bleed.length > 50e3 && bleed.length < 3e6);
  assert.ok(letter.length > 50e3 && letter.length < 3e6);
  assert.equal(card.readUInt16BE(0), 0xffd8);
  assert.ok(card.length < 250e3);
});

test("web magazine page follows Office Noun brand rules, copy hygiene and discovery metadata", async (t) => {
  const html = renderMagazinePage(template, staff, { bleed: 278530, letter: 278318 });
  assert.doesNotMatch(css, /noggles|clip-path:polygon/i);
  assert.doesNotMatch(html, /class="noggles"/i);
  assert.doesNotMatch(html, /\u2014/);
  assert.doesNotMatch(html.replace(/<!doctype html>/i, ""), /!(?=[\s<])/);
  assert.match(html, /Nobody paid us/);
  assert.match(html, /OFFICENOUN/);
  assert.match(html, /unofficial CC0 tribute/i);
  assert.equal((html.match(/<h1>/g) ?? []).length, 1);

  const dist = await mkdtemp(path.join(tmpdir(), "office-magazine-test-"));
  t.after(() => rm(dist, { recursive: true, force: true }));
  await buildMagazine(root, dist);
  const { pages } = JSON.parse(await read("data/search.json"));
  const origin = "https://officenoun.xyz";
  const url = origin + "/magazine/";
  await buildDiscovery(dist, origin, pages);
  const built = await readFile(path.join(dist, "magazine/index.html"), "utf8");
  const json = JSON.parse(await readFile(path.join(dist, "magazine/magazine.json"), "utf8"));
  assert.equal(json.pages, 16);
  assert.equal(json.toc.length, ISSUE_META.toc.length);
  assert.ok(built.includes(`<title>${pages["magazine/"].title}</title>`));
  assert.ok(built.includes(`rel="canonical" href="${url}"`));
  assert.ok((await readFile(path.join(dist, "sitemap.xml"), "utf8")).includes(`<loc>${url}</loc>`));
  assert.ok((await readFile(path.join(dist, "llms.txt"), "utf8")).includes(url + "magazine.json"));
});
