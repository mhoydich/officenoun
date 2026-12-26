import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pick, size, holds } from "../scripts/link-shelf.mjs";
const load = async (f) => JSON.parse(await readFile(new URL("../data/" + f, import.meta.url), "utf8"));
const { links } = await load("links.json"), { items } = await load("replies.json");
const OURS = /^(officenoun\.xyz|pointcast\.xyz|elsegundo\.xyz|nounsmoney\.xyz|tonebloom\.xyz|passportz\.xyz|thasher\.xyz|tez-cast\.pages\.dev)(\/[\w/-]+)?$/;

test("the shelf only has our own pages, once each, and none of the ones kept apart", () => {
  assert.equal(new Set(links.map((l) => l.url)).size, links.length);
  for (const l of links) { assert.match(l.url, OURS); assert.doesNotMatch(l.url, /\/(pray|two|sky|lamps?|shop|special|faucet|door|yield|taproom)\b/); assert.ok(l.say && l.from && l.about.length, l.url); }
});
test("twenty answers in a row fit, cross the projects, and no two are the same", () => {
  const texts = [], seen = new Set();
  for (let i = 0; i < 20; i++) {
    const p = pick(links, texts, { about: ["", "frogs", "pickleball", "art"][i % 4] });
    assert.ok(size(p.text) <= 280, p.text); assert.ok(p.links.length >= 4, p.text);
    assert.ok(new Set(p.links.map((l) => l.from)).size >= 3, p.text);
    const key = p.links.map((l) => l.url).sort().join(" "); assert.ok(!seen.has(key), key); seen.add(key); texts.unshift(p.text);
  }
});
test("a page inside another page isn't counted as the page", () => {
  assert.ok(holds("go to elsegundo.xyz/froggos", "elsegundo.xyz/froggos")); assert.ok(!holds("go to elsegundo.xyz/froggos", "elsegundo.xyz"));
});
test("a links post (its id ends in -links) only points at us", () => {
  for (const r of items) { const u = r.text.match(/[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}(?:\/[\w/-]*)?/g) ?? []; if (r.id.endsWith("-links")) for (const x of u) assert.match(x.replace(/\/$/, ""), OURS, r.id); }
});
