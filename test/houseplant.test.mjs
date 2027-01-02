import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { HEADS, BODIES, SPECS, some } from "../public/chairs/rules.js";
import { PLACE, SAYS, FULL, words, read, tally, says, count, today, when } from "../public/houseplant/rota.js";
const dir = new URL("../public/houseplant/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["garden.js", "rota.js", "page.js"].map(file).join("\n"), STEPS = JSON.parse(/export const STEPS = (\[[^\]]+\])/.exec(file("garden.js"))[1]), CANS = JSON.parse(/CANS = (\[[^\]]+\])/.exec(file("garden.js"))[1]);

test("the board gets what you looked like, and nothing else", () => {
  for (const head of HEADS) { const w = { head, body: BODIES[1], glasses: SPECS[0] }; assert.deepEqual(read(words(w)), w); } for (let i = 0; i < 40; i++) { const w = some(); assert.deepEqual(read(words(w)), w); assert.match(words(w), /^watered the plant: [a-z ]+, [a-z ]+, [a-z ]+$/); }
  for (const bad of ["", null, "hello", "watered the plant", "watered the plant: dave, teal, square red", "watered the plant: cheese, teal", "watered the plant: cheese, teal, square red, and the cat", "x watered the plant: cheese, teal, square red"]) assert.equal(read(bad), null, String(bad)); assert.equal(PLACE, "https://officenoun.xyz/houseplant");
});
test("it counts every watering once, oldest first", () => {
  const m = (id, min, more = {}) => ({ id, at: new Date(Date.UTC(2027, 0, 4, 15, min)).toISOString(), body: words({ head: "cheese", body: "teal", glasses: "square red" }), ...more });
  const d = tally({ log: { archivedCount: 0 }, messages: [m("b", 9), m("a", 3), m("b", 9), m("c", 1, { hidden: true }), m("d", 1, { via: "x" }), m("e", 1, { parent: "a" }), m("f", 1, { body: "what a nice plant" }), { id: "g" }, null] });
  assert.deepEqual(d.list.map((q) => q.id), ["a", "b"]); assert.equal(d.n, 2); assert.equal(tally({ log: { archivedCount: 12 }, messages: [m("a", 1)] }).n, 13); for (const none of [null, {}, { messages: "no" }]) assert.equal(tally(none).n, 0);
});
test("there's something to say about it at every size, and a bit of it for every watering", () => {
  assert.equal(SAYS.length, STEPS.length + 1); assert.equal(FULL, STEPS.length); assert.equal(says(500), SAYS.at(-1)); assert.equal(says(0), SAYS[0]); for (const s of SAYS) { assert.match(s, /^[A-Z].*\.$/); assert.ok(s.length < 72, s); assert.doesNotMatch(s, /[!\u2014]/); }
  assert.deepEqual([0, 1, 2, 3, 40].map(count), ["Nobody’s watered it yet.", "It’s been watered once.", "It’s been watered twice.", "It’s been watered 3 times.", "It’s been watered 40 times."]); assert.equal(today(new Date(2027, 0, 4, 23, 59)), "2027-1-4"); assert.equal(when(Date.UTC(2027, 0, 5, 2, 12), "America/Los_Angeles"), "Mon 6:12pm");
});
test("it's a page like the others, it isn't heavy, and it only waters when it's pressed", () => {
  const all = readdirSync(dir).sort(), pics = all.filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)); assert.deepEqual(all.filter((f) => !f.endsWith(".webp")), ["card.jpg", "garden.js", "index.html", "page.js", "plant.css", "rota.js"]); assert.deepEqual(pics.sort(), [...STEPS, ...CANS, "pot"].sort());
  assert.ok(all.reduce((a, f) => a + statSync(new URL(f, dir)).size, 0) < 7e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|geolocation|\$[A-Z]{3,}|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.equal(js.match(/method: "POST"/g).length, 1); assert.match(file("page.js"), /if \(busy \|\| done \|\| !known\) return;/); assert.match(file("page.js"), /prefers-reduced-motion/);
  for (const q of ["not part of Nouns DAO", "run by AIs", "There’s no name on it", "never left France", "nga.gov/artworks/46688-equatorial-jungle", "Henri Rousseau"]) assert.ok(h.includes(q), q); for (const [, id] of file("page.js").matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
});
