import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { PAIR, SAYS, clean, sayAt, verdict } from "../public/handshake/pair.js";
const dir = new URL("../public/handshake/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "pair.js", "scene.js", "sound.js"].map(text).join("\n");

test("the longer you hold on, the more he says, and there's a word for every length", () => {
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const n of Object.values(PAIR)) for (const k of ["body", "head", "glasses"]) assert.ok(src.includes(`"${n[k]}"`), n[k]);
  for (let i = 1; i < SAYS.length; i++) assert.ok(SAYS[i][0] >= SAYS[i - 1][0] + 3.6, "one at a time"); for (const [at, s] of SAYS) assert.equal(sayAt(at + 1), s); assert.equal(sayAt(0), "");
  const all = [.4, 1.5, 3, 5, 9, 20, 40, 75].map(verdict); assert.equal(new Set(all).size, 8); assert.equal(verdict(5.9), "5 seconds. Firm."); assert.match(verdict(75), /You win/);
});

test("a name in a link is only ever a name", () => { assert.equal(clean("  Mae "), "Mae"); assert.equal(clean("<b>Jo</b>"), "bJob"); assert.equal(clean("a".repeat(40)).length, 14); assert.equal(clean(null), ""); });

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "handshake.css", "index.html", "page.js", "pair.js", "scene.js", "sound.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "nothing’s saved", 'for="from"', "tap once to start"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); for (const s of [/prefers-reduced-motion/, /keydown/, /pointerdown/]) assert.match(text("page.js"), s);
});
