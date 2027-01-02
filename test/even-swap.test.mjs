import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";

const dir = new URL("../public/even-swap/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = file("app.js"), css = file("style.css");

test("the shop only reads, and it keeps its own fonts", () => {
  assert.doesNotMatch(js, /innerHTML|eval\(|requestOperation|secret|mnemonic/);
  assert.doesNotMatch(h + css, /fonts\.googleapis|fonts\.gstatic/);
  assert.match(js, /target_address:\{_is_null:true\}/);
});
test("there's no coin in the shop", () => assert.doesNotMatch(h + js, /\$[A-Z]{3,}|pump\.fun|solana|memecoin/i));
test("it says what the swap link doesn't do", () => { assert.match(h, /The link is only the offer/); assert.match(h, /don’t send yours first/); });
test("every artist's a real-looking wallet, once each", () => {
  const a = JSON.parse(file("artists.json")); assert.ok(a.length > 20); assert.equal(new Set(a).size, a.length);
  for (const w of a) assert.match(w, /^tz[1-4][1-9A-HJ-NP-Za-km-z]{33}$/);
});
test("the staff are whole Nouns with somewhere to stand, and the card's the right size", () => {
  for (const n of ["calculator", "mug", "mailbox", "stapler"]) { assert.ok(h.includes(`art/${n}.svg`)); assert.doesNotMatch(file(`art/${n}.svg`), /width="100%"/); }
  assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 2);
});
