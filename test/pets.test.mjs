import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import * as P from "../public/pets/pets.js";
const at = (p) => new URL("../public/" + p, import.meta.url), read = (p) => readFileSync(at(p), "utf8"), page = read("pets/index.html") + read("pets/desk.js") + read("pets/pets.js"), w = {}; new Function("window", read("billion/data.js"))(w); const D = w.OfficeStaffData;
test("whatever it does all day becomes a job", () => {
  for (const [a, b] of [["he chews my legs", "chewing my legs"], ["sleeps on the keyboard", "sleeping on the keyboard"], ["Barks at the mailman.", "barking at the mailman"], ["it watches birds and judges them", "watching birds and judging them"], ["hogs the bed", "hogging the bed"], ["bites ankles", "biting ankles"], ["washes his face", "washing his face"], ["lies on my laptop", "lying on my laptop"], ["is asleep", "being asleep"], ["the good chair", "the good chair"], ["being tall", "being tall"], ["won't move", "won't move"], ["naps", "napping"], ["pees on things", "peeing on things"], ["", ""]]) assert.equal(P.doing(a), b, a);
  const p = P.make({ name: "mochi", kind: "cat", does: "naps" }), all = new Set(Array.from({ length: P.RANKS }, (_, i) => P.jobFor(p, i))); assert.equal(all.size, P.RANKS); assert.equal(P.jobFor(p, 2), P.jobFor(p, 2)); for (const j of all) assert.match(j, /napping/); assert.ok(P.jobFor(P.make({ name: "x", kind: "fish" })).length > 5, "a pet that does nothing still gets a job");
});
test("a pet fits in a link, and comes out the same", () => {
  for (const [i, k] of P.KINDS.entries()) { const p = P.make({ name: "spit'has " + i, kind: k[0], does: "chews (my) legs, a lot. 100%", main: P.COATS[i % 12][1], second: P.COATS[(i * 5) % 12][1], eyes: P.EYES[i % 8][1], wall: P.WALLS[i % 8][1], marks: P.MARKS.filter((_, j) => (i >> j) & 1).map((m) => m[0]), turn: i % P.RANKS }); assert.deepEqual(P.parse(P.keyOf(p)), p); assert.match(P.keyOf(p), /^[\w%~-]+\.[\w%~-]*\.[0-9a-z]{1,2}(-[0-9a-z]{1,2}){6}$/); }
  for (const bad of ["", "a", "a.b", "a.b.c", ".x.0-0-0-0-0-0-0", "a.b.0-0-0", "a.b.zzz-0-0-0-0-0-0", "%.%.%", null]) assert.equal(P.parse(bad), null, String(bad)); assert.equal(P.parse("mochi..z-z-z-z-z-z-z").kind, "cat", "a number we don't have is the first one");
});
test("every animal is a whole Noun in its own coat, and nothing typed becomes markup", () => {
  for (const [k] of P.KINDS) for (const main of ["", "1f1d26", "ffffff"]) { const g = P.paint(D, P.make({ name: "a", kind: k, main, marks: ["stripes", "patches", "blaze", "bib", "moustache"] })), flat = g.flat(); assert.equal(g.length, 32); assert.ok(flat.every((c) => c === "" || /^[0-9a-f]{6}$/.test(c)), k); assert.ok(flat.filter(Boolean).length > 300, k); assert.ok(g[31].filter(Boolean).length >= 10, "stands on the floor: " + k); assert.equal(g[13][13], "000000", "glasses on: " + k); }
  assert.notDeepEqual(P.paint(D, P.make({ kind: "cat", name: "a", main: "e58a3a" })), P.paint(D, P.make({ kind: "cat", name: "a", main: "1f1d26" })));
  const p = P.make({ name: "<script>x", does: '"><img onerror=1>' }), s = P.badge(p, P.art(P.paint(D, p))); assert.doesNotMatch(s, /<script|<img|onerror=1>|NaN|undefined/); assert.match(s, /officenoun\.xyz\/pets/);
});
test("the wall reads the room: newest first, one badge each, and nothing the desk took down", () => {
  const msg = (n, seq, more = {}) => ({ seq, id: "m" + seq, at: new Date(1798000000000 + seq * 1000).toISOString(), from: { name: n, kind: "human" }, body: "hi https://officenoun.xyz/pets/#" + P.keyOf({ name: n, kind: "cat" }), ...more });
  const r = P.read([msg("a", 1), msg("b", 2), msg("A", 3), msg("c", 4, { hidden: true }), msg("d", 5, { from: { name: "d", kind: "robot" } }), msg("e", 6, { via: "x" }), msg("f", 7, { body: "no badge" }), msg("g", 8), msg("h", 9, { parent: "m1" })], ["m8"]); assert.deepEqual(r.map((x) => x.pet.name), ["A", "b"]); assert.deepEqual(P.read(null), []);
  assert.equal(P.tooPrivate("call 310 555 0142"), "phone number"); assert.equal(P.tooPrivate("a@b.com"), "email address"); assert.equal(P.tooPrivate("naps 20 hours a day"), "");
});
test("no coin, nothing to buy, and the door's signposted", () => {
  assert.doesNotMatch(page, /\$OFFICENOUN|8eR2JE36|memecoin|pump\.fun/i); assert.match(page, /There's nothing to buy/); assert.match(page, /not affiliated with Nouns DAO/); assert.ok(statSync(at("pets/card.jpg")).size < 4e5); for (const k of page.match(/OURS = \[([^\]]+)\]/)[1].match(/"[^"]+"/g)) assert.ok(P.parse(JSON.parse(k)), k);
  assert.match(readFileSync(new URL("../src/index.template.html", import.meta.url), "utf8"), /\/pets\//); assert.match(read("upstairs/index.html"), /href="\/pets\/"/);
});
