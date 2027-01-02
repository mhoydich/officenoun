import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { LONG, MOST, UNTIL, ANSWERS, tidy, key, keys, comes, looks, until, sign, toHash, fromHash } from "../public/not-at-home/calls.js";
const dir = new URL("../public/not-at-home/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["calls.js", "house.js", "page.js"].map(file).join("\n"), ALL = ["owl", "couch", "mug", "egg"], DO = ["toast", "reading", "asleep"];

test("the names he lets in aren't in the link, and he still knows them", () => {
  const list = keys("Dave, mom and the dog"); assert.equal(list.length, 3); const u = toHash({ name: "Linda", until: "spring", doing: "reading", who: "owl", list });
  assert.match(u, /^#Linda\/spring\/reading\/owl\/[a-z0-9.]+$/); assert.doesNotMatch(u, /dave|mom|dog/i);
  const d = fromHash(u, ALL, DO); assert.deepEqual(d, { name: "Linda", until: "spring", doing: "reading", who: "owl", list });
  for (const s of ["dave", " DAVE ", "Dave!", "MOM", "the dog", "The  Dog"]) assert.ok(comes(s, d.list), s); for (const s of ["", " ", "...", "kevin", "david", "dog"]) assert.ok(!comes(s, d.list), s);
  assert.equal(key("Zoë"), key("zoe")); assert.notEqual(key("友"), ""); assert.notEqual(key("友"), key("人")); assert.equal(keys("a,b,c,d,e,f,g,h,i").length, MOST); assert.deepEqual(keys("mo, MO; mo"), [key("mo")]); assert.deepEqual(keys(""), []);
});
test("any name goes through the link and comes out the same", () => {
  for (const name of ["Linda", "友", "50% off / mo", "a#b?c=d", "big dave", "Zoë"]) assert.equal(fromHash(toHash({ name, until: "monday", doing: "toast", who: "mug", list: [] }), ALL, DO).name, name);
  assert.equal(toHash({ name: " ", until: "monday", doing: "toast", who: "mug", list: [] }), ""); for (const bad of ["", "#", "#%E0%A4%A", "#%20/x"]) assert.equal(fromHash(bad, ALL, DO), null, bad);
  assert.deepEqual(fromHash("#mo/never/flying/wolf/<b>.ok.1234567890", ALL, DO), { name: "mo", until: "monday", doing: "toast", who: "owl", list: ["ok"] });
  assert.equal(tidy("<b>mo</b>\n"), "b mo /b"); assert.equal([...tidy("友".repeat(99))].length, LONG); assert.equal(looks("dave", ALL, "owl"), looks("DAVE", ALL, "owl")); for (const n of ["a", "b", "c", "dave", ""]) assert.notEqual(looks(n, ALL, "owl"), "owl");
});
test("what he says, and what the sign says", () => {
  assert.deepEqual(sign("linda", "lunch"), ["linda is not at home.", "until after lunch."]); assert.equal(until("nonsense"), "until monday."); assert.equal(new Set(UNTIL.map(([k]) => k)).size, UNTIL.length);
  assert.equal(ANSWERS[0], "not at home."); for (const s of [...ANSWERS, ...UNTIL.map(([, w]) => w)]) { assert.match(s, /\.$/); assert.ok(s.length <= 31, s); assert.doesNotMatch(s, /[!\u2014]|\b(he|she)\b/); }
});
test("it's a page like the others, and the book's quoted right", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["calls.js", "card.jpg", "home.css", "house.js", "index.html", "page.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|geolocation|fetch\(|\$[A-Z]{3,}|\bbuy\b|\bmint/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs") && h.includes("we don’t get a copy") && h.includes("It isn’t a lock"));
  for (const q of ["you have the pleasant uncertainty that it is quite possible she is out.", "both an untruth and an inexcusable rudeness."]) assert.ok(h.includes(q), q); for (const u of ["gutenberg.org/ebooks/14314", "archive.org/details/etiquetteinsoci00postgoog", "introvertdear.com"]) assert.ok(h.includes(u), u);
  for (const [, id] of file("page.js").matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.ok(h.includes(`maxlength="${LONG}"`)); assert.match(file("page.js"), /prefers-reduced-motion/);
});
