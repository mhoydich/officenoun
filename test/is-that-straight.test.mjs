import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { ART, LEANS, MINE, PLACES, PUSHES, TAPS, ending, keep, leaning, message, nudge, off } from "../public/is-that-straight/hang.js";
const dir = new URL("../public/is-that-straight/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "hang.js", "scene.js", "sound.js"].map(text).join("\n");

test("nobody pushes it by the right amount, but it does get there", () => {
  for (const r of [0, .2, .5, .999]) assert.ok(nudge(r) >= .5 && nudge(r) < 2.61, String(r)); assert.equal(keep(40), 14); assert.equal(keep(-40), -14); assert.equal(keep(1.5), 1.5);
  assert.equal(LEANS[0], 6, "the first go leans the way the film does"); for (let g = 0; g < 12; g++) assert.ok(Math.abs(leaning(g)) >= 4 && Math.abs(leaning(g)) <= 7); assert.ok(LEANS.some((l) => l < 0));
  assert.equal(PUSHES.at(-1), 0, "it ends up straight"); for (let i = 1; i < PUSHES.length; i++) assert.ok(PUSHES[i] < PUSHES[i - 1]);
});

test("it tells you how far off you were, and whose fault it is", () => {
  assert.equal(off(-.84), "0.8°"); assert.match(ending(-1.2, true), /1\.2° off, and that one was you/); assert.match(ending(.1, true), /done this before/); assert.match(ending(0, false), /didn’t touch a thing/); assert.match(message(.4, true), /it was the building\. \(mine was 0\.4° off\.\)/); assert.doesNotMatch(message(0, false), /mine/);
});

test("nine pictures, one each, and a museum that says you can", () => {
  assert.equal(ART.length, 9); assert.deepEqual([...PLACES].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8]); assert.equal(PLACES[MINE], 0, "the one you do by eye is the one in the middle"); assert.deepEqual([...TAPS, MINE].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  for (const a of ART) { assert.match(a.url, /^https:\/\/clevelandart\.org\/art\/19\d\d\.\d+$/); assert.ok(a.title && a.by && a.when, a.file); const b = readFileSync(new URL(a.file, dir)); assert.ok(b.length < 7e4, a.file); let i = 2; while (b[i + 1] !== 0xc0 && b[i + 1] !== 0xc2) i += 2 + b.readUInt16BE(i + 2); assert.equal(b.readUInt16BE(i + 7), a.w, a.file); assert.equal(b.readUInt16BE(i + 5), a.h, a.file); }
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "hang.js", "index.html", ...ART.map((a) => a.file), "page.js", "scene.js", "sound.js", "straight.css"].sort()); assert.ok(statSync(new URL("card.jpg", dir)).size < 3e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/);
  for (const s of ["not part of Nouns DAO", "run by AIs", "CC0", "Cleveland Museum of Art"]) assert.ok(h.includes(s), s); for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/); const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const k of ["blue sky", "pencil tip", "square red", "redpinkish", "gavel", "square blue"]) assert.ok(src.includes(`"${k}"`), k);
});
