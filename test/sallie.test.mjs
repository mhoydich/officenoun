import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { RATE, STRIDE, BEAT, SLOWS, STILL, at, down, pace, since, ran, rested, FIRST, TALKS, ASKS, OFFS, WAITS, BACKS, LONG, OWN, tidy, two, note, proper, toHash, fromHash } from "../public/sallie/run.js";
const dir = new URL("../public/sallie/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["run.js", "stage.js", "page.js"].map(file).join("\n");

test("she runs at the speed she really ran, and runs down when she's told", () => {
  assert.deepEqual(Array.from({ length: 23 }, (_, i) => at(i / RATE)), [...Array(23).keys()].map((i) => i % STRIDE)); assert.equal(BEAT, .44); assert.equal(STILL, 11); assert.equal(down(0), 0); let last = -1; for (let u = 0; u <= SLOWS; u += .05) { assert.ok(down(u) > last, "she never goes backwards"); last = down(u); } assert.equal(down(SLOWS + 5), down(SLOWS)); assert.equal(pace(0), 1); assert.ok(pace(SLOWS) > 0 && pace(SLOWS) < .1); assert.ok(Math.abs((down(.01) - down(0)) / .01 - 1) < .01, "no jump when she hears it");
});
test("it counts from june 19, 1878", () => {
  assert.deepEqual(since(new Date(2027, 0, 8)), { years: 148, days: 203 }); assert.deepEqual(since(new Date(2027, 5, 18)), { years: 148, days: 364 }); assert.deepEqual(since(new Date(2027, 5, 19, 23)), { years: 149, days: 0 }); assert.equal(ran(new Date(2027, 5, 19)), "149 years"); assert.equal(ran(new Date(2027, 5, 20)), "149 years and 1 day"); assert.deepEqual([1, 59, 60, 3599, 7200].map(rested), ["1 second", "59 seconds", "1 minute", "59 minutes", "2 hours"]);
});
test("nobody says anything too long for a sign, or anything unkind", () => {
  const all = [...FIRST, ...TALKS.flat(), ...WAITS, ...ASKS.map((l) => ["couch", l]), ...OFFS.map((l) => ["sallie", l])]; for (const [by, l] of all) { assert.ok(["sallie", "rider", "couch"].includes(by)); assert.ok(l.split("|").length <= 2 && l.split("|").every((q) => q.length <= 25), l); assert.match(l, /[.?]$/); assert.doesNotMatch(l, /lazy|fat|loser|fail|quitter/i); } assert.equal(new Set(all.map(([, l]) => l)).size, all.length);
});
test("a note goes in a link and comes back the same", () => {
  for (const me of [{ name: "Dave", when: "monday", own: "" }, { name: "", when: "know", own: "" }, { name: "Jo & co", when: "monday", own: "soup/stew 50%?" }, { name: "東京", when: "monday", own: "木を見に行きます" }]) assert.deepEqual(fromHash(toHash(me)), me); for (const bad of ["", "#", "#nope", "#~", "#%E0%A4%A"]) assert.equal(fromHash(bad), null, bad); for (const [k] of BACKS) assert.ok(fromHash("#" + k));
  assert.equal(tidy("<b>x</b>|y").includes("<"), false); assert.ok(tidy("a".repeat(99)).length <= LONG && tidy("a".repeat(99), OWN).length <= OWN); assert.deepEqual(note({ name: "dave", when: "know", own: "" }), ["dave’s out.", "back when i know", "where i’m going."]); assert.deepEqual(note({ name: "", when: "monday", own: "gone to look at a tree" }), ["gone to look", "at a tree."]); assert.equal(proper("dave’s out. back when i know where i’m going."), "Dave’s out. Back when I know where I’m going."); assert.deepEqual(two("short"), ["short"]);
});
test("it's a page like the others, and it isn't heavy", () => {
  const all = readdirSync(dir).sort(); assert.deepEqual(all, ["card.jpg", "empty.webp", ...Array.from({ length: 12 }, (_, i) => `f${String(i + 1).padStart(2, "0")}.webp`), "index.html", "page.js", "run.js", "sallie.css", "sallie.webp", "stage.js", "title.webp"].sort()); assert.ok(all.reduce((a, f) => a + statSync(new URL(f, dir)).size, 0) < 6e5);
  assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|geolocation|\$[A-Z]{3,}|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.doesNotMatch(js, /method: "POST"|sendBeacon/); assert.match(js, /prefers-reduced-motion/);
  for (const q of ["not part of Nouns DAO", "run by AIs", "loc.gov/item/97502309", "Sallie Gardner", "G. Domm", "Eadweard Muybridge", "we don’t get a copy", "William Tell"]) assert.ok(h.includes(q), q); for (const [, id] of file("page.js").matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
});
