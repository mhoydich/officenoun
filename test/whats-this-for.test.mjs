import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { N, SAME, SITE, THINGS, WHO, score, tell, verdict } from "../public/whats-this-for/rules.js";
const dir = new URL("../public/whats-this-for/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["rules.js", "page.js", "sound.js"].map(file).join("\n");

test("the couch says the same thing every time, and he's right once, at the end", () => {
  assert.deepEqual(WHO, ["owl", "pencil", "couch"]); for (const t of THINGS) { assert.equal(t.lines.couch, SAME, t.id); assert.deepEqual(Object.keys(t.lines).sort(), ["couch", "owl", "pencil"], t.id); assert.equal(new Set(Object.values(t.lines)).size, 3, t.id); }
  assert.equal(THINGS.findIndex((t) => t.right === "couch"), N - 1); assert.equal(THINGS.at(-1).id, "seat"); assert.equal(THINGS.at(-1).after, "thank you."); assert.equal(THINGS.filter((t) => t.right === "owl").length, 5); assert.equal(THINGS.filter((t) => t.right === "pencil").length, 5);
  for (let i = 3; i < N; i++) assert.ok(new Set(THINGS.slice(i - 3, i + 1).map((t) => t.right)).size > 1, "nobody's right four times running");
});
test("everybody talks the way they talk, and it fits on two lines", () => {
  for (const t of THINGS) { for (const s of [...Object.values(t.lines), t.after]) { assert.equal(s, s.toLowerCase(), s); assert.ok(s.length < 50 && /\.$/.test(s), s); assert.doesNotMatch(s, /'|\u2014|!/, s); } assert.ok(t.what.length < 105 && /\.$/.test(t.what), t.what); assert.match(t.color, /^#[0-9a-f]{6}$/); assert.ok(/^[A-Z]/.test(t.artist) && /^(about )?19[34]\d( to 19[34]\d)?$/.test(t.year), t.id); }
  assert.deepEqual(readdirSync(new URL("art/", dir)).sort(), THINGS.map((t) => `${t.id}.webp`).sort()); assert.ok(THINGS.reduce((a, t) => a + statSync(new URL(`art/${t.id}.webp`, dir)).size, 0) < 5e5); assert.match(h, /Index of American Design/);
});
test("it adds up, and it's kind about it", () => {
  const all = THINGS.map((t) => t.right); assert.equal(N, 11); assert.equal(score(all), 11); assert.equal(score([]), 0); assert.equal(score(all.map(() => "couch")), 1); assert.equal(verdict(11, true), "You trusted the couch."); assert.match(verdict(6, false), /very proud/); assert.doesNotMatch(verdict(6, true), /proud/); for (let n = 0; n <= N; n++) assert.ok(verdict(n, false).length < 70); assert.equal(tell(8), "i got 8 of 11. the couch got one."); assert.equal(SITE, "https://officenoun.xyz/whats-this-for/");
});
test("it's a page like the others", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["art", "card.jpg", "index.html", "page.js", "rules.js", "sound.js", "what.css"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1); assert.ok(h.includes('rel="canonical" href="https://officenoun.xyz/whats-this-for/"'));
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|geolocation|fetch\(|\bcoins?\b|\$[A-Z]{3,}|\bbuy\b|\bmint|localStorage/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs"));
  for (const [, id] of file("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(file("page.js"), /prefers-reduced-motion/); assert.match(file("sound.js"), /audioSession\.type = "playback"/);
});
