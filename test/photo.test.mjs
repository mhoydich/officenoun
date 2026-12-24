import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as R from "../public/photo/rules.js";
import { buildPhoto, photoPage } from "../scripts/photo.mjs";
import { receiptPage } from "../scripts/receipts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const data = JSON.parse(read("public/photo/photo.json"));
const list = (...names) => names.map((name, i) => ({ n: i + 1, name, x: 0, y: 0 }));
const names = (q, l) => R.match(q, l).map((p) => p.name);

test("finding somebody: accents, capitals, cjk, numbers, parts of names, best first", () => {
  const l = list("Zoë Åsa", "笑口常开", "サム", "김 하나", "hakuna_matata", "Daniel", "Dann", "Jordan", "NO.12", "ザ");
  assert.deepEqual(names("zoe asa", l), ["Zoë Åsa"]);
  assert.deepEqual(names("ZOË", l), ["Zoë Åsa"]);
  assert.deepEqual(names("常开", l), ["笑口常开"]);
  assert.deepEqual(names("サ", l), ["サム"]); // ザ is another letter
  assert.deepEqual(names("하나", l), ["김 하나"]);
  assert.deepEqual(names("hakuna matata", l), ["hakuna_matata"]);
  assert.deepEqual(names("dan", l), ["Dann", "Daniel", "Jordan"]);
  assert.equal(names("9", l)[0], "NO.12");
  assert.equal(names("no. 6", l)[0], "Daniel");
  assert.equal(names("#2", l)[0], "笑口常开");
  assert.deepEqual(names("ｄａｎｉｅｌ", l), ["Daniel"]);
  for (const none of ["", "   ", "qqqq", "999", "."]) assert.ok(none === "." || !names(none, l).length, none);
  assert.equal(R.match("a", R.everybody(data)).length, 8);
  for (const p of R.everybody(data)) assert.ok(R.match(p.name, R.everybody(data)).some((h) => h.name === p.name), p.name);
  if (data.chairs.some((c) => c.name === "SK")) assert.equal(R.match("sk", R.everybody(data))[0].name, "SK");
});

test("every person has an address of their own", () => {
  const all = R.everybody(data);
  assert.equal(new Set(all.map(R.keyOf)).size, all.length);
  for (const p of all) assert.equal(R.byKey(all, new URL(R.address(p)).hash.slice(1)), p);
  assert.equal(R.byKey(all, "100000"), null);
  const p = data.people[0];
  assert.equal(R.tweetText(p), "i'm no. 1 in the office noun team photo.");
  assert.match(decodeURIComponent(R.composeUrl(p)), /url=https:\/\/officenoun\.xyz\/photo\/#1$/);
  assert.equal(R.tweetText({ n: 10, big: 1 }), "i got a chair in the office noun team photo.");
});

test("where somebody is, in words", () => {
  const P = (n, x, y, big) => ({ n, name: `p${n}`, x, y, big });
  const d = { size: 160, people: [P(1, 100, 800), P(2, 300, 800), P(3, 100, 1000), P(4, 300, 1000), P(5, 500, 1800, 1), P(6, 100, 1850)], chairs: [], next: P(7, 300, 1850) };
  assert.equal(R.whereLine(d.people[3], d), "no. 4, p4. second row from the back, second along.");
  assert.equal(R.place(d.people[4], d), "on a chair, down the front.");
  assert.equal(R.place(d.people[5], d), "on the grass down the front, first along.");
  assert.deepEqual([1, 11, 12, 20, 21, 33].map(R.ordinal), ["first", "eleventh", "twelfth", "twentieth", "twenty-first", "thirty-third"]);
  const third = data.people.filter((p) => p.y === [...new Set(data.people.map((o) => o.y))].sort((a, b) => a - b)[2]);
  assert.match(R.place(third[0], data), /^third row from the back, first along\.$/);
});

test("everybody's picture holds them and only whole Nouns, inside the photo", () => {
  const all = R.everybody(data), nouns = [...all, data.next].map((p) => {
    const w = p.big ? 224 : data.size, half = p.big ? 112 : data.reach; // reach: how far the widest Noun goes from its own middle
    return { p, x0: p.x - half, x1: p.x + half, y0: p.y - w, y1: p.y };
  });
  for (const p of all) {
    const c = R.cropFor(p, data);
    assert.ok(c, p.name);
    assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.w <= data.w && c.y + c.h <= data.h, `${p.name} stays inside`);
    const t = data.words;
    assert.ok(c.y >= t.y1 || c.y + c.h <= t.y0 || c.x >= t.x1 || c.x + c.w <= t.x0, `${p.name}'s picture cuts the headline`);
    const box = R.boxOf(p, data);
    if (p.y === data.next.y) assert.ok(box.y1 - p.y >= 48, `${p.name}'s ring goes round the name, not through it`);
    assert.ok([1, 1.2].includes(c.k) && c.w * c.k <= 1050 && c.h * c.k <= 800, `${p.name} fits the card`);
    for (const n of nouns) {
      const inside = n.x0 >= c.x && n.x1 <= c.x + c.w && n.y0 >= c.y && n.y1 <= c.y + c.h;
      const outside = n.x1 <= c.x || n.x0 >= c.x + c.w || n.y1 <= c.y || n.y0 >= c.y + c.h;
      assert.ok(inside || outside, `${p.name}'s picture cuts ${n.p.name}`);
      if (n.p === p) assert.ok(inside, `${p.name} is in their own picture`);
    }
  }
});

test("names with html in them stay text", () => {
  const bad = { ...data, people: [{ n: 1, name: '<img src=x onerror="a()">{{NEXT}}', x: 1, y: 1 }], chairs: [{ name: "<script>", x: 1, y: 1 }] };
  const html = photoPage("{{LIST}}{{CHAIRS}}", bad, "v");
  assert.doesNotMatch(html, /<img|<script/);
  assert.match(html, /&lt;img src=x onerror=&quot;a\(\)&quot;&gt;\{\{NEXT\}\}/);
  assert.doesNotMatch(read("public/photo/photo.js") + read("public/photo/picture.js"), /innerHTML|insertAdjacentHTML|document\.write/);
});

test("the built page reads right without javascript, and it's listed", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "photo-")); t.after(() => rm(dir, { recursive: true, force: true }));
  await buildPhoto(root, dir);
  const html = await readFile(path.join(dir, "photo/index.html"), "utf8");
  assert.doesNotMatch(html, /\{\{[A-Z]+\}\}/);
  for (const s of ["everybody so far, taken at", "everybody, in order", `how to be no. ${data.next.n}`, "official nouns art, not affiliated with nouns dao.", `<li value="${data.people.length}">`]) assert.ok(html.includes(s), s);
  assert.doesNotMatch(html + read("public/photo/photo.js"), /—|\bbuy\b|\binvest/i);
  assert.ok(statSync(path.join(root, "public/photo/card.jpg")).size < 250000);
  assert.match(read("src/index.template.html"), /\/photo\/">/);
  const r = { n: 47, name: "a", note: "b", at: 0, wait: 1, line: 1, tx: "t" };
  assert.match(receiptPage(r, "https://officenoun.xyz", 47, null, new Set([47])), /href="\/photo\/#47">you're in the team photo/);
  assert.doesNotMatch(receiptPage(r, "https://officenoun.xyz", 47, null, new Set()), /team photo/);
});
