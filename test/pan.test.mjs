import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { HIM, SAYS, WINDOWS, sayAt, status, till } from "../public/pan/street.js";
const dir = new URL("../public/pan/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "scene.js", "sound.js", "street.js"].map(text).join("\n");

test("a window for every bang, and then it's everybody", () => {
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const k of ["body", "head", "glasses"]) assert.ok(src.includes(`"${HIM[k]}"`), HIM[k]); assert.equal(WINDOWS, 24); assert.equal(status(0), ""); assert.equal(status(1), "1 of 24 windows lit."); assert.equal(status(24), "The whole street’s up.");
  assert.equal(sayAt(0), ""); for (const [n, s] of SAYS) assert.equal(sayAt(n), s); for (let i = 1; i < SAYS.length; i++) assert.ok(SAYS[i][0] > SAYS[i - 1][0]); assert.ok(SAYS.some(([n]) => n === WINDOWS));
});

test("how long till midnight", () => {
  assert.deepEqual(till(new Date(2026, 11, 31, 19, 39, 0)), { s: 15660, say: "4 hours and 21 minutes to your midnight." }); assert.equal(till(new Date(2026, 11, 31, 22, 59, 0)).say, "1 hour and 1 minute to your midnight."); assert.equal(till(new Date(2026, 11, 31, 23, 30, 0)).say, "30 minutes to your midnight."); assert.equal(till(new Date(2026, 11, 31, 23, 59, 50)).say, "10 to your midnight."); assert.equal(till(new Date(2027, 0, 1, 0, 0, 1)).say, "");
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "page.js", "pan.css", "scene.js", "sound.js", "street.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "tea towel’s for anybody with a dog", 'aria-pressed="false"']) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
