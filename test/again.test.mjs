import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { GOING, HIM, NO, began, clean, early, going, split } from "../public/again/rules.js";
const dir = new URL("../public/again/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "rules.js", "wall.js", "sound.js"].map(text).join("\n");

test("your year began when you say it did, unless that was last year or hasn't happened", () => {
  const now = new Date(2027, 0, 5, 14, 30), ny = new Date(2027, 0, 1), once = new Date(2027, 0, 1, 9, 17); assert.equal(+began(null, now), +ny); assert.equal(+began("nonsense", now), +ny); assert.equal(+began(String(+once), now), +once); assert.equal(+began(String(+new Date(2026, 5, 1)), now), +ny, "last year's doesn't count"); assert.equal(+began(String(+new Date(2027, 0, 6)), now), +ny, "nor does tomorrow");
  assert.ok(early(new Date(2026, 11, 31, 21))); assert.ok(!early(now)); assert.deepEqual(split(0), [0, 0, 0, 0]); assert.deepEqual(split(4 * 86400 + 5 * 3600 + 42 * 60 + 13.9), [4, 5, 42, 13]); assert.deepEqual(split(-5), [0, 0, 0, 0]);
});

test("one each, and the fifth time he gives in", () => {
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const k of ["body", "head", "glasses"]) assert.ok(src.includes(`"${HIM[k]}"`), HIM[k]); assert.equal(NO.length, 5); assert.match(NO.at(-1), /^fine/);
  for (let i = 1; i < GOING.length; i++) assert.ok(GOING[i][0] > GOING[i - 1][0]); assert.equal(going(0), "off you go."); assert.equal(going(3 * 86400 + 1), "you’re past the hard bit."); for (const [, w] of GOING) assert.ok(w.length <= 28, w);
  assert.equal(clean("<b>said happy 2026</b>"), "bsaid happy 2026b"); assert.equal(clean("x".repeat(60)).length, 26); assert.equal(clean(null), "");
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["again.css", "card.jpg", "index.html", "page.js", "rules.js", "sound.js", "wall.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "We don’t see either of them", "on your own phone or computer", 'for="what"', "You don’t have to say"]) assert.ok(h.includes(s), s);
  /* only the time is kept, never what went wrong */ assert.equal(text("page.js").match(/localStorage\.setItem/g).length, 1); assert.match(text("page.js"), /keep\(String\(Date\.now\(\)\)\)/); for (const m of text("page.js").matchAll(/keep\(([^;]+)\);/g)) assert.match(m[1], /^String\(Date\.now\(\)/);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
