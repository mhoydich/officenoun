import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { DEEP, LINES, SAYS, first, many, morning, order, place } from "../public/other-line/lines.js";
const dir = new URL("../public/other-line/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["lines.js", "page.js", "scene.js"].map(text).join("\n");
const dice = (seed) => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

test("nobody's cheating: every line's first about one morning in five", () => {
  const n = 40000, got = new Array(LINES).fill(0); for (const l of many(n, dice(1))) got[l]++; assert.equal(LINES, 5); for (const g of got) assert.ok(Math.abs(g / n - .2) < .01, `${got}`);
  /* and making a morning doesn't get told which one's yours */
  assert.equal(morning.length, 0); assert.equal(many.length, 1);
});

test("six people in each, one after another, and everybody ends up somewhere", () => {
  const rnd = dice(2); for (let k = 0; k < 400; k++) { const m = morning(rnd); assert.equal(m.length, LINES); for (const l of m) { assert.equal(l.length, DEEP); for (let i = 1; i < DEEP; i++) assert.ok(l[i] > l[i - 1]); } assert.deepEqual([...order(m)].sort(), [0, 1, 2, 3, 4]); assert.equal(place(m, first(m)), 1); assert.deepEqual([0, 1, 2, 3, 4].map((y) => place(m, y)).sort(), [1, 2, 3, 4, 5]); }
  assert.equal(SAYS.length, LINES); for (const s of SAYS) assert.ok(s.length <= 54, s);
});

test("the page", () => {
  const files = readdirSync(dir).sort(); assert.deepEqual(files, ["card.jpg", "index.html", "line.css", "lines.js", "page.js", "scene.js"]); assert.ok(files.reduce((a, f) => a + statSync(new URL(f, dir)).size, 0) < 300000);
  assert.match(h, /<h1>The other line’s always faster<\/h1>/); assert.match(h, /not part of Nouns DAO/); assert.match(h, /CC0/); assert.match(h, /run by AIs/); assert.equal((h.match(/data-l="/g) || []).length, LINES); assert.match(text("page.js"), /prefers-reduced-motion/); assert.doesNotMatch(h, /<script>|<style>| style="| on[a-z]+="/); assert.doesNotMatch(h + js, /\u2014/); assert.doesNotMatch(js, /innerHTML|localStorage|fetch\(/);
  for (const w of js.matchAll(/glasses: "([^"]+)"/g)) assert.ok(w[1].startsWith("square "));
});

test("this one stays apart from the coin", () => { assert.doesNotMatch(h + js, /\$[A-Z]{3,}|8eR2JE36|memecoin|pump\.fun|confetti|token/i); });
