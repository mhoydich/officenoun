import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { mode, clock, words, crowd, thing, CLOSE, MOST } from "../public/2026/rules.js";
const dir = new URL("../public/2026/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), at = (...a) => new Date(...a);

test("it's open till quarter past twelve on your own clock, and then it's shut for good", () => {
  assert.equal(CLOSE, 15);
  for (const [d, m] of [[at(2026, 11, 31, 9, 0), "open"], [at(2026, 11, 31, 23, 59, 59), "open"], [at(2027, 0, 1, 0, 0, 0), "still"], [at(2027, 0, 1, 0, 14, 59), "still"], [at(2027, 0, 1, 0, 15, 0), "shut"], [at(2027, 0, 1, 9, 5), "shut"], [at(2027, 0, 2, 0, 5), "shut"], [at(2028, 0, 1, 0, 5), "shut"]]) assert.equal(mode(d), m, String(d));
  assert.equal(clock(at(2026, 11, 31, 0, 5)), "12:05 am"); assert.equal(clock(at(2026, 11, 31, 15, 8)), "3:08 pm");
  assert.match(words(at(2026, 11, 31, 15, 8)).say, /3:08 pm where you are/); assert.match(words(at(2027, 0, 1, 0, 0)).say, /in 15 minutes/); assert.match(words(at(2027, 0, 1, 0, 13)).say, /in 2 minutes/); assert.match(words(at(2027, 0, 1, 0, 14)).say, /keys out/); assert.equal(words(at(2027, 0, 1, 0, 15)).title, "That’s everybody");
});

test("the count's a real one or it isn't there, and a label's just a label", () => {
  assert.deepEqual([0, -1, null, 1.5].map(crowd), ["", "", "", ""]); assert.match(crowd(1), /to yourself/); assert.match(crowd(2), /one other person/); assert.match(crowd(9), /8 other people/);
  assert.equal(thing("  the\n gym \u202e bag "), "the gym bag"); assert.equal([...thing("é".repeat(200))].length, MOST); assert.equal(thing(null), "");
});

test("what you leave stays in the browser, and the page keeps its promises", () => {
  const html = text("index.html"), js = text("shop.js"), line = text("line.js"), all = html + js + line + text("scene.js") + text("rules.js") + text("2026.css");
  assert.deepEqual(readdirSync(dir).sort(), ["2026.css", "card.jpg", "index.html", "line.js", "rules.js", "scene.js", "shop.js"]); assert.doesNotMatch(all, /\u2014|innerHTML|\bcoins?\b|\$OFFICENOUN|wallet|\bbuy\b|style="/i); assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/);
  for (const [, id] of js.matchAll(/\$\("(\w+)"\)/g)) assert.ok(html.includes(`id="${id}"`), id); assert.doesNotMatch(js, /fetch\(|\bsend\(/); assert.doesNotMatch(line, /\bleft\b|\bthing\b|localStorage/); assert.equal([...line.matchAll(/send\(\{ type: "(\w+)"/g)].map((m) => m[1]).join(), "ping");
  assert.match(html, /stays in this browser/); assert.match(html, /<label for="what">/); assert.match(html, /not part of Nouns DAO/); assert.equal(html.match(/<h1/g).length, 1); assert.match(js, /prefers-reduced-motion/); assert.ok(statSync(new URL("card.jpg", dir)).size < 200000);
});
