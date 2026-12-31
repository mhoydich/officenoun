import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { BELLS, END, FIRST, GAP, MONTHS, bell, left, midnight, when } from "../public/grapes/times.js";
const dir = new URL("../public/grapes/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "scene.js", "sound.js", "times.js"].map(text).join("\n");

test("twelve grapes: it says to chew, and it says no grapes for dogs", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "grapes.css", "index.html", "page.js", "scene.js", "sound.js", "times.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 4e5);
  assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)|<input|<form/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs"));
  assert.match(h, /Please chew\./); assert.match(h, /Small kids need theirs cut up/); assert.match(h, /Dogs can’t have grapes at all/); assert.match(js, /not for dogs\./);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
});

test("the first bell's at midnight, there are twelve of them, and they're three seconds apart", () => {
  assert.deepEqual([FIRST, GAP, BELLS, MONTHS.length], [10, 3, 12, 12]); const at = (...a) => when(new Date(...a));
  assert.equal(at(2026, 11, 31, 23, 59, 50), 0); assert.equal(at(2027, 0, 1, 0, 0, 0), 10); assert.equal(bell(at(2026, 11, 31, 23, 59, 59)), -1); assert.equal(bell(at(2027, 0, 1, 0, 0, 0)), 0); assert.equal(bell(at(2027, 0, 1, 0, 0, 2)), 0); assert.equal(bell(at(2027, 0, 1, 0, 0, 3)), 1); assert.equal(MONTHS[bell(at(2027, 0, 1, 0, 0, 33))], "december"); assert.equal(bell(at(2027, 0, 1, 0, 0, 41)), 11);
  /* once it's over it's waiting for the next one, and it works next year as well */ assert.equal(midnight(new Date(2027, 0, 1, 0, 0, 41)).getFullYear(), 2027); assert.equal(midnight(new Date(2027, 0, 1, 0, 0, 42)).getFullYear(), 2028); assert.equal(midnight(new Date(2027, 5, 4)).getFullYear(), 2028); assert.ok(END > FIRST + GAP * BELLS);
});

test("how long's left, in words", () => {
  const f = (h2, m = 0, s = 0) => left(-(h2 * 3600 + m * 60 + s)); assert.equal(f(5, 4), "5 hours 4 minutes"); assert.equal(f(1), "1 hour"); assert.equal(f(1, 1), "1 hour 1 minute"); assert.equal(f(0, 12, 30), "12 minutes"); assert.equal(f(0, 0, 9), "9 seconds"); assert.equal(f(72), "3 days");
});
