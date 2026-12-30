import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import vm from "node:vm";
import { BOTTOM, buildBlock, cast, chain, check, coming, feed, fill, fingerprint, recipe, wash, when } from "../scripts/block.mjs";
import { staffData } from "../scripts/new-starters.mjs";

const root = path.resolve(import.meta.dirname, "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const data = JSON.parse(read("data/block.json"));
const staff = staffData(read("public/billion/data.js"));
const page = read("public/block/index.html");
const js = read("public/block/block.js");
const embedJs = read("public/block/embed.js");

test("all 25 places check out, every map piece and Noun is real, and the copy stays plain", () => {
  check(data);
  assert.equal(data.blocks.length, 25);
  assert.throws(() => check({ blocks: [data.blocks[0], data.blocks[0]] }));
  assert.throws(() => check({ blocks: [{ ...data.blocks[0], url: "http://example.com/" }] }));
  assert.throws(() => check({ blocks: [{ ...data.blocks[0], next: [{ id: "nobody", why: "missing" }] }] }));

  for (const b of data.blocks) {
    assert.ok(statSync(path.join(root, "public/block/map", `${b.id}.webp`)).size > 1000, b.id);
    assert.ok(b.line.length <= 48 && b.line === b.line.toLowerCase() && !/[—–!]$/.test(b.line), b.id);
    for (const t of b.things) {
      assert.ok(t.name.length <= 32, t.name);
      assert.ok(t.say.length <= 60 && t.say === t.say.toLowerCase() && !/[—–!.]/.test(t.say), t.name);
    }
    for (const s of b.next) {
      assert.ok(s.why.length <= 44 && s.why === s.why.toLowerCase() && !/[—–!.]/.test(s.why), `${b.id}->${s.id}`);
    }
  }
  const sprites = cast(data, staff);
  for (const b of [...data.blocks, ...data.crew]) assert.ok(sprites.includes(`id="n-${b.id}"`), b.id);

  assert.ok(statSync(path.join(root, "public/block/card.jpg")).size < 250_000);
  for (const asset of ["segundo.woff2", "chain/all.webp", "chain/handle.webp", "chain/link.webp", "chain/tag.webp", "wash/paper.webp", "wash/pink.webp", "wash/yellow.webp", "wash/blue.webp"]) {
    assert.ok(statSync(path.join(root, "public/block", asset)).size > 500, asset);
  }
});

test("every block hashes the one under it, and changing one word breaks everything above it", () => {
  const now = Date.parse("2026-12-27T21:00:00Z");
  const links = chain(data, now);
  assert.equal(links.length, 25);
  assert.equal(links[0].n, 25);
  assert.equal(links.at(-1).n, 1);
  assert.equal(links.at(-1).under, BOTTOM);
  for (let i = links.length - 1; i >= 0; i--) {
    const expectedUnder = i === links.length - 1 ? BOTTOM : links[i + 1].print;
    assert.equal(links[i].under, expectedUnder, links[i].block.id);
    assert.equal(links[i].print, fingerprint(recipe(links[i].block, expectedUnder)), links[i].block.id);
  }

  const tampered = structuredClone(data);
  const bottomBlock = tampered.blocks.find((b) => b.id === links.at(-1).block.id);
  bottomBlock.url = "https://changed.example.com/";
  const after = chain(tampered, now);
  for (let i = 0; i < links.length; i++) assert.notEqual(after[i].print, links[i].print);
});

test("held launches stay unlinked until their day and unlock automatically once open", () => {
  const before = Date.parse("2026-12-27T21:00:00Z");
  const after = Date.parse("2027-01-02T12:00:00Z");
  const htmlBefore = fill(page, data, staff, before);
  const htmlAfter = fill(page, data, staff, after);
  assert.doesNotMatch(htmlBefore, /<!--\w+-->/);
  assert.ok(htmlBefore.includes('data-held="https://officenoun.xyz/annual-report/"'));
  assert.ok(!htmlBefore.includes('href="https://officenoun.xyz/annual-report/"'));
  assert.ok(htmlBefore.includes('data-held="https://officenoun.xyz/new-starters/"'));
  assert.ok(htmlAfter.includes('href="https://officenoun.xyz/annual-report/"'));
  assert.ok(htmlAfter.includes('href="https://officenoun.xyz/new-starters/"'));
  assert.equal(coming(data, before).length, 6);
  assert.equal(coming(data, after).length, 1);
  assert.equal(when({ date: "2026-12-23", opens: "2026-12-31T02:00:00-08:00" }, before), "opens december 31, 2am");
  assert.equal(wash({ date: "2026-12-27" }, before), "new");
});

test("buildBlock writes index.html and chain.json with matching fingerprints", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "block-"));
  try {
    const { cp } = await import("node:fs/promises");
    await cp(path.join(root, "public/block"), path.join(dir, "block"), { recursive: true });
    const now = Date.parse("2026-12-27T21:00:00Z");
    await buildBlock(root, dir, "https://officenoun.xyz", now);
    const outHtml = readFileSync(path.join(dir, "block/index.html"), "utf8");
    const outFeed = JSON.parse(readFileSync(path.join(dir, "block/chain.json"), "utf8"));
    assert.equal(outFeed.blocks.length, 25);
    assert.equal(outFeed.embed, "https://officenoun.xyz/block/embed.js");
    assert.ok(outHtml.includes(`data-print="${outFeed.blocks[0].fingerprint}"`));
    const office = outFeed.blocks.find((b) => b.id === "officenoun");
    assert.equal(office.things.find((t) => t.name === "annual report 2026").held, true);
    const later = feed(data, "https://officenoun.xyz", Date.parse("2027-01-02T12:00:00Z"));
    assert.equal(later.blocks.find((b) => b.id === "officenoun").things.find((t) => t.name === "annual report 2026").held, undefined);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("embed.js renders safely with textContent only, respects held items, and rejects non-https URLs", () => {
  assert.doesNotMatch(embedJs, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|localStorage|sessionStorage|cookie/);
  const makeNode = (tag) => ({
    tag, className: "", textContent: "", attrs: {}, children: [],
    setAttribute(k, v) { this.attrs[k] = v; },
    append(...xs) { this.children.push(...xs); }
  });
  // embed.js asks what time it is, so the test has its own clock. With the real one it stopped passing the day the report opened.
  const now = Date.parse("2026-12-27T21:00:00Z");
  class At extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } }
  const ctx = vm.createContext({
    URL,
    Date: At,
    module: { exports: {} },
    document: { createElement: makeNode }
  });
  vm.runInContext(embedJs, ctx);
  const { render, safeUrl } = ctx.module.exports;
  assert.equal(safeUrl("https://pointcast.xyz/"), "https://pointcast.xyz/");
  assert.equal(safeUrl("javascript:alert(1)"), null);
  assert.equal(safeUrl("http://insecure.example/"), null);

  const shadow = { textContent: "", children: [], append(...xs) { this.children.push(...xs); } };
  const host = { shadowRoot: null, attachShadow() { this.shadowRoot = shadow; return shadow; } };
  render(host, feed(data, "https://officenoun.xyz", now), "officenoun");
  const allNodes = [];
  const walk = (n) => { allNodes.push(n); for (const c of n.children ?? []) walk(c); };
  walk(shadow);
  const heldRow = allNodes.find((n) => n.tag === "div" && n.className === "row" && n.children.some((c) => c.textContent === "annual report 2026"));
  assert.ok(heldRow, "held item is rendered as a non-clickable row");
  assert.ok(!allNodes.some((n) => n.tag === "a" && n.href === "https://officenoun.xyz/annual-report/"));
  assert.ok(allNodes.some((n) => n.tag === "a" && n.href === "https://pointcast.xyz/"));
});

test("block.js sends nothing anywhere, credits public-domain sources, and is wired into the site", () => {
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|localStorage|sessionStorage|cookie|fetch\(|sendBeacon|WebSocket/);
  assert.match(page, /Sanborn fire insurance map of El Segundo, February 1917/);
  assert.match(page, /Smithsonian, National Museum of American History/);
  assert.match(page, /Not affiliated with Nouns DAO/);
  assert.doesNotMatch(page + js + JSON.stringify(data), /[1-9A-HJ-NP-Za-km-z]{43,44}(?![\w+/=])|\$[A-Z]{3,}/);
  assert.match(read("public/links/index.html"), /href="\.\.\/block\/"/);
  assert.match(read("src/index.template.html"), /\/block\//);
  assert.match(read("scripts/build.mjs"), /buildBlock/);
  assert.match(read("scripts/build.mjs"), /"block"/);
});
