import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ALL, KINDS, LINES, ROOMS, clock, deal, first, lines, open, place, roomIn, short } from "../public/bingo/deck.js";
import { ACROSS, COLORS, HATS, tint, top } from "../public/bingo/paint.js";

const file = (p) => readFileSync(new URL("../public/bingo/" + p, import.meta.url), "utf8"), html = file("index.html"), js = file("bingo.js") + file("paint.js") + file("sound.js"), css = file("bingo.css");
const heads = new Set(JSON.parse(readFileSync(new URL("../public/bots/build/traits.json", import.meta.url), "utf8")).head.map((h) => h[0]));

test("twenty-four things in each room, all different, all short enough to read, and each with a real Noun of its own", () => {
  assert.deepEqual(KINDS, ["sofa", "party", "work"]);
  for (const k of KINDS) { const w = ROOMS[k].items; assert.equal(w.length, 24); assert.equal(new Set(w.map((x) => x[0])).size, 24, k); assert.equal(new Set(w.map((x) => x[1])).size, 24, k + " has the same Noun twice"); for (const [t, h] of w) { assert.ok(t.length <= 33, t); assert.ok(t.split(" ").every((q) => q.length <= 11), t); assert.ok(heads.has(h), h); assert.doesNotMatch(t, /[!A-Z]|drunk|beer|wine|champagne|shots|alone|kiss/, t); } }
});

test("the same number deals the same card, and different numbers don't", () => {
  for (const k of KINDS) { assert.deepEqual(deal(k, 77), deal(k, 77)); const all = new Set(Array.from({ length: 400 }, (_, n) => deal(k, n * 7919).join())); assert.equal(all.size, 400); for (let n = 0; n < 50; n++) { const d = deal(k, n); assert.equal(d.length, ALL); assert.equal(new Set(d).size, ALL); assert.ok(d.every((i) => i >= 0 && i < 24)); } }
  const seen = new Map(); for (let n = 0; n < 6000; n++) for (const i of deal("sofa", n)) seen.set(i, (seen.get(i) || 0) + 1); for (const [, c] of seen) assert.ok(Math.abs(c - 4000) < 250, "nothing turns up more than its share");
});

test("four in a line, any of ten ways, and it knows which came first", () => {
  assert.equal(LINES.length, 10); assert.equal(new Set(LINES.map((l) => l.join())).size, 10); const m = Array(ALL).fill(0); assert.equal(first(m), null);
  [0, 1, 2].forEach((i) => { m[i] = 100 + i; }); assert.equal(lines(m).length, 0); m[3] = 500; assert.deepEqual(first(m), { at: 500, line: [0, 1, 2, 3] }); [5, 10, 15].forEach((i) => { m[i] = 50; }); assert.equal(lines(m).length, 2); assert.equal(first(m).at, 100, "the corner-to-corner one was done before");
  m[0] = 0; assert.equal(lines(m).length, 0); assert.equal(lines(Array(ALL).fill(1)).length, 10);
});

test("the time's written the way people write it", () => {
  assert.equal(clock(new Date(2026, 11, 31, 23, 58)), "11:58 pm"); assert.equal(clock(new Date(2027, 0, 1, 0, 4)), "12:04 am"); assert.equal(clock(new Date(2026, 11, 31, 12, 0)), "12:00 pm"); assert.equal(short(new Date(2027, 0, 1, 0, 4)), "12:04");
});

test("a card that's been fiddled with is thrown away, and a link can only pick a room", () => {
  const good = { kind: "work", n: 9, marks: Array(ALL).fill(0) }; assert.deepEqual(open(JSON.stringify(good)), good);
  for (const bad of [null, "", "{", "[]", "null", '{"kind":"sofa"}', JSON.stringify({ ...good, kind: "constructor" }), JSON.stringify({ ...good, n: "x" }), JSON.stringify({ ...good, marks: [1] }), JSON.stringify({ ...good, marks: Array(ALL).fill("<b>") }), JSON.stringify({ ...good, marks: Array(ALL).fill(-1) })]) assert.equal(open(bad), null, String(bad));
  assert.equal(roomIn("#party"), "party"); for (const h of ["", "#", "#constructor", "#Party", "#sofa&x", undefined]) assert.equal(roomIn(h), null);
});

test("every Noun's in the sheet, with a color behind it and somewhere for a hat", () => {
  const png = readFileSync(new URL("../public/bingo/nouns.png", import.meta.url)); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [ACROSS * 32, 160]); assert.ok(png.length < 40000);
  const all = KINDS.flatMap((k) => ROOMS[k].items.map((_, i) => place(k, i))); assert.equal(new Set(all).size, 72); assert.equal(HATS, 72);
  for (const p of all) { assert.ok(COLORS.includes(tint(p)), p); assert.ok(top(p) >= 0 && top(p) < 16, p); }
});

test("nothing leaves the phone, it says so, and there's no coin on it", () => {
  assert.doesNotMatch(js, /fetch\(|sendBeacon|XMLHttp|WebSocket|innerHTML|insertAdjacent/); assert.match(html, /yours stays on this phone, and we don’t see it/);
  assert.doesNotMatch(html + js + css, /\$[A-Z]{3,}|coin|pump\.fun|wallet|[1-9A-HJ-NP-Za-km-z]{43,44}/); assert.match(css, /prefers-reduced-motion/); assert.match(css, /@media print/);
  for (const [, id] of js.matchAll(/\$\("([\w-]+)"\)/g)) assert.match(html, new RegExp(`id="${id}"`), id); assert.match(html, /<link rel="canonical" href="https:\/\/officenoun\.xyz\/bingo\/">/);
});
