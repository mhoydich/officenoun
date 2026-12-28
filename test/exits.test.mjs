import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildDiscovery } from "../scripts/discovery.mjs";
import { buildExits, check, cite, open, renderExits, words } from "../scripts/exits.mjs";
import { staffData } from "../scripts/new-starters.mjs";
import { HIGH, LOW, START, amount, dollars, lossRange, money, pack, receipt, round, snapshot, tally, until, walk } from "../public/exits/rules.js";

const root = path.resolve(import.meta.dirname, "..");
const read = file => readFile(path.join(root, file), "utf8");
const [template, json, js, css, billion] = await Promise.all([
  "src/exits.template.html", "data/exits.json", "public/exits/exits.js", "public/exits/exits.css", "public/billion/data.js"
].map(read));
const data = JSON.parse(json);
const html = renderExits(template, data, staffData(billion));
const rooms = data.wings.flatMap(w => w.rooms);
const fee = slug => rooms.find(r => r.slug === slug).fee;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} differs from ${b}`);

test("one budget covers both sides of the trade, including minimum and small-order fees", () => {
  assert.equal(money(walk(fee("cards"), 10).out), "$8.37");
  assert.equal(money(walk(fee("cards"), 10.01).out), "$8.28");
  assert.equal(walk(fee("cards"), 100).out, 86.35);
  assert.equal(walk(fee("sneakers"), 100).out, 88);
  near(walk(fee("sneakers"), 20).out, 14.4);
  near(walk(fee("houses"), 100).out, 100 / 1.025 * 0.975);
  near(walk(fee("memecoins"), 100).out, 100 / 1.0125 * 0.9875);
  assert.equal(walk({ sell: [[10, 50]] }, 10).out, 0);
  assert.equal(walk({}, 0).share, 0);
  for (const { fee } of rooms.filter(r => r.fee)) {
    for (const n of [LOW, 10.01, 55.56, START, 1250.5, HIGH]) {
      const w = walk(fee, n);
      near(w.out + w.stays, n);
      assert.ok(w.out >= 0 && w.out <= n);
      near(w.share, w.out / n);
    }
  }
});

test("50 cent contracts are whole and unspent change stays in the balance", () => {
  const quote = cash => walk(fee("predictions"), cash);
  assert.equal(quote(100).contracts, 193);
  assert.equal(quote(100).price, 96.5);
  near(quote(100).out, 100 - 2 * 193 * 0.0175);
  assert.equal(money(quote(100).out), "$93.25");
  assert.equal(quote(10.34).contracts, 19);
  assert.equal(quote(10.35).contracts, 20);
});

test("the fixed-return illustration counts sales separately from losses", () => {
  const rows = round(0.5, 100, 4);
  assert.deepEqual(rows.map(r => r.left), [50, 25, 12.5, 6.25]);
  assert.deepEqual(rows.map(r => r.spent), [100, 150, 175, 187.5]);
  assert.equal(rows[3].lost, 93.75);
  assert.equal(until(0.5, 0.5), 2, "strictly less than half");
  assert.equal(until(0.9, 0.5), 7);
  assert.equal(until(1, 0.5), Infinity);
  const ten = round(0.9, 100, 10);
  assert.deepEqual(receipt(ten)[0], ["first 2", "$190"]);
  assert.equal(receipt(ten).length, 9);
  assert.ok(tally(ten.at(-1)).includes("$34.87 left. You’ve lost $65.13. The register shows $651.32"));
  assert.ok(html.includes(tally(ten.at(-1))));
  assert.deepEqual(receipt([]), []);
  assert.match(tally(), /\$100.*\$0/);
});

test("the saved listing uses exclusive upper limits and a reported, changing mean", () => {
  const example = snapshot(data.rips.machine);
  assert.deepEqual(example.lines.map(r => [r.chance, r.worth, r.high]), [
    [80, 50, 99.99], [15, 100, 199.99], [4, 200, 499.99], [1, 500, 10000.99]
  ]);
  const result = pack(example);
  near(result.dollars, 94.701659345);
  assert.equal(result.threshold, 111.12);
  assert.equal(lossRange(result), "80% to 95%");
  const bounds = pack({ ...example, mean: null });
  assert.equal(bounds.dollars, null);
  near(bounds.min, 61.2);
  near(bounds.max, 207);
  assert.equal(pack({ ...example, mean: 99999 }), null);
  assert.match(html, /94\.70 USDC/);
  assert.match(html, /at least 80%/);
  assert.match(html, /95%/);
  assert.match(html, /\$111\.12/);
  assert.match(html, /Dec 28, 2026, 10:30 AM PST/);
});

test("exact values, a zero buyback and cent boundaries have unambiguous results", () => {
  const exact = { price: 50, buyback: 90, lines: [{ chance: 80, worth: 30 }, { chance: 18, worth: 60 }, { chance: 2, worth: 600 }] };
  near(pack(exact).dollars, 42.12);
  assert.equal(lossRange(pack(exact)), "80%");
  const one = { price: 100, buyback: 90, lines: [{ chance: 100, worth: 60 }] };
  assert.equal(pack(one).dollars, 54);
  assert.equal(pack({ ...one, buyback: 0 }).threshold, null);
  assert.equal(pack({ ...one, buyback: 0 }).behind, 1);
  for (const [worth, expected] of [[111.11, 1], [111.12, 0]]) {
    assert.equal(pack({ ...one, lines: [{ chance: 100, worth }] }).behind, expected);
  }
  assert.equal(pack({ ...one, price: 54 }).behind, 0, "break-even is not a loss");
  const tiny = { ...one, lines: [{ chance: 0.000001, worth: 5 }, { chance: 99.999999, worth: 400 }] };
  assert.equal(lossRange(pack(tiny)), "0.000001%");
});

test("the calculator never normalizes incomplete odds or accepts reversed bands", () => {
  const example = { price: 100, buyback: 90, lines: [{ chance: 100, worth: 60 }] };
  for (const invalid of [
    { buyback: -1 }, { buyback: 101 }, { price: 1.999 }, { price: 0 }, { price: NaN }, { lines: [] },
    { lines: [{ chance: 99.999999, worth: 10 }] }, { lines: [{ chance: 100, worth: 1, high: 0 }] },
    { lines: [{ chance: 100, worth: null }] }, { lines: [{ chance: 100, worth: -1 }] },
    { lines: [{ chance: 60, worth: 100 }, { chance: 41, worth: 1 }] }
  ]) assert.equal(pack({ ...example, ...invalid }), null);
});

test("prices and percentages reject ambiguous input and preserve cents", () => {
  assert.deepEqual(["$1,250.50", "86", " 40 ", ".50", "", "abc", "-5", "0", "1e3", "1,20", "4.001"].map(n => amount(n)),
    [1250.5, 86, 40, 0.5, null, null, null, null, null, null, null]);
  const percent = n => amount(n, { percent: true, zero: true });
  assert.deepEqual(["100%", "0", "0.000001", ".3", "100.1", "1e2", "0.0000001", "$5"].map(percent), [100, 0, 0.000001, .3, null, null, null, null]);
  assert.deepEqual([86.35, 88, 1234.5, 8.2, -3].map(money), ["$86.35", "$88", "$1,234.50", "$8.20", "−$3"]);
  assert.deepEqual([86.35, 8.2, 4317.4].map(dollars), ["$86", "$8.20", "$4,317"]);
});

test("all 12 rooms, estimates and citations are readable without JavaScript", () => {
  assert.equal(rooms.length, 12);
  const index = open(data);
  assert.deepEqual(index.rooms.map(r => r.left), [86.35, 88, null, null, 93.25, null, null, 95.12, null, 99, 97.53, null]);
  assert.deepEqual(index.pack.lossProbability, [0.8, 0.95]);
  assert.deepEqual(index.pack.machine, data.rips.machine);
  assert.doesNotMatch(html, /\{\{|\[\[[a-z]|undefined|NaN|stand-in/);
  assert.equal((html.match(/<details open id=/g) ?? []).length, 12);
  for (const r of rooms) {
    assert.ok(html.includes(`<a href="#${r.slug}">`));
    const body = html.split(`<details open id="${r.slug}" class="card">`)[1].split("</details>")[0];
    const exportRoom = index.rooms.find(row => row.slug === r.slug);
    assert.ok(body.includes(`<strong>${r.fee ? money(exportRoom.left) : exportRoom.limitation}</strong>`), r.slug);
    assert.match(r.take.say, /\[\[/, `${r.slug} needs a fee or limitation source`);
    assert.ok(exportRoom.sources.length > 0);
    assert.ok(exportRoom.sources.every(id => data.sources.some(s => s.id === id)));
    assert.doesNotMatch(JSON.stringify(exportRoom), /\[\[[a-z]/);
  }
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, "no duplicate id");
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), `missing #${id}`);
  const listed = [...html.matchAll(/<li id="s(\d+)"><a href="(https:\/\/[^"]+)"/g)];
  assert.equal(listed.length, data.sources.length);
  assert.equal(new Set(listed.map(m => m[2])).size, listed.length);
  for (const [, n] of listed) assert.ok(html.includes(`href="#s${n}"`));
  assert.throws(() => cite("a [[nobody]]", []), /nothing's listed/);
  assert.throws(() => cite("a", [{ id: "spare" }]), /never used/);
});

test("damaged fee, odds, source and plan data stop the build", () => {
  const bad = (change, pattern) => {
    const d = structuredClone(data);
    change(d);
    assert.throws(() => check(d), pattern);
  };
  bad(d => { d.wings[0].rooms[1].slug = "cards"; }, /own plain slug/);
  bad(d => { d.wings[0].rooms[0].fee = { sell: [[-1, 0]] }; }, /percent, dollars/);
  bad(d => { d.wings[0].rooms[0].door = "cat flap"; }, /what kind of door/);
  bad(d => { d.sources[0].url = "http://example.org"; }, /https/);
  bad(d => { d.wings[1].rooms.pop(); }, /two sides/);
  bad(d => { d.wings[0].rooms[0].late = " "; }, /late is empty/);
  bad(d => { d.checked = "2026-02-30"; }, /day it was checked/);
  bad(d => { d.rips.machine.odds.epic = 0.02; }, /odds/);
  bad(d => { d.rips.machine.tierRanges.common.end = 200; }, /loss bounds/);
  bad(d => { d.rips.machine.ev = 1000; }, /odds/);
  bad(d => { d.rips.observed = ""; }, /snapshot/);
});

test("the guide discloses holdings and keeps reader inputs local", () => {
  assert.match(html, /Nobody paid us/);
  assert.match(html, /isn’t advice/);
  assert.match(html, /OFFICENOUN/);
  assert.match(html, /we hold some/i);
  assert.doesNotMatch(html, /[?&](ref|aff|affiliate|utm_[a-z]+)=/i);
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|localStorage|fetch\(|sendBeacon|XMLHttpRequest/);
  assert.doesNotMatch(html, /\b(moon|100x|get in early|don’t miss|act now|guaranteed)\b/i);
  assert.doesNotMatch(html + js + json, /\u2014/);
  assert.doesNotMatch(html.replace(/<!doctype html>/i, "").replace(/<!--/g, ""), /!(?=[\s<])/);
  const d = structuredClone(data);
  d.wings[0].rooms[0].name = "</script><p>";
  assert.doesNotMatch(words(d), /</);
  assert.equal(JSON.parse(words(d)).rooms.cards.name, "</script><p>");
  assert.match(css, /@font-face\{font-family:Jost/);
  assert.match(js, /prefers-reduced-motion/);
  assert.equal((html.match(/<h1>/g) ?? []).length, 1);
});

test("the generated guide, data, social card and discovery metadata agree", async t => {
  const dist = await mkdtemp(path.join(tmpdir(), "office-exits-test-"));
  t.after(() => rm(dist, { recursive: true, force: true }));
  const output = file => readFile(path.join(dist, file), "utf8");
  const image = await readFile(path.join(root, "public/exits/card.jpg"));
  assert.equal(image.readUInt16BE(0), 0xffd8);
  assert.ok(image.length < 250e3 && html.length < 300e3);
  const origin = "https://officenoun.xyz", url = origin + "/exits/";
  await buildExits(root, dist);
  assert.equal(await output("exits/index.html"), html);
  assert.deepEqual(JSON.parse(await output("exits/rooms.json")), open(data));
  const { pages } = JSON.parse(await read("data/search.json"));
  await buildDiscovery(dist, origin, pages);
  const page = await output("exits/index.html");
  assert.ok(page.includes(`<title>${pages["exits/"].title}</title>`));
  assert.ok(page.includes(`rel="canonical" href="${url}"`));
  assert.ok(page.includes(`property="og:image" content="${url}card.jpg"`));
  assert.match(page, /type="application\/json" href="rooms.json"/);
  const directory = JSON.parse(await output("agents.json"));
  assert.ok(directory.pages.some(p => p.url === url && p.title === "Where the exits are · Office Noun"));
  assert.ok(directory.feeds.some(f => f.url === url + "rooms.json"));
  assert.ok((await output("sitemap.xml")).includes(`<loc>${url}</loc>`));
  assert.ok((await output("llms.txt")).includes(url + "rooms.json"));
});
