import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { CARDS, FIRST, YOU, clean, fromHash, says, spot, toHash, wrap } from "../public/valentines/cards.js";
const dir = new URL("../public/valentines/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["cards.js", "scene.js", "page.js"].map(file).join("\n");

test("eight of them, all different, and the last one means it", () => {
  assert.equal(CARDS.length, 8); assert.match(h, /Eight valentines\. They mean every word\./); for (const k of ["id", "line", "sees", "alt"]) assert.equal(new Set(CARDS.map((c) => c[k])).size, 8, k); assert.equal(new Set(CARDS.map((c) => c.p.head)).size, 8);
  assert.equal(CARDS.at(-1).id, "you"); assert.equal(CARDS.at(-1).line, "i mean it."); assert.equal(CARDS.at(-1).sees, "you."); assert.equal(CARDS[0].id, FIRST); assert.ok(!CARDS.some((c) => c.p.head === YOU.head));
});
test("they say it the way we say things", () => { for (const c of CARDS) for (const s of [c.line, c.sees]) { assert.equal(s, s.toLowerCase(), s); assert.ok(s.endsWith(".") && s.length < 48, s); assert.doesNotMatch(s, /'|\u2014|!/, s); } });
test("everybody's somebody we've got, with both lenses where the picture goes", () => {
  const w = {}; new Function("window", readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"))(w); const has = (kind, name) => w.OfficeStaffData.images[kind].some((x) => x[0] === name); for (const p of [...CARDS.map((c) => c.p), YOU]) { assert.ok(has("bodies", p.body), p.body); assert.ok(has("heads", p.head), p.head); assert.ok(has("glasses", p.glasses) && p.glasses.startsWith("square "), p.glasses); }
});
test("a name goes on the front, and nothing strange goes with it", () => {
  assert.equal(says(CARDS[1], "Sam"), "Sam, you’re all i need."); assert.equal(says(CARDS[1], "  "), "you’re all i need."); assert.equal(clean("<b>Jo</b>"), "b Jo b"); assert.ok(clean("x".repeat(90)).length <= 22); assert.equal(clean("\u202eJo\u200b"), "Jo"); assert.equal(clean(null), "");
});
test("a link opens the right one, with the name on", () => {
  for (const c of CARDS) { assert.deepEqual(fromHash(toHash(c.id, "")), { id: c.id, to: "" }); assert.deepEqual(fromHash(toHash(c.id, "Mr & Mrs Lee")), { id: c.id, to: "Mr & Mrs Lee" }); assert.equal(CARDS[spot(c.id)].id, c.id); }
  for (const x of ["", "#", "#nope", "#%E0%A4%A/x", null, undefined]) assert.equal(fromHash(x).id, FIRST); assert.equal(fromHash("#dog/%E0%A4%A").to, "");
});
test("the words fit in the box, and nobody's left on a line of their own", () => {
  const m = (s) => s.length * 48; for (const c of CARDS) for (const n of ["", "Christopher Robert Lee"]) { const L = wrap(m, says(c, n), 930, 4); assert.ok(L && L.every((l) => m(l) <= 930), c.line); assert.equal(L.join(" "), says(c, n)); } assert.deepEqual(wrap((s) => s.length * 10, "i haven’t stopped looking into your eyes.", 330, 3), ["i haven’t stopped", "looking into your eyes."]); assert.equal(wrap(m, "x".repeat(40), 900, 4), null);
});
test("every painting's there and nothing else is, and it all comes to less than a megabyte", () => {
  const used = new Set(["cloth", "candle", "goblet", "plate", "clock", "dog", "car", "mirror", ...CARDS.flatMap((c) => c.up)]); assert.deepEqual(readdirSync(new URL("art/", dir)).sort(), [...used].map((k) => `${k}.webp`).sort()); assert.ok(readdirSync(new URL("art/", dir)).reduce((a, f) => a + statSync(new URL(`art/${f}`, dir)).size, 0) < 1e6); for (const c of CARDS) { assert.equal(c.up.length, 2); assert.notEqual(c.up[0], c.up[1]); }
});
test("it's a page like the others, and it isn't anybody's advert", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["art", "card.jpg", "cards.js", "index.html", "page.js", "scene.js", "valentines.css"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1); assert.ok(h.match(/<title>(.*?)<\/title>/)[1].length <= 90); assert.match(h, /nothing to do with the NFL/);
  assert.doesNotMatch(h + js + file("valentines.css"), /\u2014/); assert.doesNotMatch(js, /innerHTML|eval\(|localStorage|fetch\(/); assert.doesNotMatch(h, /<style|style="/); assert.doesNotMatch(h + js, /\$[A-Z]{3,}|confetti|\bcoin\b/i); for (const [, id] of js.matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
});
