import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { END, LONG, MAX, ONE, SIGNS, TWO, clean, fromHash, spot, toHash, wrap } from "../public/your-ad/ad.js";
const dir = new URL("../public/your-ad/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), css = file("your-ad.css"), js = ["ad.js", "scene.js", "sound.js", "page.js"].map(file).join("\n");

test("twenty shops, and no two of them say the same thing", () => { assert.equal(SIGNS.length, 20); for (const k of ["id", "trade", "one"]) assert.equal(new Set(SIGNS.map((s) => s[k])).size, 20, k); assert.equal(new Set(SIGNS.map((s) => `${s.one} ${s.two}`)).size, 20); assert.equal(new Set(SIGNS.map((s) => s.p.head)).size, 20); });
test("they say it the way we say things, and nobody's ad says the two words that belong to the league", () => { for (const s of SIGNS) for (const k of ["one", "two"]) { assert.equal(s[k], s[k].toLowerCase(), s[k]); assert.match(s[k], /[.?]$/); assert.ok(s[k].length <= MAX[k], s[k]); assert.doesNotMatch(s[k], /'|\u2014|!|super ?bowl/i, s[k]); } assert.match(h, /call it “the big game”/); });
test("everybody behind a counter is somebody we've got", () => { const w = {}; new Function("window", readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"))(w); const has = (k, n) => w.OfficeStaffData.images[k].some((x) => x[0] === n); for (const { p } of SIGNS) { assert.ok(has("heads", p.head), p.head); assert.ok(has("bodies", p.body), p.body); assert.ok(has("glasses", p.glasses), p.glasses); } });
test("every sign's there, it's the size it says, and nothing else is", () => {
  const size = (f) => { const d = readFileSync(new URL(`art/${f}.webp`, dir)), k = d.toString("ascii", 12, 16); if (k === "VP8X") return [1 + d.readUIntLE(24, 3), 1 + d.readUIntLE(27, 3)]; if (k === "VP8L") { const b = d.readUInt32LE(21); return [(b & 16383) + 1, ((b >> 14) & 16383) + 1]; } return [d.readUInt16LE(26) & 16383, d.readUInt16LE(28) & 16383]; };
  for (const s of SIGNS) assert.deepEqual(size(s.id), [s.w, s.h], s.id); assert.deepEqual(readdirSync(new URL("art/", dir)).sort(), SIGNS.map((s) => `${s.id}.webp`).sort()); assert.ok(readdirSync(new URL("art/", dir)).reduce((a, f) => a + statSync(new URL(`art/${f}`, dir)).size, 0) < 1e6); assert.match(js, /i\.loading = "lazy"/);
});
test("ten seconds: one thing, another thing, and who you are", () => { assert.equal(LONG, 10); assert.ok(0 < ONE && ONE + 3 < TWO && TWO + 3 <= END && END + 2.5 < LONG); });
test("a link opens on somebody's own ad, and what they left alone stays ours", () => {
  for (const s of SIGNS) { const o = { id: s.id, one: s.one, two: s.two, name: "", where: "" }; assert.equal(toHash(o), `#${s.id}`); assert.deepEqual(fromHash(`#${s.id}`), o); const q = { ...o, one: "we do 24/7 & weekends", name: "Sal’s", where: "3/4 Main St" }; assert.deepEqual(fromHash(toHash(q)), q); }
  for (const x of ["", "#", "#nope/a/b", null, undefined]) assert.equal(fromHash(x).id, "boot"); assert.equal(fromHash("#nope/hello").one, SIGNS[spot("boot")].one); assert.equal(fromHash("#key/%E0%A4%A").one, SIGNS[spot("key")].one); assert.equal(fromHash("#key/%3Cb%3Ehi").one, "b hi");
});
test("what people type is tidied, and it always fits", () => {
  assert.equal(clean("  two\n\nwords "), "two words"); assert.equal(clean("\u202eabc\u200b"), "abc"); assert.equal(clean("x".repeat(200), 30).length, 30); assert.equal(clean(null), "");
  const m = (s) => s.length * 24; for (const t of ["we make the good sandwiches and the other sandwich", ...SIGNS.flatMap((s) => [s.one, s.two])]) { const L = wrap(m, t, 960, 3); assert.ok(L && L.every((l) => m(l) <= 960), t); assert.equal(L.join(" "), t); } assert.equal(wrap(m, "x".repeat(48), 960, 3), null);
});
test("the film button stays away from browsers that can't", () => { assert.match(h, /id="film"[^>]* hidden/); assert.match(css, /\[hidden\]\{display:none!important\}/); assert.match(js, /window\.MediaRecorder && cv\.captureStream/); });
test("it's a page like the others", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["ad.js", "art", "card.jpg", "index.html", "page.js", "scene.js", "sound.js", "your-ad.css"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1); assert.ok(h.match(/<title>(.*?)<\/title>/)[1].length <= 90); assert.match(h, /nothing to do with the NFL/);
  assert.doesNotMatch(h + js + css, /\u2014/); assert.doesNotMatch(js, /innerHTML|eval\(|localStorage|fetch\(/); assert.doesNotMatch(h, /<style|style="/); assert.doesNotMatch(h + js, /\$[A-Z]{3,}|confetti|\bcoin\b/i); for (const [, id] of js.matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
});
