import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildDiscovery } from "../scripts/discovery.mjs";
import { buildNineToFive, check, cite, open, renderNineToFive, words } from "../scripts/nine-to-five.mjs";
import { staffData } from "../scripts/new-starters.mjs";
import { START_SCORE, clampScore, formatPolicyText, formatShiftReceipt, shiftTitle, tallyShift } from "../public/nine-to-five/rules.js";

const root = path.resolve(import.meta.dirname, "..");
const read = (file) => readFile(path.join(root, file), "utf8");
const [template, json, js, css, billion] = await Promise.all([
  "src/nine-to-five.template.html",
  "data/nine-to-five.json",
  "public/nine-to-five/nine-to-five.js",
  "public/nine-to-five/nine-to-five.css",
  "public/billion/data.js"
].map(read));
const data = JSON.parse(json);
const html = renderNineToFive(template, data, staffData(billion));

test("shift scoring clamps bounds, tallies picks and produces clear verdicts", () => {
  assert.equal(clampScore(-10), 0);
  assert.equal(clampScore(150), 100);
  assert.equal(clampScore("bad"), START_SCORE);

  const best = tallyShift(data.shift, [0, 0, 0, 0, 0, 0]);
  assert.equal(best.completed, 6);
  assert.equal(best.total, 6);
  assert.ok(best.audit >= 85 && best.velocity >= 80 && best.sanity >= 80);
  assert.equal(shiftTitle(best).title, "Audit-Proof 2027 Desk Lead");

  const reckless = tallyShift(data.shift, [1, 1, 1, 1, 2, 2]);
  assert.ok(reckless.audit < 55);
  assert.equal(shiftTitle(reckless).title, "Audit Finding Pending");

  const receipt = formatShiftReceipt(best, "2026-12-28");
  assert.match(receipt, /OFFICE NOUN · 9-TO-5 DESK SHIFT RECEIPT/);
  assert.match(receipt, /Audit-Proof 2027 Desk Lead/);
  assert.match(receipt, /https:\/\/officenoun\.xyz\/nine-to-five\//);
});

test("guardrails policy formatter groups rules and sanitizes team names", () => {
  const allOn = new Set(data.guardrails.map((g) => g.id));
  const out = formatPolicyText(data.guardrails, allOn, "  Treasury\nTeam  ", "2026-12-28");
  assert.match(out, /2027 AI GUARDRAILS POLICY \(TREASURY TEAM\)/);
  assert.match(out, /AI MAY READ \(READ-ONLY\)/);
  assert.match(out, /AI MAY DRAFT \(UNPOSTED\)/);
  assert.match(out, /HUMAN \+ DETERMINISTIC CODE REQUIRED/);
  const empty = formatPolicyText(data.guardrails, new Set(), "", "2026-12-28");
  assert.match(empty, /FINANCE DESK/);
  assert.match(empty, /- None selected/);
});

test("all six hours, five rails, five skills, whole Nouns and citations work without JavaScript", () => {
  assert.equal(data.shift.length, 6);
  assert.equal(data.rails.length, 5);
  assert.equal(data.skills.length, 5);
  assert.doesNotMatch(html, /\{\{|\[\[[a-z]|undefined|NaN|stand-in/);
  assert.equal((html.match(/<details open id=/g) ?? []).length, 5);

  // Strict whole-Noun compliance: zero standalone noggles marks anywhere.
  assert.doesNotMatch(css, /noggles|clip-path:polygon/i);
  assert.doesNotMatch(html, /class="noggles"/i);
  const nounSvgs = html.match(/<svg class="noun[^"]*" viewBox="0 0 32 32"/g) ?? [];
  assert.ok(nounSvgs.length >= 13, `expected whole Noun SVGs across header, shift, skills and tab, got ${nounSvgs.length}`);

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

test("damaged shift, noun, rail or source data stop the build", () => {
  const bad = (change, pattern) => {
    const d = structuredClone(data);
    change(d);
    assert.throws(() => check(d), pattern);
  };
  bad((d) => { d.checked = "2026-02-30"; }, /day it was checked/);
  bad((d) => { d.host.head = ""; }, /host\.head is empty/);
  bad((d) => { d.shift[0].noun.body = " "; }, /noun\.body is empty/);
  bad((d) => { d.shift[0].choices.pop(); }, /three choices/);
  bad((d) => { d.guardrails[0].group = "yolo"; }, /bad group/);
  bad((d) => { d.sources[0].url = "http://example.org"; }, /https/);
});

test("the guide discloses holdings, stays local and follows Office Noun copy rules", () => {
  assert.match(html, /Nobody paid us/);
  assert.match(html, /isn’t advice/);
  assert.match(html, /OFFICENOUN/);
  assert.doesNotMatch(html, /[?&](ref|aff|affiliate|utm_[a-z]+)=/i);
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|localStorage|fetch\(|sendBeacon|XMLHttpRequest/);
  assert.doesNotMatch(html, /\b(moon|100x|get in early|don’t miss|act now|guaranteed)\b/i);
  assert.doesNotMatch(html + js + json, /\u2014/);
  assert.doesNotMatch(html.replace(/<!doctype html>/i, "").replace(/<!--/g, ""), /!(?=[\s<])/);
  const d = structuredClone(data);
  d.shift[0].title = "</script><p>";
  assert.doesNotMatch(words(d), /</);
  assert.equal(JSON.parse(words(d)).shift[0].title, "</script><p>");
  assert.match(css, /@font-face\{font-family:Jost/);
  assert.match(js, /prefers-reduced-motion/);
  assert.equal((html.match(/<h1>/g) ?? []).length, 1);
});

test("the generated guide, data, social card and discovery metadata agree", async (t) => {
  const dist = await mkdtemp(path.join(tmpdir(), "office-nine-to-five-test-"));
  t.after(() => rm(dist, { recursive: true, force: true }));
  const output = (file) => readFile(path.join(dist, file), "utf8");
  const image = await readFile(path.join(root, "public/nine-to-five/card.jpg"));
  assert.equal(image.readUInt16BE(0), 0xffd8);
  assert.ok(image.length < 250e3 && html.length < 300e3);
  const origin = "https://officenoun.xyz";
  const url = origin + "/nine-to-five/";
  await buildNineToFive(root, dist);
  assert.equal(await output("nine-to-five/index.html"), html);
  assert.deepEqual(JSON.parse(await output("nine-to-five/desk.json")), open(data));
  const { pages } = JSON.parse(await read("data/search.json"));
  await buildDiscovery(dist, origin, pages);
  const page = await output("nine-to-five/index.html");
  assert.ok(page.includes(`<title>${pages["nine-to-five/"].title}</title>`));
  assert.ok(page.includes(`rel="canonical" href="${url}"`));
  assert.ok(page.includes(`property="og:image" content="${url}card.jpg"`));
  assert.match(page, /type="application\/json" href="desk.json"/);
  const directory = JSON.parse(await output("agents.json"));
  assert.ok(directory.pages.some((p) => p.url === url && p.title === "The 9-to-5 desk · Office Noun"));
  assert.ok(directory.feeds.some((f) => f.url === url + "desk.json"));
  assert.ok((await output("sitemap.xml")).includes(`<loc>${url}</loc>`));
  assert.ok((await output("llms.txt")).includes(url + "desk.json"));
});
