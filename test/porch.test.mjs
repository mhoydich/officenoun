import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { CARS, OWL, ROUND, SAYS, carAt, clean, link, read, sayAt } from "../public/porch/says.js";
const dir = new URL("../public/porch/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "says.js", "house.js", "sound.js"].map(text).join("\n");

test("he says one thing at a time, and then it comes round again", () => {
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const k of ["body", "head", "glasses"]) assert.ok(src.includes(`"${OWL[k]}"`), OWL[k]);
  for (let i = 1; i < SAYS.length; i++) assert.ok(SAYS[i][0] >= SAYS[i - 1][0] + SAYS[i - 1][2], SAYS[i][1]); assert.ok(SAYS.at(-1)[0] + SAYS.at(-1)[2] < ROUND);
  for (const [at, line] of SAYS) { assert.equal(sayAt(at + 1), line); assert.equal(sayAt(at + 1 + ROUND), line); assert.ok(line.split("|").every((r) => r.length <= 18), line); } assert.equal(sayAt(0), "");
  for (const [at, long] of CARS) { assert.ok(carAt(at + long / 2) > .49); assert.equal(carAt(at - .1), null); assert.match(sayAt(at + long * .6), /them/); }
});

test("three ways in, and a name in a link is only ever a name", () => {
  assert.deepEqual(read(""), { part: "leave" }); assert.deepEqual(read("#for=Sam&from=Mom"), { part: "out", who: "Sam", from: "Mom" }); assert.deepEqual(read("#home=Sam"), { part: "home", who: "Sam" }); assert.deepEqual(read("#home="), { part: "home", who: "" });
  assert.equal(clean("<b>Jo</b>"), "bJob"); assert.equal(clean("a".repeat(40)).length, 14); assert.equal(clean(null), "");
  for (const [o, back] of [[{ for: "Sam", from: "Mom & Dad" }, { part: "out", who: "Sam", from: "Mom & Dad" }], [{ for: "", from: "" }, { part: "out", who: "", from: "" }], [{ home: "Zoë" }, { part: "home", who: "Zoë" }], [{ home: "" }, { part: "home", who: "" }]]) { const u = link(o); assert.ok(u.startsWith("https://officenoun.xyz/porch/#"), u); assert.deepEqual(read(new URL(u).hash), back); }
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "house.js", "index.html", "page.js", "porch.css", "says.js", "sound.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "nothing’s saved", 'for="who"', 'for="from"', "This is only a light"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/); assert.match(text("page.js"), /get a ride/);
});
