import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { address, BICYCLE, byKey, checkName, composeUrl, fromHash, hashOf, isOpen, keyOf, looks, match, SHAPES, spare, spareIndex, SPARES, today } from "../public/presents/rules.js";
import { BANNED, library, nameList, png, sheet, spareList } from "../scripts/presents.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFile(path.join(root, f));
const data = JSON.parse(await read("public/presents/people.json"));
const people = data.people;
const PINNED = ["box kraft #c99a5f","box checks #1f5a4c"];

test("presents: find yours by name or number, in any script", () => {
  const list = [{ n: 1, name: "José", i: 0 }, { n: 47, name: "サム", i: 1 }, { n: 7, name: "笑口常开", i: 2 }, { n: 8, name: "민지 Kim", i: 3 }, { name: "SK", i: 4 }];
  assert.equal(match("jose", list)[0].n, 1);
  assert.equal(match("47", list)[0].name, "サム");
  assert.equal(match("#47", list)[0].name, "サム");
  assert.equal(match("口常", list)[0].n, 7);
  assert.equal(match("민지", list)[0].n, 8);
  assert.equal(match("kim", list)[0].n, 8);
  assert.equal(match("サム", list)[0].n, 47);
  assert.deepEqual(match("ザム", list), []);
  assert.equal(match("a", Array.from({ length: 20 }, (_, i) => ({ n: i + 1, name: `aa${i}`, i }))).length, 8);
  for (const p of people) {
    assert.ok(match(p.name, people).some((m) => m.name === p.name), p.name);
    assert.equal(byKey(people, keyOf(p))?.name, p.name);
    assert.equal(fromHash(hashOf(p), people)?.i, p.i, p.name);
  }
  assert.equal(fromHash("#47", people).n, 47);
  assert.equal(fromHash("#sk", people).name, "SK");
  assert.equal(fromHash("#nobody-at-all-here", people), null);
  assert.equal(fromHash("#%", people), null);
});

test("presents: they open on the 25th where the viewer is", () => {
  const t = Date.parse("2026-12-24T15:00:00Z"); // midnight in tokyo
  const at = (ms, zone) => isOpen(today("", ms, zone).shown);
  assert.equal(at(t - 1000, "Asia/Tokyo"), false);
  assert.equal(at(t, "Asia/Tokyo"), true);
  assert.equal(at(t, "Europe/London"), false);
  assert.equal(at(Date.parse("2026-12-25T00:00:00Z"), "Europe/London"), true);
  assert.equal(at(Date.parse("2026-12-25T07:59:59Z"), "America/Los_Angeles"), false);
  assert.equal(at(Date.parse("2026-12-25T08:00:00Z"), "America/Los_Angeles"), true);
  assert.equal(at(Date.parse("2027-01-03T12:00:00Z"), "Europe/London"), true);
  const pretend = today("?today=2026-12-25", t - 86400000, "Europe/London");
  assert.deepEqual(pretend, { real: "2026-12-23", shown: "2026-12-25", pretending: true });
  assert.equal(today("?today=christmas", t, "Europe/London").pretending, false);
});

test("presents: the same number always looks the same", () => {
  for (const p of people) {
    const a = looks(p);
    assert.deepEqual(looks({ ...p, name: p.n ? "renamed" : p.name, i: 9 }), a);
    assert.ok(SHAPES.includes(a.shape));
    assert.notEqual(a.ribbon, a.ground);
    assert.equal(a.shape === "bicycle", p.n === BICYCLE);
  }
  // pinned, so a change to the sums doesn't quietly rewrap everybody
  assert.deepEqual([47, 1].map((n) => `${looks({ n }).shape} ${looks({ n }).paper} ${looks({ n }).ground}`), PINNED);
  const kinds = new Set(Array.from({ length: 300 }, (_, i) => looks({ n: i + 1 }).shape));
  assert.equal(kinds.size, SHAPES.length);
});

test("presents: a name with html in it stays words", async () => {
  const nasty = `<img src=x onerror=1>"&'`;
  const { name, why } = checkName(nasty);
  assert.equal(why, "");
  const p = spare(name);
  assert.ok(!/[<>"' ]/.test(hashOf(p)));
  assert.ok(!/[<>" ]/.test(address(p)));
  assert.equal(fromHash(hashOf(p), people).name, name);
  assert.ok(!composeUrl(p, true).includes("<"));
  assert.ok(!nameList([{ n: 1, name: nasty }]).includes("<img"));
  for (const file of ["presents.js", "art.js"]) assert.ok(!/innerHTML|insertAdjacentHTML|outerHTML|document\.write/.test((await read(`public/presents/${file}`)).toString()), file);
});

test("presents: what goes on a tag", () => {
  assert.equal(checkName("   ").name, "");
  assert.ok(checkName("").why);
  assert.equal([...checkName("x".repeat(80)).name].length, 24);
  assert.equal([...checkName("笑".repeat(30)).name].length, 24);
  assert.ok(checkName("see www.example.com").why);
  assert.ok(checkName("abc\u202Edef").why);
  assert.equal(fromHash("#for=www.example.com", people), null);
  assert.equal(fromHash("#for=Aunt%20Margaret", people).name, "Aunt Margaret");
});

test("presents: the spare for a name never changes", () => {
  assert.equal(spareIndex("Aunt Margaret"), spareIndex("aunt margaret"));
  assert.equal(spare("wren").i, spare("wren").i);
  const seen = new Set(Array.from({ length: 2000 }, (_, i) => spareIndex(`name ${i}`)));
  assert.equal(seen.size, SPARES);
  assert.ok([...seen].every((i) => i >= 0 && i < SPARES));
});

test("presents: the spares are whole official nouns, none with a head we leave out", async () => {
  const lib = await library(root), listed = JSON.parse(await read("public/presents/spares.json"));
  assert.equal(listed.nouns.length, SPARES);
  assert.deepEqual(listed.nouns, spareList(lib));
  for (const [head, body, accessory, glasses] of listed.nouns) {
    assert.ok(!BANNED.includes(head), head);
    for (const part of [head, body, accessory, glasses]) assert.ok(!part.startsWith("office-"), part);
  }
  assert.ok(png(sheet(lib, listed.nouns, listed.cols)).equals(await read("public/presents/spares.png")), "spares.png is what spares.json says");
});

test("presents: without javascript there's still the title and the names", async () => {
  const html = (await read("public/presents/index.html")).toString();
  assert.match(html, /<h1>there's one for everybody\.<\/h1>/);
  assert.match(html, /<noscript><details><summary>[^<]+<\/summary><ul><!--names--><\/ul><\/details><\/noscript>/);
  assert.ok((await read("public/presents/card.jpg")).length < 250_000);
});
