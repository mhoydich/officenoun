import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { clause, plain } from "../public/agree/words.js";
import { WRITTEN } from "../public/agree/written.js";
import { ENOUGH, OPENS, PRESSES, percent, refusal, reading, saw, count, enough, fromHash } from "../public/agree/rules.js";
import { ALONE, item, thing } from "../public/agree/render.js";
import { fill, genuary } from "../scripts/agree.mjs";

const at = (p) => new URL("../" + p, import.meta.url), text = (p) => readFileSync(at(p), "utf8");
const all = Array.from({ length: 12000 }, (_, i) => plain(i + 1));

test("the same number says the same thing", () => {
  for (const n of [1, 77, 612, 4117, 250000]) assert.deepEqual(clause(n), clause(n));
});
test("no two the same, none empty, none over sixty words", () => {
  assert.equal(new Set(all).size, all.length);
  all.forEach((t, i) => { assert.ok(t.trim(), `clause ${i + 1}`); assert.ok(t.split(/\s+/).length <= 60, `clause ${i + 1}: ${t}`); assert.doesNotMatch(t, /undefined|NaN|\[object|\.\.| {2}|\(as at/, `clause ${i + 1}: ${t}`); });
});
test("words we don't use", () => {
  const never = /\b(money|coins?|wallets?|banks?|paid|payment|price|buy|invest\w*|tokens?|god|prayer|church|doctor|health\w*|vote|election|simply)\b|[!\u2014]/i;
  all.forEach((t, i) => assert.doesNotMatch(t, never, `clause ${i + 1}: ${t}`));
});
test("plenty written by hand, and the ones asked for are where they were asked for", () => {
  assert.ok(Object.keys(WRITTEN).length >= 160);
  assert.match(plain(1), /none of this is real, and all of it is binding on the stapler\.$/);
  assert.match(plain(2), /2\.1 'the office' means the office\. 2\.2 'you' means you, and anybody standing behind you\./);
  assert.match(plain(31), /31\.4 you may borrow the stapler\. the stapler may refuse\./);
  assert.equal(plain(612), "it's getting dark. we can see the car park from here.");
  assert.equal(plain(1904), "you can stop whenever you like. most people do. nobody checks.");
});
test("one hello, a long way down, left alone", () => {
  assert.ok(ALONE > 5000);
  assert.equal(plain(ALONE), "hello.");
  for (let n = ALONE - 11; n <= ALONE + 11; n++) assert.equal(thing(n), "");
  assert.match(item(ALONE), /class="c alone"/);
});
test("in the lawyer's stretch the tags are spread out", () => {
  const tags = ["the other view is noted and not shared", "both parties are now looking at their shoes", "that is the whole of the clause", "nobody was hurt", "carry on."];
  for (let n = 130; n < 390; n++) {
    let k = 0; for (let m = n; m < n + 8; m++) if (!WRITTEN[m] && tags.some((t) => plain(m).includes(t))) k++;
    assert.ok(k <= 1, `from ${n}`);
  }
});
test("the number goes up, slower, and never gets there", () => {
  assert.equal(percent(0), "0.0");
  assert.equal(percent(100), "10.0");
  assert.equal(percent(900), "50.0");
  assert.equal(percent(1e9), "99.9");
});
test("the seventh press gets it", () => {
  assert.equal(PRESSES, 7);
  assert.equal(refusal(1, 31), "you haven't read it.");
  assert.equal(refusal(2, 31), "you've read 31 clauses.");
  assert.equal(refusal(3, 31), "we know.");
  assert.equal(refusal(7, 31), "fine.");
});
test("or read two and a half thousand, from the start", () => {
  const r = saw(reading(1), 1, ENOUGH);
  assert.ok(enough(r));
  assert.equal(count(r), ENOUGH);
  assert.ok(!enough(saw(reading(2400), 2400, 2600)));
  assert.equal(count(saw(reading(4117), 4110, 4120)), 11);
});
test("links to a clause", () => {
  assert.equal(fromHash("#c4117"), 4117);
  for (const h of ["", "#c0", "#c-1", "#c1e9", "#x", "#c9999999"]) assert.equal(fromHash(h), 0, h);
  assert.match(item(4117), /^<li value="4117" id="c4117"/);
});
test("things on the paper are rare", () => {
  let k = 0; for (let n = 1; n <= 4000; n++) if (thing(n)) k++;
  assert.ok(k > 10 && k < 60, String(k));
  assert.equal(thing(500), "asleep");
  assert.equal(thing(1000), "awake");
});
test("forty clauses without script, shut till the 12th, then linked", () => {
  const page = text("public/agree/index.html"), before = fill(page, OPENS - 1), after = fill(page, OPENS);
  assert.equal((before.match(/<li value=/g) || []).length, 40);
  assert.match(before, /class="early"/);
  assert.doesNotMatch(after, /class="early"|noindex/);
  for (const words of ["january 12. we're still writing it.", "it goes on like this.", "please read to the end to continue", "0.0% read"]) assert.ok(page.includes(words), words);
  assert.match(genuary(text("public/genuary/index.html"), OPENS), /Infinite scroll<\/b>[^]{0,80}<\/label> <a id="day-twelve" href="\.\.\/agree\/">/);
  assert.equal((text("src/index.template.html").match(/data-from="2027-01-12T00:00:00-08:00"[^>]*agree/g) || []).length, 2);
  assert.ok(statSync(at("public/agree/card.jpg")).size < 250_000);
});
