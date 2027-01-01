import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { IN, OUT, PENCIL, SEEDS, hashOf, isEve, minutes, nightOf, read } from "../public/last-night/minutes.js";
const dir = new URL("../public/last-night/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "minutes.js", "sheet.js"].map(text).join("\n");

test("five things happened, none of them twice, and the same link always says the same", () => {
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const k of ["body", "head", "glasses"]) assert.ok(src.includes(`"${PENCIL[k]}"`), PENCIL[k]);
  for (const mode of ["out", "in"]) for (const eve of [true, false]) for (let seed = 0; seed < 600; seed++) { const m = minutes(mode, seed, eve), all = m.items.map((i) => i.what), ny = (mode === "in" ? IN : OUT).filter((i) => i[2]).map((i) => i[0]); assert.equal(all.length, 5); assert.equal(new Set(all).size, 5); if (eve) assert.ok(all.some((s) => ny.includes(s)), "midnight comes up"); else assert.ok(!all.some((s) => ny.includes(s)), "it was only a Tuesday"); for (const k of ["there", "sorry", "other", "next"]) assert.ok(m[k]); assert.deepEqual(minutes(mode, seed, eve), m); }
  for (const i of [...OUT, ...IN]) { assert.ok(i[0].length <= 90, i[0]); assert.ok(i[1].length <= 42, i[1]); } assert.equal(new Set([...OUT, ...IN].map((i) => i[0])).size, OUT.length + IN.length);
});

test("which night it was, and what's in the link", () => {
  assert.ok(isEve(nightOf(new Date(2027, 0, 1, 9)))); assert.ok(isEve(nightOf(new Date(2026, 11, 31, 22)))); assert.ok(!isEve(nightOf(new Date(2026, 11, 31, 9)))); assert.ok(!isEve(nightOf(new Date(2027, 0, 1, 20))));
  for (const o of [{ mode: "out", seed: 12, eve: true }, { mode: "in", seed: SEEDS - 1, eve: false }]) assert.deepEqual(read(hashOf(o)), o); for (const bad of ["", "#out-", "#both-3", "#in-99999", `#in-${SEEDS}`, "#out-3-xx", "#out-3-ny<b>"]) assert.equal(read(bad), null, bad);
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "last-night.css", "minutes.js", "page.js", "sheet.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b(?! snacks)|\bmint\b|drunk|hangover/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "nothing’s saved", "The pencil made it all up"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); for (const k of ["there", "sorry", "other", "next"]) assert.ok(h.includes(`id="${k}"`), k); assert.match(text("page.js"), /prefers-reduced-motion/);
});
