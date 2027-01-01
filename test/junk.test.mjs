import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { THINGS, IDEAS, LONG, find, thing, tidy, toHash, fromHash, number } from "../public/junk/things.js";
const dir = new URL("../public/junk/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["things.js", "draw.js", "page.js"].map(file).join("\n");

test("twenty things out of a drawer, and every one's drawn inside its square", () => {
  assert.equal(THINGS.length, 20); assert.equal(new Set(THINGS.map((t) => t.id)).size, 20); assert.equal(THINGS.at(-1).id, "other");
  for (const t of THINGS) { let n = 0; const box = (x, y, w, hh, f) => { n++; assert.ok(x >= 0 && y >= 0 && x + w <= 32 && y + hh <= 24, `${t.id} ${x},${y} ${w}x${hh}`); assert.match(f, /^#[0-9a-f]{6}$/i, t.id); }; t.draw(box, box, (x, y, r, f) => box(x - r, y - r, r * 2, r * 2, f)); assert.ok(n > 2, t.id); assert.doesNotMatch(t.name, /[A-Z—]/); }
});
test("we do our best to find what somebody means", () => {
  for (const [said, id] of [["a key to the old house", "key"], ["KEYS", "key"], ["three AAA batteries", "battery"], ["Thai takeout menu", "menu"], ["my nokia charger", "charger"], ["an IKEA wrench", "wrench"], ["the good scissors", "scissors"], ["soy sauce", "sauce"], ["a ticket stub, 1998", "ticket"], ["rubber bands", "bands"], ["a monkey", "other"], ["my grandfather's tooth", "other"], ["", "other"]]) assert.equal(find(said).id, id, said);
  for (const i of IDEAS) assert.notEqual(find(i.what).id, "other", i.what); assert.equal(thing("nothing").id, "other");
});
test("a label goes in a link, and comes back out the same", () => {
  for (const d of [{ what: "a key", now: "it doesn’t open anything", who: "Alice" }, { what: "a key", now: "", who: "" }, { what: "50% off", now: "ends 3/1", who: "the kitchen / Hoboken", pic: "ticket" }, { what: "鍵", now: "どこの？", who: "友" }]) { const back = fromHash(toHash(d)); assert.deepEqual({ what: d.what, now: d.now, who: d.who, pic: d.pic }, { what: back.what, now: back.now, who: back.who, pic: back.pic }); assert.equal(number(back), number(d)); assert.match(number(d), /^2027\.\d{4}$/); }
  for (const bad of ["", "#", "#/x/y", "#%E0%A4%A", "#%20%20"]) assert.equal(fromHash(bad), null, bad); assert.equal(fromHash("#a/b/c/__proto__").pic, undefined);
  const long = fromHash("#" + "w".repeat(400) + "/" + "n".repeat(400) + "/" + "z".repeat(400)); assert.deepEqual([long.what.length, long.now.length, long.who.length], [LONG.what, LONG.now, LONG.who]); assert.equal(tidy(" <b>a\n key</b> ", 34), "b a key /b");
  for (const i of IDEAS) { assert.ok(i.what.length <= LONG.what && i.now.length <= LONG.now); assert.doesNotMatch(i.now, /[.!]$/); }
});
test("it's a page like the others, and it says what it keeps", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "draw.js", "index.html", "junk.css", "page.js", "things.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|geolocation|fetch\(|\$[A-Z]{3,}|\bbuy\b|\bmint/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs") && h.includes("we don’t get a copy"));
  for (const k of Object.keys(LONG)) assert.ok(h.includes(`id="${k}" name="${k}" maxlength="${LONG[k]}"`), k); for (const [, id] of file("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(file("page.js"), /prefers-reduced-motion/);
});
