import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { END, PUSHES, START, THINGS, at, fromLink, known, name, say, story, toLink, what, wrap } from "../public/who-moved-it/rules.js";
const dir = new URL("../public/who-moved-it/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["hill.js", "page.js", "rules.js", "sound.js"].map(text).join("\n");

test("it gets to the top, and it never goes back down", () => {
  assert.equal(at(0), START); assert.equal(at(PUSHES), END); assert.equal(at(99), END); assert.equal(at(-3), START); for (let n = 1; n <= PUSHES; n++) assert.ok(at(n) > at(n - 1));
  assert.equal(say(0), ""); assert.equal(say(1), "Keep going."); assert.equal(say(PUSHES / 2), "Halfway."); assert.equal(say(PUSHES - 1), "Nearly."); assert.equal(say(PUSHES), "That’s it."); assert.ok(PUSHES <= 20, "nobody wants a sore thumb");
});
test("you can tell somebody you know it was them", () => {
  assert.equal(known("Sam"), "we know it was you, Sam."); assert.equal(known(""), "we know it was you."); assert.equal(story("the printer"), "You moved the printer, and you didn’t say anything. Somebody noticed."); assert.match(story(""), /^You moved the block,/);
  for (const [a, b] of [["Sam", "the printer"], ["Zoë", "that one email"], ["O’Neill", ""], ["", "the couch"], ["李雷", "the whole team"]]) assert.deepEqual(fromLink(new URL(toLink(a, b)).hash), { name: a, what: b }); assert.equal(toLink("", " "), "https://officenoun.xyz/who-moved-it/");
  for (const bad of ["", "#", "#/", "#card", "#%E0%A4%A/x", "#<>/<>"]) assert.equal(fromLink(bad), null, bad); assert.equal(name("<b>Sam</b>"), "bSamb"); assert.equal(what("the printer!!"), "the printer"); assert.ok(name("x".repeat(60)).length <= 18 && what("x".repeat(60)).length <= 24);
  for (const t of THINGS) assert.equal(what(t), t); assert.deepEqual(wrap("the whole team", (s) => s.length < 10), ["the whole", "team"]); assert.deepEqual(wrap("one", () => false), ["one"]);
});
test("it's a page like the others", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "hill.js", "index.html", "moved.css", "page.js", "rules.js", "sound.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|geolocation|fetch\(|\bcoins?\b|\$[A-Z]{3,}|\bbuy\b|\bmint/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs") && h.includes("It doesn’t get sent to us"));
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/); assert.match(text("page.js"), /visibilitychange/);
});
