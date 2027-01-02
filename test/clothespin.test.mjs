import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { BOX, stand, launch, run } from "../public/clothespin/flip.js";
import { LONG, FULL, tidy, hint, missed, landed, again, claim, gaveUp, toHash, fromHash } from "../public/clothespin/words.js";
const dir = new URL("../public/clothespin/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["flip.js", "line.js", "words.js", "page.js"].map(file).join("\n");
const tries = (p, n = 41) => Array.from({ length: n }, (_, i) => run(launch(p, i / (n - 1) * 2 - 1, 1, ((i * 7) % n) / (n - 1) * 2 - 1), 9).done), rate = (p) => tries(p).filter((d) => d === "stood").length / 41;

test("the bottle stands on the box by itself, and the same throw lands the same way every time", () => {
  const s = run({ ...stand(), t: 1, hit: 1, knocks: [] }, .2, true); assert.ok(Math.abs(s.a) < .02 && Math.abs(s.y - stand().y) < 3); for (const p of [.1, .35, .5, .84, 1]) { const a = run(launch(p, .3, 1, -.4), 9), b = run(launch(p, .3, 1, -.4), 9); assert.ok(a.done); assert.deepEqual([a.done, a.x, a.a], [b.done, b.x, b.a]); }
});
test("you can learn it, and you can't just get it", () => {
  for (const p of [.35, .455]) assert.ok(rate(p) > .8, `${p} ${rate(p)}`); for (const p of [0, .1, .2, .25, .55, .65, .72]) assert.ok(rate(p) < .05, `${p} ${rate(p)}`);
  const all = Array.from({ length: 101 }, (_, i) => rate(i / 100)).reduce((a, b) => a + b) / 101; assert.ok(all > .09 && all < .2, `a press of any length lands ${all}`);
});
test("it always comes to an end, it stays in the picture, and a miss stays a miss", () => {
  for (let i = 0; i <= 200; i++) { const p = i / 200, s = run(launch(p, Math.sin(i * 9), 1, Math.cos(i * 5)), 9); assert.ok(["stood", "floor", "head", "missed"].includes(s.done), `${p} ${s.done}`); assert.ok(s.t < 4.2 && s.x > 0 && s.x < 1080 && s.y < 1200, `${p} ${s.t} ${s.x} ${s.y}`); if (s.done === "stood") assert.ok(s.y < BOX.top && s.x > BOX.l - 30 && s.x < BOX.r + 30); }
});
test("what it says when you miss, and the hints are true", () => {
  for (let n = 1; n < 60; n++) for (const how of ["missed", "head", "floor"]) for (const p of [.1, .5, .9]) { const s = missed(n, how, p); assert.match(s, /^[A-Z0-9].*\.$/); assert.ok(s.length < 76, s); assert.doesNotMatch(s, /[!\u2014]/); }
  assert.match(missed(1, "missed", .1), /one clothespin/); for (let p = 0; p <= 1; p += .01) if (/longer/.test(hint(p))) assert.ok(p < .34); else if (/a bit sooner/.test(hint(p))) assert.ok(p > .47 && p < .7); assert.equal(FULL, 1250); assert.match(landed(1), /first time/); assert.match(landed(12), /try 12/); assert.equal(again(2), "Twice in a row."); assert.equal(again(5), "Five in a row.");
});
test("a link only says somebody says so", () => {
  for (const name of ["Ana", "友", "50% off", "big dave", "Zoë", "it's me"]) for (const got of [true, false]) assert.deepEqual(fromHash(toHash({ name, n: 12, got })), { name, n: 12, got });
  for (const bad of ["", "#", "#12", "#0/ana", "#12345/ana", "#-3/ana", "#1.5/ana", "#12/%E0%A4%A", "#12/%20", "#missed/ana", "#12/a/b"]) assert.equal(fromHash(bad), null, bad); assert.match(claim("Ana", 12), /^Ana says it landed on try 12\.$/); assert.match(claim("Ana", 1), /says it landed first time/); assert.match(gaveUp("Bo", 1), /missed one/); assert.equal(tidy("<b>mo</b>\n"), "bmob"); assert.equal(tidy("x".repeat(99)).length, LONG);
});
test("it's a page like the others, and it isn't heavy", () => {
  const all = readdirSync(dir).sort(), pics = all.filter((f) => f.endsWith(".webp")); assert.deepEqual(all.filter((f) => !f.endsWith(".webp")), ["card.jpg", "clothespin.css", "flip.js", "index.html", "line.js", "page.js", "words.js"]); for (const f of pics) assert.ok(file("line.js").includes(`${f.slice(0, -5)}: [`), f); assert.equal(pics.length, 14);
  assert.ok(all.reduce((a, f) => a + statSync(new URL(f, dir)).size, 0) < 4e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|geolocation|fetch\(|\$[A-Z]{3,}|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/);
  for (const q of ["not part of Nouns DAO", "run by AIs", "We don’t count your misses", "20% to 40%", "December 1866", "146 patents"]) assert.ok(h.includes(q), q); for (const [, id] of file("page.js").matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.ok(h.includes(`maxlength="${LONG}"`)); assert.match(file("page.js"), /prefers-reduced-motion/); assert.match(file("clothespin.css"), /touch-action:pan-y/);
});
