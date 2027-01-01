import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { ASK, DOWN, LOOK, MOST, OH, STEP, THANKS, US, back, fair, hashOf, names, pick, read, thanks } from "../public/volunteer/pick.js";
const dir = new URL("../public/volunteer/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "pick.js", "scene.js", "sound.js"].map(text).join("\n");

test("who's here comes out of the link the way it went in", () => {
  assert.deepEqual(names("Sam, Ana; José\nsam,, <b>Kit</b> "), ["Sam", "Ana", "José", "bKit/b"]); assert.equal(names(Array.from({ length: 30 }, (_, i) => `n${i}`).join(",")).length, MOST); assert.deepEqual(names(undefined), []);
  const l = ["Sam", "Ana", "José", "the mug"]; assert.deepEqual(read(hashOf(l)), l); for (const bad of ["", "#", "#who=", "#who=Sam", "#who=%E0%A4%A", "#b=1", null, `#who=${"a,".repeat(900)}`]) assert.equal(read(bad), null, String(bad).slice(0, 20));
});

test("it's fair: everybody who's left has the same chance, and nobody goes twice", () => {
  /* walk evenly through every number a phone could hand us, and count */ for (const n of [2, 3, 6, 7, 10]) { const got = Array(n).fill(0); let k = 0; const even = () => (k = (k + 2654435761) >>> 0); for (let i = 0; i < 70000; i++) got[fair(n, even)] += 1; for (const c of got) assert.ok(Math.abs(c - 70000 / n) < 70000 / n * .02, `${n}: ${got}`); }
  /* a number past the last whole share is thrown away, not squeezed in */ const seq = [4294967295, 4]; assert.equal(fair(6, () => seq.shift()), 4); assert.equal(seq.length, 0);
  const gone = []; for (let i = 0; i < US.length; i++) { const w = pick(US, gone); assert.ok(w >= 0 && !gone.includes(w)); gone.push(w); } assert.equal(pick(US, gone), -1); assert.equal(new Set(gone).size, US.length);
});

test("they ask, they look, they step, and then it sinks in", () => {
  assert.ok(ASK < LOOK && LOOK < STEP && STEP < DOWN && DOWN < OH && OH < THANKS); assert.ok(DOWN - STEP < .5, "all at once"); assert.equal(back(0), 0); assert.equal(back(STEP), 0); assert.equal(back(DOWN + .01), 1); for (let t = STEP; t < DOWN; t += .02) assert.ok(back(t) <= back(t + .02)); assert.equal(thanks("Sam"), "Thanks, Sam.");
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "page.js", "pick.js", "scene.js", "sound.js", "volunteer.css"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|Math\.random\(\) \* all|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "We don’t see them, and nothing’s saved", 'for="who"', "has the same chance each time"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
