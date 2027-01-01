import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { LONG, MOST, WISHES, answer, clean, fromLink, own, places, some, tidy, toLink, wish, words } from "../public/vision-board/rules.js";
const dir = new URL("../public/vision-board/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["rules.js", "board.js", "page.js", "sound.js"].map(file).join("\n"), ids = WISHES.map((v) => v.id);

test("everything in the drawer's a real painting, and it says who painted it", () => {
  assert.equal(new Set(ids).size, ids.length); assert.deepEqual(readdirSync(new URL("art/", dir)).sort(), ids.map((k) => `${k}.webp`).sort()); assert.ok(ids.length >= 20);
  for (const v of WISHES) { const b = readFileSync(new URL(`art/${v.id}.webp`, dir)); assert.ok(b.length < 5e4, v.id); const at = b.indexOf("VP8X"); assert.equal(b.readUIntLE(at + 12, 3) + 1, v.w, `${v.id} is as wide as it says`); assert.equal(b.readUIntLE(at + 15, 3) + 1, v.h, `${v.id} is as tall as it says`); assert.ok(/^[A-Z]/.test(v.thing) && /^[A-Z]/.test(v.artist) && /^(about )?19[34]\d( to 19[34]\d)?$/.test(v.year), v.id); assert.ok(`Painted by ${v.artist}, ${v.year}.`.length < 43, `${v.id} fits on one line, so the board doesn’t move under your finger`); }
  assert.ok(ids.reduce((a, k) => a + statSync(new URL(`art/${k}.webp`, dir)).size, 0) < 8e5); assert.match(h, /Index of American Design/); assert.match(h, /National Gallery of Art/);
});
test("they're small things, and somebody's got something to say about each one", () => {
  for (const v of WISHES) { for (const s of [v.words, v.says]) { assert.equal(s, s.toLowerCase(), s); assert.doesNotMatch(s, /'|\u2014|!/, s); assert.ok(s.length < 38, s); } assert.match(js, new RegExp(`\\b${v.who}: \\{ body:`), v.who); }
  assert.equal(answer("yacht").says, "where would we put it?"); assert.deepEqual(answer("~call my sister"), answer("~call my sister")); assert.equal(answer("~call my sister").who, "pencil"); assert.ok(answer("~").says);
});
test("nine's the most it'll take, and nothing goes up twice", () => {
  assert.deepEqual(tidy(["bed", "bed", "nope", 4, null, "~  hi  there ", "~hi there", "~", "sock"]), ["bed", "~hi there", "sock"]); assert.equal(tidy(ids).length, MOST); assert.deepEqual(tidy("bed"), []); assert.equal(clean("<b>a</b>\n\u0007b"), "b a /b b"); assert.ok(clean("x".repeat(99)).length === LONG); assert.equal(own("bed"), ""); assert.equal(words("~hi"), "hi"); assert.equal(words("bed"), "in bed by ten"); assert.equal(wish("constructor"), null);
});
test("you can send somebody yours, whatever you wrote on it", () => {
  for (const l of [["bed", "sock"], ["~call my sister.", "pot"], ["~50% less #email, ok?", "~ça va 🙂"], ids.slice(0, 9)]) assert.deepEqual(fromLink(new URL(toLink(l)).hash), l); assert.equal(toLink([]), "https://officenoun.xyz/vision-board/"); for (const s of ["", "#", "#%", "#~%E0%A4%A", "#<script>", "#a.b.c"]) assert.deepEqual(fromLink(s), [], s);
});
test("everything stays on the board, and nothing's on top of anything else", () => {
  for (let n = 0; n <= MOST; n++) for (let k = 0; k < 6; k++) { const l = Array.from({ length: n }, (_, i) => ids[(k * 5 + i * 3) % ids.length]), list = tidy(l), p = places(list, 960, 906); assert.equal(p.length, list.length); assert.deepEqual(p, places(list, 960, 906)); for (const a of p) { assert.ok(a.x - a.w / 2 > -12 && a.x + a.w / 2 < 972, `${a.k} across`); assert.ok(a.y - a.h / 2 > -12 && a.y + a.h / 2 < 918, `${a.k} up and down`); assert.ok(Math.abs(a.turn) < .07); } for (const a of p) for (const b of p) if (a !== b) assert.ok(Math.abs(a.x - b.x) > (a.w + b.w) / 2 - 26 || Math.abs(a.y - b.y) > (a.h + b.h) / 2 - 26, `${a.k} and ${b.k}`); }
});
test("when it picks for you there are seven, and never the yacht", () => { for (let i = 0; i < 200; i++) { const l = some(); assert.equal(new Set(l).size, 7); assert.ok(!l.includes("yacht")); assert.deepEqual(tidy(l), l); } });
test("it's a page like the others", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["art", "board.js", "card.jpg", "index.html", "page.js", "rules.js", "sound.js", "vision.css"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1); assert.ok(h.includes('rel="canonical" href="https://officenoun.xyz/vision-board/"'));
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|geolocation|fetch\(|\bcoins?\b|\$[A-Z]{3,}|\bbuy\b|\bmint/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs"));
  for (const [, id] of file("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(file("page.js"), /prefers-reduced-motion/); assert.ok(file("page.js").includes('"officenoun-vision-board"')); assert.match(file("sound.js"), /audioSession\.type = "playback"/);
});
