import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { CODE, NAMES, PART, ROUND, hertz, inBar, link, midi, written } from "../public/loop/loop.js";
const dir = new URL("../public/loop/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "loop.js", "band.js", "scene.js"].map(text).join("\n");

test("everybody plays what their line of code says", () => {
  assert.deepEqual(NAMES, ["gavel", "craig", "pencil", "owl", "mug"]); for (const id of NAMES) { assert.ok(CODE.includes(`\n${id}:`)); for (const [a, z, v, l] of PART[id]) { assert.ok(a >= 0 && z > a && z <= ROUND[id]); assert.equal(CODE.slice(l[0], l[1]), v, id); } } assert.deepEqual(NAMES.map((n) => inBar(n, 0).length), [4, 3, 8, 1, 4]); assert.deepEqual(inBar("craig", 9).map(([a]) => a), [9.25, 9.75, 9.875]); assert.deepEqual(inBar("owl", 5).map((n) => n[2]), ["a2"]); assert.deepEqual(inBar("mug", 7).map((n) => n[2]), ["g4", "b4", "d5", "b4"]); assert.deepEqual(inBar("mug", -1).map((n) => n[2]), ["g4", "b4", "d5", "b4"]); assert.equal(inBar("craig", 3, true).length, 16); assert.equal(inBar("gavel", 3, true).length, 4); assert.equal(midi("a4"), 69); assert.equal(hertz("a4"), 440); assert.equal(midi("c5"), 72);
});

test("an underscore goes in front of whoever's off, and nobody else moves", () => {
  assert.equal(written(new Set()), CODE); const t = written(new Set(["craig", "mug"]), 42).split("\n"); assert.equal(t[0], "setcpm(42)"); assert.ok(t[3].startsWith("_craig:  s(")); assert.ok(t[6].startsWith("_mug:    note(`<")); assert.ok(t[2].startsWith("gavel:")); assert.equal(t.length, CODE.split("\n").length); assert.ok(written(new Set(), 30, true).includes('craig:  s("cp*16")')); assert.ok(written(new Set(["craig"]), 30, true).includes("_craig:  s(\"~ cp"));
});

test("the link's got all of it in", () => {
  const u = link(written(new Set(["owl"]))); assert.ok(u.startsWith("https://strudel.cc/#")); assert.equal(Buffer.from(decodeURIComponent(u.split("#")[1]), "base64").toString("utf8"), written(new Set(["owl"]))); assert.ok(u.length < 500);
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["band.js", "card.jpg", "index.html", "loop.css", "loop.js", "page.js", "scene.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 3e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/);
  for (const s of ["not part of Nouns DAO or Strudel", "run by AIs", "CC0", "our own noises"]) assert.ok(h.includes(s), s); for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); for (const n of NAMES) assert.ok(h.includes(`id="is-${n}"`)); assert.match(text("page.js"), /prefers-reduced-motion/);
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const [, b, hd, g] of text("scene.js").matchAll(/body: "([^"]+)", head: "([^"]+)", glasses: "([^"]+)"/g)) for (const k of [b, hd, g]) assert.ok(src.includes(`"${k}"`), k);
});
