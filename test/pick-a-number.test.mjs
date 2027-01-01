import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { OURS, START, WAYS, comment, count, dice, said, stir } from "../public/pick-a-number/pick.js";
const dir = new URL("../public/pick-a-number/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "pick.js", "scene.js"].map(text).join("\n");

test("there's something to say about every number, and the envelope never changes", () => {
  assert.equal(OURS, 7); assert.equal(new Set(Array.from({ length: 10 }, (_, i) => said(i + 1)[0])).size, 10); assert.match(said(7)[0], /already written it down/); for (const n of [2, 4, 5, 6, 8, 9]) assert.match(said(n)[0], /We’d put seven/); for (let n = 1; n < 11; n++) assert.ok(said(n)[1].length < 16);
});

test("the dice go by what your finger did, and they're fair", () => {
  const go = (...v) => dice(stir(START, ...v)); assert.deepEqual(go(1.2, 30, 40), go(1.2, 30, 40)); assert.ok(new Set(Array.from({ length: 60 }, (_, i) => go(1.2, 30, 40 + i / 10).join())).size > 20);
  const n = 60000, f = Array(7).fill(0), t = Array(13).fill(0); let time = 12.3; for (let i = 0; i < n; i++) { let g = stir(START, time, i % 40, 200, 400); for (let k = 0; k < 3 + i % 5; k++) { time += .016; g = stir(g, time, 200 + k % 3 * 4, 400 + k); } time += .7 + i % 13 * .011; const [a, b] = dice(stir(g, time, 201)); assert.ok(a >= 1 && a <= 6 && b >= 1 && b <= 6); f[a]++; f[b]++; t[a + b]++; }
  for (let k = 1; k < 7; k++) assert.ok(Math.abs(f[k] / n * 3 - 1) < .03, `face ${k}`); for (let k = 2; k < 13; k++) assert.ok(Math.abs(t[k] / n * 36 / WAYS[k] - 1) < .12, `total ${k}`); assert.equal(WAYS.reduce((a, b) => a + b), 36); assert.equal(WAYS[7], 6); assert.equal(WAYS[2], 1); assert.ok(!/Math\.random/.test(text("pick.js")));
});

test("what they say about a throw is true", () => {
  assert.equal(comment([[3, 4]]), "Three and four. Seven. Of course it is."); assert.equal(comment([[2, 2]]), "Two twos. Four. That one was all you."); assert.equal(comment([[1, 2], [6, 6]]), "Two sixes. Twelve. No sevens yet."); assert.equal(comment([[3, 4], [1, 6]]), "One and six. Seven. Seven’s come up twice in 2."); assert.equal(comment(Array(6).fill([1, 1])), "Two ones. Two. 6 goes and no sevens. You’re good at this."); assert.equal(count([[3, 4], [5, 6], [1, 6]])[7], 2);
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "page.js", "pick.css", "pick.js", "scene.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 3e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b|\bbet\b|\bwin\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/);
  for (const s of ["not part of Nouns DAO", "run by AIs", "CC0", "six ways to make it out of 36"]) assert.ok(h.includes(s), s); for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const [, b, hd, g] of text("scene.js").matchAll(/body: "([^"]+)", head: "([^"]+)", glasses: "([^"]+)"/g)) for (const k of [b, hd, g]) assert.ok(src.includes(`"${k}"`), k);
});
