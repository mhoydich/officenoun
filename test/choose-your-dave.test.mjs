import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { BODIES, HEADS, SPECS } from "../public/chairs/rules.js";
import * as P from "../public/choose-your-dave/plans.js";
const dir = new URL("../public/choose-your-dave/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["plans.js", "board.js", "page.js"].map(file).join("\n");

test("the daves are the daves", () => { const o = P.offer({}); assert.deepEqual(o.plans.map((p) => p.name), ["dave", "other dave", "big dave"]); assert.deepEqual(o.plans.map((p) => p.who.head), ["couch", "mug", "pencil tip"]); assert.equal(P.warn("dave"), "dave can make mistakes. check important info."); assert.deepEqual(P.offer({ name: "Dave" }), o); });
test("anybody else is one person in three sizes", () => {
  for (let i = 0; i < 200; i++) {
    const o = P.offer({ name: "Maria", seeds: [P.fresh(), P.fresh(), P.fresh(), P.fresh()], own: [] }), [a, b, c] = o.plans; assert.deepEqual([a.name, b.name, c.name], ["maria", "maria plus", "maria max"]); assert.ok(a.who.head === b.who.head && b.who.head === c.who.head && a.who.glasses === c.who.glasses); assert.equal(new Set([a.who.body, b.who.body, c.who.body]).size, 3); assert.ok(a.who.z < b.who.z && b.who.z < c.who.z);
    for (const p of o.plans) { assert.ok(HEADS.includes(p.who.head) && BODIES.includes(p.who.body) && SPECS.includes(p.who.glasses)); assert.equal(new Set(p.lines).size, p.lines.length); } assert.deepEqual(o.plans.map((p) => p.lines.length), [3, 2, 2]); assert.equal(a.price, "free");
  }
});
test("every line's short enough to read, and nobody's a he or a she", () => { for (const s of [...P.FREE, ...P.PLUS, ...P.MAX, ...P.PRICES.flat(), ...P.SMALL]) { assert.ok(s.length <= P.OWN, s); assert.doesNotMatch(s, /[!\u2014$]|\b(he|she|his|her|him)\b/i, s); } for (const a of [P.FREE, P.PLUS, P.MAX]) assert.equal(new Set(a).size, a.length); });
test("the link opens the same one", () => {
  for (const m of [{ name: "Maria", seeds: [1, 2, 3, 4], own: ["", "", ""] }, { name: "José & Co", seeds: [46655, 0, 99, 7], own: ["", "knows all the words, twice", "picks up at 3am?"] }, { name: "ゆき", seeds: [5, 6, 7, 8], own: ["いつも笑顔", "", ""] }]) { const q = P.fromHash(P.toHash(m)); assert.deepEqual(P.offer(q), P.offer(m)); assert.equal(q.name, m.name); }
  assert.deepEqual(P.offer(P.fromHash(P.toHash({ name: "", seeds: null, own: ["", "", "is also a couch"] }))).plans[2].lines, ["helps you move. the couch", "is also a couch"]);
  for (const bad of ["", "#", null, "#%E0%A4%A", "#/1-2-3-4"]) assert.equal(P.fromHash(bad), null, String(bad)); assert.equal(P.fromHash("#sam/zzzz-1-2-3").seeds, null); assert.equal(P.tidy("<b>sam</b>\n\u202e  x"), "b sam b x"); assert.equal(P.tidy("a name that goes on and on and on").length <= P.LONG, true);
});
test("it's a page like the others, it isn't heavy, and it doesn't send anything anywhere", () => {
  const all = readdirSync(dir).sort(); assert.deepEqual(all, ["board.js", "card.jpg", "dave.css", "index.html", "page.js", "plans.js"]); assert.ok(all.reduce((a, f) => a + statSync(new URL(f, dir)).size, 0) < 2.5e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|geolocation|\$[A-Z]{3,}|\bmint\b|fetch\(|localStorage|WebSocket/); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.match(file("page.js"), /prefers-reduced-motion/);
  for (const q of ["not part of Nouns DAO", "run by AIs", "It’s a joke", "we don’t get a copy"]) assert.ok(h.includes(q), q); for (const [, id] of file("page.js").matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
});
