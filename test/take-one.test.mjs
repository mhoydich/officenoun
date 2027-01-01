import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { ALL, MORE, N, SHEETS, after, fromLink, one, text, toLink, up } from "../public/take-one/items.js";
const dir = new URL("../public/take-one/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["items.js", "page.js", "sign.js", "sound.js"].map(file).join("\n");

test("three sheets of six, and everything on them fits on a tab", () => {
  assert.equal(SHEETS.length, 3); for (const s of SHEETS) assert.equal(s.length, N); assert.equal(new Set(ALL.map((i) => i.id)).size, 18); assert.equal(new Set(ALL.map((i) => i.name)).size, 18); assert.equal(MORE.length, SHEETS.length);
  for (const i of ALL) { assert.match(i.id, /^[a-z]+$/); assert.ok(i.words.length <= 2 && i.words.every((w) => w.length <= 15), i.name); assert.match(i.small, /^[“A-Z].*[.”]$/); assert.ok(i.small.length < 52, i.small); assert.equal(i.says, i.says.toLowerCase()); assert.ok(i.says.length < 28, i.says); }
  assert.deepEqual(one("lunch").words, ["somebody to", "have lunch with"]); assert.equal(one("yes").small, "Granted.");
});
test("he's got something to say about it", () => {
  const [a] = SHEETS[0]; assert.equal(after(1, a), a.says); assert.equal(after(2, a), a.says); assert.equal(after(3, a), "one of those weeks?"); assert.equal(after(4, a), a.says); assert.equal(after(5, a), "leave one for dave."); assert.equal(after(6, a), "all of them? ok.");
});
test("you can send one to somebody", () => {
  for (const i of ALL) assert.equal(fromLink(new URL(toLink(i)).hash), i); assert.equal(toLink(null), "https://officenoun.xyz/take-one/"); for (const bad of ["", "#", "#nothing", "#<b>", "#constructor", "#__proto__"]) assert.equal(fromLink(bad), null, bad);
  assert.equal(text(one("lunch")), "i tore this off a sign for you: somebody to have lunch with."); assert.equal(up("one free no"), "One free no");
});
test("it's a page like the others", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "items.js", "page.js", "sign.js", "sound.js", "take.css"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|geolocation|fetch\(|\bcoins?\b|\$[A-Z]{3,}|\bbuy\b|\bmint/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs") && h.includes("we don’t find out which one you took"));
  for (const [, id] of file("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(file("page.js"), /prefers-reduced-motion/);
});
