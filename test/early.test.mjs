import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { CREW, SPIN, TEN } from "../public/early/crew.js";
const dir = new URL("../public/early/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["crew.js", "page.js", "scene.js", "sound.js"].map(text).join("\n");

test("it's ten seconds, and everybody in the room is somebody", () => {
  assert.equal(TEN, 10); assert.ok(SPIN > 1 && SPIN < 4); const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const n of [CREW.watch, ...CREW.kids]) for (const k of ["body", "head", "glasses"]) assert.ok(src.includes(`"${n[k]}"`), n[k]);
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "crew.js", "early.css", "index.html", "page.js", "scene.js", "sound.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "no bangs in it", "It isn’t saved, and it isn’t sent anywhere", 'for="who"']) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
