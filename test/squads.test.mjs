import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildDiscovery } from "../scripts/discovery.mjs";
import { buildSquads, check, cite, open, renderSquads, words } from "../scripts/squads.mjs";
import { staffData } from "../scripts/new-starters.mjs";
import { cleanLine, findById, formatSquadCharter, needsDaoCheck } from "../public/squads/rules.js";

const root = path.resolve(import.meta.dirname, "..");
const read = (file) => readFile(path.join(root, file), "utf8");
const [template, json, js, css, billion] = await Promise.all([
  "src/squads.template.html",
  "data/squads.json",
  "public/squads/squads.js",
  "public/squads/squads.css",
  "public/billion/data.js"
].map(read));
const data = JSON.parse(json);
const html = renderSquads(template, data, staffData(billion));

test("charter builder and DAO readiness check produce durable plain-text Markdown", () => {
  assert.equal(cleanLine("  tuesday\nclub\t ", 20), "tuesday club");
  assert.equal(findById(data.charterOptions.sizes, "missing").id, "duo");
  assert.match(needsDaoCheck("table", "zero-money").verdict, /No DAO needed/);
  assert.match(needsDaoCheck("table", "multisig").verdict, /multisig/);
  assert.match(needsDaoCheck("guild", "x402").verdict, /charter first/);

  const md = formatSquadCharter({
    name: "Night Desk Print Club",
    size: "table",
    rhythm: "relay",
    rail: "multisig",
    obsession: "Publish one CC0 risograph zine each month."
  }, data.charterOptions, "2026-12-28");
  assert.match(md, /^# Night Desk Print Club · Squad Charter/m);
  assert.match(md, /Publish one CC0 risograph zine each month\./);
  assert.match(md, /Exit before entry/);
  assert.doesNotMatch(md, /\u2014/);
});

test("all sessions, guest chairs, round table notes, whole Nouns and citations work without JS", () => {
  assert.equal(data.sessions.length, 6);
  assert.equal(data.chairs.length, 4);
  assert.ok(data.missingMiddle.length >= 5);
  assert.ok(data.roundtable.length >= 4);
  assert.doesNotMatch(html, /\{\{|\[\[[a-z]|undefined|NaN|stand-in/);

  // Strict whole-Noun compliance: zero standalone noggles anywhere.
  assert.doesNotMatch(css, /noggles|clip-path:polygon/i);
  assert.doesNotMatch(html, /class="noggles"/i);
  const nounSvgs = html.match(/<svg class="noun[^"]*" viewBox="0 0 32 32"/g) ?? [];
  assert.ok(nounSvgs.length >= 16, `expected whole Noun SVGs across header, sessions, chairs, round table and charter, got ${nounSvgs.length}`);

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

test("damaged session, chair, noun or source data stop the build", () => {
  const bad = (change, pattern) => {
    const d = structuredClone(data);
    change(d);
    assert.throws(() => check(d), pattern);
  };
  bad((d) => { d.checked = "2026-02-30"; }, /day it was checked/);
  bad((d) => { d.host.glasses = ""; }, /host\.glasses is empty/);
  bad((d) => { d.chairs[0].noun.head = " "; }, /noun\.head is empty/);
  bad((d) => { d.sessions.pop(); }, /six syllabus sessions/);
  bad((d) => { d.sources[0].url = "http://example.org"; }, /https/);
});

test("the page stays honest about its unofficial tribute, keeps data local and follows Office Noun copy rules", () => {
  assert.match(html, /unofficial CC0 tribute/i);
  assert.match(html, /Toby Shorin/);
  assert.match(html, /Jacob Horne/);
  assert.match(html, /John Palmer/);
  assert.match(html, /John Gruber/);
  assert.match(html, /Nobody paid us/);
  assert.match(html, /isn’t legal, investment or tax advice/);
  assert.match(html, /OFFICENOUN/);
  assert.doesNotMatch(html, /[?&](ref|aff|affiliate|utm_[a-z]+)=/i);
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|localStorage|fetch\(|sendBeacon|XMLHttpRequest/);
  assert.doesNotMatch(html, /\b(moon|100x|get in early|don’t miss|act now|guaranteed)\b/i);
  assert.doesNotMatch(html + js + json, /\u2014/);
  assert.doesNotMatch(html.replace(/<!doctype html>/i, "").replace(/<!--/g, ""), /!(?=[\s<])/);
  const d = structuredClone(data);
  d.sessions[0].title = "</script><p>";
  assert.doesNotMatch(words(d), /</);
  assert.equal(JSON.parse(words(d)).sessions[0].title, "</script><p>");
  assert.match(css, /@font-face\{font-family:Jost/);
  assert.equal((html.match(/<h1>/g) ?? []).length, 1);
});

test("the generated guide, data, social card and discovery metadata agree", async (t) => {
  const dist = await mkdtemp(path.join(tmpdir(), "office-squads-test-"));
  t.after(() => rm(dist, { recursive: true, force: true }));
  const output = (file) => readFile(path.join(dist, file), "utf8");
  const image = await readFile(path.join(root, "public/squads/card.jpg"));
  assert.equal(image.readUInt16BE(0), 0xffd8);
  assert.ok(image.length < 250e3 && html.length < 300e3);
  const origin = "https://officenoun.xyz";
  const url = origin + "/squads/";
  await buildSquads(root, dist);
  assert.equal(await output("squads/index.html"), html);
  assert.deepEqual(JSON.parse(await output("squads/squads.json")), open(data));
  const { pages } = JSON.parse(await read("data/search.json"));
  await buildDiscovery(dist, origin, pages);
  const page = await output("squads/index.html");
  assert.ok(page.includes(`<title>${pages["squads/"].title}</title>`));
  assert.ok(page.includes(`rel="canonical" href="${url}"`));
  assert.ok(page.includes(`property="og:image" content="${url}card.jpg"`));
  assert.match(page, /type="application\/json" href="squads.json"/);
  const directory = JSON.parse(await output("agents.json"));
  assert.ok(directory.pages.some((p) => p.url === url && p.title === "Squad Goals 101 · Office Noun"));
  assert.ok(directory.feeds.some((f) => f.url === url + "squads.json"));
  assert.ok((await output("sitemap.xml")).includes(`<loc>${url}</loc>`));
  assert.ok((await output("llms.txt")).includes(url + "squads.json"));
});
