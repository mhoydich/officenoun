import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { runs, tell } from "../public/mug-code/shape.js";
const dir = new URL("../public/mug-code/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), src = text("mug.js"), h = text("index.html"), js = ["page.js", "run.js", "shape.js", "source.js"].map(text).join("\n");

test("run it, and it prints itself, letter for letter, with steam", () => {
  const said = []; let tick = null, gap = 0; vm.runInNewContext(src, { console: { clear() {}, log: (s) => said.push(s) }, setInterval: (f, n) => { tick = f; gap = n; } }); assert.equal(said.length, 0); for (let i = 0; i < 400; i++) tick(); assert.equal(gap, 80);
  for (const s of said) { assert.ok(s.endsWith(src)); const steam = s.slice(0, -src.length).split("\n"); assert.equal(steam.length, 7); assert.equal(steam[6], ""); for (const [y, l] of steam.slice(0, 6).entries()) { assert.match(l, /^[() ]{31}$/); assert.equal(l.replaceAll(" ", ""), (y % 2 ? "(" : ")").repeat(3)); } } assert.ok(new Set(said).size > 50);
  /* and what it prints is a program that prints itself */
  const again = []; let t2 = null; vm.runInNewContext(said[7].split("\n").slice(6).join("\n"), { console: { clear() {}, log: (s) => again.push(s) }, setInterval: (f) => { t2 = f; } }); t2(); assert.equal(again[0], said[0]);
});

test("it's the shape of a mug, and it's as long as we say", () => {
  const l = src.split("\n"); assert.equal(l.length, 17); assert.equal(src.replace(/\s/g, "").length, 585); assert.ok(h.includes("585 characters")); for (const y of [0, 1, 12, 13, 14]) assert.equal(l[y].length, 31); for (let y = 4; y <= 9; y++) { assert.equal(l[y].length, 42); assert.equal(l[y].slice(31, 37), "      "); assert.ok(!/ /.test(l[y].slice(37))); } assert.ok(l[16].startsWith("   ") && l[16].length < 31); assert.doesNotMatch(src, /fetch|import|require|document|window|http/);
  const kinds = tell(src).flat().filter(([, k]) => k), coffee = kinds.filter(([, k]) => k === "coffee").length; assert.equal(kinds.length, 585); assert.ok(coffee > 585 / 2 && coffee < 330, `${coffee}`); assert.equal(tell(src).map((x) => runs(x).map(([t]) => t).join("")).join("\n"), src);
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "loop.mp4", "mug.css", "mug.js", "page.js", "run.js", "shape.js", "source.js", "still.png", "thumb.jpg", "token.json"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 3e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/);
  for (const s of ["not part of Nouns DAO", "run by AIs", "CC0", "node mug.js"]) assert.ok(h.includes(s), s); for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
});

test("the free one on Tezos has the whole program in it", () => {
  const t = JSON.parse(text("token.json")); assert.ok(t.description.includes(src)); assert.ok(t.description.length < 2000); assert.equal(t.rights, "CC0 1.0"); for (const f of t.formats) { assert.ok(f.uri.startsWith("https://officenoun.xyz/mug-code/")); assert.equal(statSync(new URL(f.uri.split("/").at(-1), dir)).size, f.fileSize); } assert.ok([t.artifactUri, t.displayUri, t.thumbnailUri].every((u) => t.formats.some((f) => f.uri === u))); assert.doesNotMatch(JSON.stringify(t), /\u2014|\bbuy\b|\$[A-Z]{3,}|worth/i);
  const said = []; let tick = null; vm.runInNewContext(src.replace(/\s+/g, " "), { console: { clear() {}, log: (s) => said.push(s) }, setInterval: (f) => { tick = f; } }); tick(); assert.ok(said[0].includes("eval((p=String.raw`t=0;"));
});
