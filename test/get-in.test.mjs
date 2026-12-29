import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildDiscovery } from "../scripts/discovery.mjs";
import { buildGetIn, check, cite, open, renderGetIn, words } from "../scripts/get-in.mjs";
import { staffData } from "../scripts/new-starters.mjs";
import { SAMPLE_SLIP, buildSlip, clampConfidence, cleanText, formatSlipText, kentoVerdict, matchesFilter } from "../public/get-in/rules.js";

const root = path.resolve(import.meta.dirname, "..");
const read = (file) => readFile(path.join(root, file), "utf8");
const [template, json, js, css, billion] = await Promise.all([
  "src/get-in.template.html",
  "data/get-in.json",
  "public/get-in/get-in.js",
  "public/get-in/get-in.css",
  "public/billion/data.js"
].map(read));
const data = JSON.parse(json);
const html = renderGetIn(template, data, staffData(billion));

test("door filters and Kento two-call verdicts behave predictably", () => {
  assert.equal(matchesFilter(data.doors[0], "all"), true);
  assert.equal(matchesFilter(data.doors[0], "under-15"), true);
  assert.equal(matchesFilter(data.doors[0], "zero-cash"), false);
  assert.equal(matchesFilter(data.doors[3], "zero-cash"), true);

  assert.match(kentoVerdict(null, null).heading, /hang on your wall/);
  assert.match(kentoVerdict({ name: "lost", rank: "Common" }, null).heading, /highest price/);
  const same = kentoVerdict({ name: "lost", rank: "Common" }, { name: "lost", rank: "Common" });
  assert.match(same.heading, /backed your favorite/);
  assert.match(same.note, /“lost” \(Common\)/);
  const diff = kentoVerdict({ name: "lost", rank: "Common" }, { name: "dungeon", rank: "Rare" });
  assert.match(diff.heading, /two different calls/);
  assert.match(diff.note, /“dungeon” \(Rare\)/);
});

test("scout slip rules sanitize text, clamp confidence and format plain text", () => {
  assert.equal(cleanText("  hello\n\tworld  ", 20), "hello world");
  assert.equal(cleanText("a".repeat(30), 10), "aaaaaaaaaa");
  assert.equal(clampConfidence(2), 5);
  assert.equal(clampConfidence(99), 95);
  assert.equal(clampConfidence("not-a-number"), 60);
  const fallback = buildSlip({ track: "invalid", horizon: "bad", subject: " ", call: "", confidence: 120 });
  assert.equal(fallback.track, SAMPLE_SLIP.track);
  assert.equal(fallback.horizon, SAMPLE_SLIP.horizon);
  assert.equal(fallback.subject, SAMPLE_SLIP.subject);
  assert.equal(fallback.confidence, 95);
  const plain = formatSlipText({
    track: "artist",
    subject: "Spøgelsesmaskinen",
    call: "Strong physical-digital crossover.",
    horizon: "2027-12-31",
    confidence: 70,
    dated: "2026-12-28"
  });
  assert.match(plain, /OFFICE NOUN · DATED SCOUT SLIP/);
  assert.match(plain, /Track: Artist to watch/);
  assert.match(plain, /Confidence: 70% · Check back: December 31, 2027/);
  assert.match(plain, /https:\/\/officenoun\.xyz\/get-in\//);
});

test("all five doors, five Kento cards, whole Nouns and citations work without JavaScript", async () => {
  assert.equal(data.doors.length, 5);
  assert.equal(data.kentoCards.length, 5);
  assert.doesNotMatch(html, /\{\{|\[\[[a-z]|undefined|NaN|stand-in/);
  assert.equal((html.match(/<details open id=/g) ?? []).length, 5);

  // Strict whole-Noun compliance: zero standalone noggles marks anywhere.
  assert.doesNotMatch(css, /noggles|clip-path:polygon/i);
  assert.doesNotMatch(html, /class="noggles"/i);
  const nounSvgs = html.match(/<svg class="noun[^"]*" viewBox="0 0 32 32"/g) ?? [];
  assert.ok(nounSvgs.length >= 13, `expected whole Noun SVGs across header, doors, cards and slip, got ${nounSvgs.length}`);

  for (const c of data.kentoCards) {
    const file = await readFile(path.join(root, "public/get-in", c.img));
    assert.equal(file.subarray(0, 4).toString("ascii"), "RIFF", `${c.img} should be WebP`);
    assert.ok(html.includes(`src="${c.img}"`), c.img);
  }

  for (const d of data.doors) {
    assert.ok(html.includes(`<a href="#${d.slug}">`), d.slug);
    assert.ok(html.includes(`<details open id="${d.slug}" class="card">`), d.slug);
  }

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

test("damaged door, noun, card or source data stop the build", () => {
  const bad = (change, pattern) => {
    const d = structuredClone(data);
    change(d);
    assert.throws(() => check(d), pattern);
  };
  bad((d) => { d.checked = "2026-02-30"; }, /day it was checked/);
  bad((d) => { d.host.body = ""; }, /host\.body is empty/);
  bad((d) => { d.doors[0].noun.head = " "; }, /noun\.head is empty/);
  bad((d) => { d.doors[1].slug = "kento"; }, /own plain slug/);
  bad((d) => { d.doors[0].tags = ["nonexistent"]; }, /invalid tags/);
  bad((d) => { d.doors[0].cta.url = "http://kento.art/"; }, /needs https/);
  bad((d) => { d.kentoCards[0].img = "https://kento.art/x.webp"; }, /local cards/);
  bad((d) => { d.sources[0].url = "http://example.org"; }, /https/);
});

test("the guide discloses holdings, stays local and follows Office Noun copy rules", () => {
  assert.match(html, /Nobody paid us/);
  assert.match(html, /isn’t advice/);
  assert.match(html, /OFFICENOUN/);
  assert.match(html, /Plant by Spøgelsesmaskinen/);
  assert.doesNotMatch(html, /[?&](ref|aff|affiliate|utm_[a-z]+)=/i);
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|localStorage|fetch\(|sendBeacon|XMLHttpRequest/);
  assert.doesNotMatch(html, /\b(moon|100x|get in early|don’t miss|act now|guaranteed)\b/i);
  assert.doesNotMatch(html + js + json, /\u2014/);
  assert.doesNotMatch(html.replace(/<!doctype html>/i, "").replace(/<!--/g, ""), /!(?=[\s<])/);
  const d = structuredClone(data);
  d.doors[0].name = "</script><p>";
  assert.doesNotMatch(words(d), /</);
  assert.equal(JSON.parse(words(d)).doors[0].name, "</script><p>");
  assert.match(css, /@font-face\{font-family:Jost/);
  assert.match(js, /prefers-reduced-motion/);
  assert.equal((html.match(/<h1>/g) ?? []).length, 1);
});

test("the generated guide, data, social card and discovery metadata agree", async (t) => {
  const dist = await mkdtemp(path.join(tmpdir(), "office-get-in-test-"));
  t.after(() => rm(dist, { recursive: true, force: true }));
  const output = (file) => readFile(path.join(dist, file), "utf8");
  const image = await readFile(path.join(root, "public/get-in/card.jpg"));
  assert.equal(image.readUInt16BE(0), 0xffd8);
  assert.ok(image.length < 250e3 && html.length < 300e3);
  const origin = "https://officenoun.xyz";
  const url = origin + "/get-in/";
  await buildGetIn(root, dist);
  assert.equal(await output("get-in/index.html"), html);
  assert.deepEqual(JSON.parse(await output("get-in/entries.json")), open(data));
  const { pages } = JSON.parse(await read("data/search.json"));
  await buildDiscovery(dist, origin, pages);
  const page = await output("get-in/index.html");
  assert.ok(page.includes(`<title>${pages["get-in/"].title}</title>`));
  assert.ok(page.includes(`rel="canonical" href="${url}"`));
  assert.ok(page.includes(`property="og:image" content="${url}card.jpg"`));
  assert.match(page, /type="application\/json" href="entries.json"/);
  const directory = JSON.parse(await output("agents.json"));
  assert.ok(directory.pages.some((p) => p.url === url && p.title === "Where to get in · Office Noun"));
  assert.ok(directory.feeds.some((f) => f.url === url + "entries.json"));
  assert.ok((await output("sitemap.xml")).includes(`<loc>${url}</loc>`));
  assert.ok((await output("llms.txt")).includes(url + "entries.json"));
});
