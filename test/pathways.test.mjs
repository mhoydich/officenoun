import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildDiscovery } from "../scripts/discovery.mjs";
import { buildPathways, check, cite, open, renderPathways, words } from "../scripts/pathways.mjs";
import { staffData } from "../scripts/new-starters.mjs";
import { cleanLine, findById, formatIntroNote, formatSprintPlan } from "../public/pathways/rules.js";

const root = path.resolve(import.meta.dirname, "..");
const read = (file) => readFile(path.join(root, file), "utf8");
const [template, json, js, css, billion] = await Promise.all([
  "src/pathways.template.html",
  "data/pathways.json",
  "public/pathways/pathways.js",
  "public/pathways/pathways.css",
  "public/billion/data.js"
].map(read));
const data = JSON.parse(json);
const html = renderPathways(template, data, staffData(billion));

test("sprint planner and intro note builders handle tracks, global regions and hobbies", () => {
  assert.equal(cleanLine("  hi\nthere\t ", 10), "hi there");
  assert.equal(findById(data.regions, "missing").id, "india");
  const plan = formatSprintPlan(data.tracks[0], data.regions[1], "2026-12-28");
  assert.match(plan, /2027 14-DAY PATHWAY \(COMPUTER SCIENCE\)/);
  assert.match(plan, /South America \/ LATAM/);
  assert.doesNotMatch(plan, /\[\[/);
  const intro = formatIntroNote({
    track: "hobbies",
    region: "india",
    hobby: "languages",
    handle: "meera-k",
    aiTool: "T3 + Gemini",
    idea: "Translate the welcome card to Hindi."
  }, data.tracks, data.regions, data.hobbies);
  assert.match(intro, /meera-k \(Free time, hobbies & care, India & South Asia/);
  assert.match(intro, /Translate the welcome card to Hindi\./);
});

test("all tracks, global regions, stacks, whole Nouns and citations work without JavaScript", () => {
  assert.equal(data.tracks.length, 3);
  assert.equal(data.regions.length, 5);
  assert.equal(data.stacks.length, 4);
  assert.equal(data.hobbies.length, 6);
  assert.doesNotMatch(html, /\{\{|\[\[[a-z]|undefined|NaN|stand-in/);

  // Strict whole-Noun compliance: zero standalone noggles marks anywhere.
  assert.doesNotMatch(css, /noggles|clip-path:polygon/i);
  assert.doesNotMatch(html, /class="noggles"/i);
  const nounSvgs = html.match(/<svg class="noun[^"]*" viewBox="0 0 32 32"/g) ?? [];
  assert.ok(nounSvgs.length >= 8, `expected whole Noun SVGs across header, tracks, triad and card, got ${nounSvgs.length}`);

  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, "no duplicate id");
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), `missing #${id}`);

  const listed = [...html.matchAll(/<li id="s(\d+)"><a href="(https:\/\/[^"]+)"/g)];
  assert.equal(listed.length, data.sources.length);
  assert.equal(new Set(listed.map((m) => m[2])).size, listed.length);
  for (const [, n] of listed) assert.ok(html.includes(`href="#s${n}"`));

  assert.throws(() => cite("a [[nobody]]", []), /nothing's listed/);
  assert.throws(() => cite("a", [{ id: "spare" }]), /never used/);
});

test("damaged track, region, noun or source data stop the build", () => {
  const bad = (change, pattern) => {
    const d = structuredClone(data);
    change(d);
    assert.throws(() => check(d), pattern);
  };
  bad((d) => { d.checked = "2026-02-30"; }, /day it was checked/);
  bad((d) => { d.host.glasses = ""; }, /host\.glasses is empty/);
  bad((d) => { d.tracks[0].noun.head = " "; }, /noun\.head is empty/);
  bad((d) => { d.regions.pop(); }, /five global regions/);
  bad((d) => { d.sources[0].url = "http://example.org"; }, /https/);
});

test("the guide discloses holdings, stays local and follows Office Noun copy rules", () => {
  assert.match(html, /Nobody paid us/);
  assert.match(html, /isn’t legal, career or tax advice/);
  assert.match(html, /OFFICENOUN/);
  assert.doesNotMatch(html, /[?&](ref|aff|affiliate|utm_[a-z]+)=/i);
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|localStorage|fetch\(|sendBeacon|XMLHttpRequest/);
  assert.doesNotMatch(html, /\b(moon|100x|get in early|don’t miss|act now|guaranteed)\b/i);
  assert.doesNotMatch(html + js + json, /\u2014/);
  assert.doesNotMatch(html.replace(/<!doctype html>/i, "").replace(/<!--/g, ""), /!(?=[\s<])/);
  const d = structuredClone(data);
  d.tracks[0].name = "</script><p>";
  assert.doesNotMatch(words(d), /</);
  assert.equal(JSON.parse(words(d)).tracks[0].name, "</script><p>");
  assert.match(css, /@font-face\{font-family:Jost/);
  assert.equal((html.match(/<h1>/g) ?? []).length, 1);
});

test("the generated guide, data, social card and discovery metadata agree", async (t) => {
  const dist = await mkdtemp(path.join(tmpdir(), "office-pathways-test-"));
  t.after(() => rm(dist, { recursive: true, force: true }));
  const output = (file) => readFile(path.join(dist, file), "utf8");
  const image = await readFile(path.join(root, "public/pathways/card.jpg"));
  assert.equal(image.readUInt16BE(0), 0xffd8);
  assert.ok(image.length < 250e3 && html.length < 300e3);
  const origin = "https://officenoun.xyz";
  const url = origin + "/pathways/";
  await buildPathways(root, dist);
  assert.equal(await output("pathways/index.html"), html);
  assert.deepEqual(JSON.parse(await output("pathways/pathways.json")), open(data));
  const { pages } = JSON.parse(await read("data/search.json"));
  await buildDiscovery(dist, origin, pages);
  const page = await output("pathways/index.html");
  assert.ok(page.includes(`<title>${pages["pathways/"].title}</title>`));
  assert.ok(page.includes(`rel="canonical" href="${url}"`));
  assert.ok(page.includes(`property="og:image" content="${url}card.jpg"`));
  assert.match(page, /type="application\/json" href="pathways.json"/);
  const directory = JSON.parse(await output("agents.json"));
  assert.ok(directory.pages.some((p) => p.url === url && p.title === "2027 Pathways · Office Noun"));
  assert.ok(directory.feeds.some((f) => f.url === url + "pathways.json"));
  assert.ok((await output("sitemap.xml")).includes(`<loc>${url}</loc>`));
  assert.ok((await output("llms.txt")).includes(url + "pathways.json"));
});
