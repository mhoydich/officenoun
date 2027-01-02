import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { BODIES, HEADS, SPECS, some } from "../public/chairs/rules.js";
import * as Q from "../public/last-piece/rules.js";
const dir = new URL("../public/last-piece/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["rules.js", "plate.js", "page.js"].map(file).join("\n");

test("the board gets what you looked like, and nothing else", () => {
  for (const head of HEADS) { const w = { head, body: BODIES[1], glasses: SPECS[0] }; assert.deepEqual(Q.read(Q.words(w)), w); } for (let i = 0; i < 40; i++) { const w = some(); assert.deepEqual(Q.read(Q.words(w)), w); assert.match(Q.words(w), /^took half of the last piece: [a-z ]+, [a-z ]+, [a-z ]+$/); }
  for (const bad of ["", null, "hello", "took half of the last piece", "took half of the last piece: dave, teal, square red", "took half of the last piece: cheese, teal", "took half of the last piece: cheese, teal, square red, and the cat", "x took half of the last piece: cheese, teal, square red"]) assert.equal(Q.read(bad), null, String(bad));
});
test("it counts everybody once, and opens a new box when there's only an atom left", () => {
  const m = (id, min, more = {}) => ({ id, at: new Date(Date.UTC(2027, 0, 4, 15, min)).toISOString(), body: Q.words({ head: "cheese", body: "teal", glasses: "square red" }), ...more }), d = Q.tally({ log: { archivedCount: 3 }, messages: [m("b", 9), m("a", 3), m("b", 9), m("c", 1, { hidden: true }), m("d", 1, { via: "x" }), m("e", 1, { parent: "a" }), m("f", 1, { body: "what a nice donut" }), null] });
  assert.deepEqual(d.list.map((q) => q.id), ["a", "b"]); assert.equal(d.n, 5); for (const none of [null, {}, { messages: "no" }]) assert.equal(Q.tally(none).n, 0);
  assert.deepEqual([0, 1, 81, 82, 83, 164].map((n) => Q.where(n)), [{ donut: 1, n: 0 }, { donut: 1, n: 1 }, { donut: 1, n: 81 }, { donut: 2, n: 0 }, { donut: 2, n: 1 }, { donut: 3, n: 0 }]);
});
test("the sum's right: 82 halves of a 60 gram donut leave about one atom", () => {
  /* what's in 100 grams of a glazed donut, and how many moles of atoms there are in a gram of each: water, carbohydrate, fat, protein, ash */
  const per = [[25.4, 3 / 18.015], [44.3, 21 / 162.14], [22.8, 159 / 855.3], [6.4, .137], [1.1, .034]], atoms = per.reduce((a, [g, n]) => a + g * n, 0) * Q.GRAMS / 100 * 6.02214076e23;
  assert.ok(Math.abs(atoms / Q.ATOMS - 1) < .01); assert.ok(Q.ATOMS / 2 ** Q.LAST > .7 && Q.ATOMS / 2 ** Q.LAST < 1.5); assert.ok(h.includes("5,460,000,000,000,000,000,000,000 atoms")); assert.ok(Math.abs(Q.size(3) - .03) < 1e-9); assert.equal(Q.part(12), "1/4,096 of a donut"); assert.equal(Q.part(82), "1/4,835,703,278,458,516,698,824,704 of a donut");
  /* and the things it's as big as are about that big, in meters */
  const real = { 6: .015, 8: .008, 10: .006, 13: .003, 17: .001, 20: .0005, 23: .0003, 27: .0001, 29: 7e-5, 33: 3e-5, 36: 1.5e-5, 40: 5e-6, 42: 4e-6, 49: 7e-7, 50: 5.8e-7, 51: 4.6e-7, 52: 3.65e-7, 53: 2.9e-7, 55: 2e-7, 57: 1e-7, 70: 5.5e-9, 74: 2.6e-9, 75: 2e-9, 77: 1.3e-9, 78: 9e-10 }; for (const [n, m] of Object.entries(real)) { assert.ok(Q.LIKE.some(([k]) => k === Number(n)), n); const r = Q.size(Number(n)) / m; assert.ok(r > .6 && r < 1.6, `${n}: ${r}`); }
});
test("how many times you can halve a dollar, a bitcoin and a donut, counted the slow way", () => {
  const slow = (u) => { let n = 0; while (u > 1n) { u /= 2n; n++; } return n; }, got = Q.MONEY.map(([w, u]) => [w, Q.cuts(u)]); assert.deepEqual(got, [["a dollar", 6], ["a tez", 19], ["a bitcoin", 26], ["a sol", 29], ["an ether", 59], ["a donut", 82]]); for (const [w, u] of Q.MONEY) assert.equal(slow(BigInt(u)), Q.cuts(u), w); assert.equal(slow(10n ** 11n), 36); assert.ok(h.includes("gets to 36 there")); assert.equal(Q.cuts(Q.ATOMS), Q.LAST);
});
test("there's something to say at every size", () => {
  const seen = new Set(); for (let n = 0; n <= Q.LAST; n++) { const s = Q.like(n); seen.add(s); assert.match(s, /^[A-Z].*\.$/, s); assert.ok(s.length < 110, s); assert.doesNotMatch(s, /[!\u2014]|undefined|\.\./); assert.match(Q.across(n), /^\d+(\.\d+)? (inches|mm|microns|nanometers)$/, Q.across(n)); } assert.ok(seen.size > 45); assert.deepEqual([0, 1, 2].map(Q.count), ["", "One person’s taken half.", "2 people have taken half."]);
});
test("every name says whose it is, what it comes to, and where we read it", () => { assert.ok(Q.NAMES.length >= 10); assert.equal(new Set(Q.NAMES.map((q) => q[0])).size, Q.NAMES.length); for (const [w, p, m, s, u] of Q.NAMES) { assert.ok(w && p && m && s); assert.match(u, /^https:\/\//); assert.doesNotMatch(w + p + m, /[!\u2014]/); } });
test("it's a page like the others, it isn't heavy, and it only takes half when it's pressed", () => {
  const all = readdirSync(dir).sort(); assert.deepEqual(all, ["card.jpg", "index.html", "last.css", "page.js", "plate.js", "rules.js"]); assert.ok(all.reduce((a, f) => a + statSync(new URL(f, dir)).size, 0) < 3e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|geolocation|\$[A-Z]{3,}|\bbuy\b|\bmint\b|calorie/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.equal(js.match(/method: "POST"/g).length, 1); assert.match(file("page.js"), /if \(busy \|\| done\(\) \|\| !known\) return;/); assert.match(file("page.js"), /prefers-reduced-motion/);
  for (const q of ["not part of Nouns DAO", "run by AIs", "it’s only a drawing", "Nobody’s been in with a ruler"]) assert.ok(h.includes(q), q); for (const [, id] of file("page.js").matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
});
