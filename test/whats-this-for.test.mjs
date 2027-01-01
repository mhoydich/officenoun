import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { DAYS, dateOf, dayOf, fromHash, thingOn, toHash } from "../public/whats-this-for/days.js";
import { N, SAME, SITE, THINGS, WHO, score, tell, verdict } from "../public/whats-this-for/rules.js";
const dir = new URL("../public/whats-this-for/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["rules.js", "days.js", "card.js", "page.js", "sound.js"].map(file).join("\n");

test("the couch says the same thing every time, and he's right once, at the end", () => {
  assert.deepEqual(WHO, ["owl", "pencil", "couch"]); for (const t of THINGS) { assert.equal(t.lines.couch, SAME, t.id); assert.deepEqual(Object.keys(t.lines).sort(), ["couch", "owl", "pencil"], t.id); assert.equal(new Set(Object.values(t.lines)).size, 3, t.id); }
  assert.equal(THINGS.findIndex((t) => t.right === "couch"), N - 1); assert.equal(THINGS.at(-1).id, "seat"); assert.equal(THINGS.at(-1).after, "thank you."); assert.equal(THINGS.filter((t) => t.right === "owl").length, 5); assert.equal(THINGS.filter((t) => t.right === "pencil").length, 5);
  for (let i = 3; i < N; i++) assert.ok(new Set(THINGS.slice(i - 3, i + 1).map((t) => t.right)).size > 1, "nobody's right four times running");
});
test("everybody talks the way they talk, and it fits on two lines", () => {
  for (const t of [...THINGS, ...DAYS]) { for (const s of [...Object.values(t.lines), t.after]) { assert.equal(s, s.toLowerCase(), s); assert.ok(s.length < 50 && /[.?]$/.test(s), s); assert.doesNotMatch(s, /'|\u2014|!/, s); } assert.ok(t.what.length < 105 && /\.$/.test(t.what), t.what); assert.match(t.color, /^#[0-9a-f]{6}$/); assert.ok((/^[A-Z]/.test(t.artist) || t.id === "unknown") && /^(about )?19[34]\d( to 19[34]\d)?$/.test(t.year), t.id); }
  assert.deepEqual(readdirSync(new URL("art/", dir)).sort(), [...THINGS, ...DAYS].map((t) => `${t.id}.webp`).sort()); assert.ok(THINGS.reduce((a, t) => a + statSync(new URL(`art/${t.id}.webp`, dir)).size, 0) < 5e5); for (const t of DAYS) assert.ok(statSync(new URL(`art/${t.id}.webp`, dir)).size < 9e4, t.id); assert.match(h, /Index of American Design/);
});
test("there's a new one every day, wherever you are, and you can go back but not forward", () => {
  assert.equal(DAYS.length, 30); assert.equal(new Set([...THINGS, ...DAYS].map((t) => t.id)).size, 41); assert.equal(dayOf(new Date(2027, 0, 1, 23, 59)), -1); assert.equal(dayOf(new Date(2027, 0, 2, 0, 0)), 0); assert.equal(dayOf(new Date(2027, 0, 31, 12)), 29); assert.equal(dayOf(new Date(2027, 2, 15, 3)), 72); assert.equal(thingOn(-1), null); assert.equal(thingOn(0).id, "witch"); assert.equal(thingOn(30).id, "witch"); assert.deepEqual([dateOf(0), dateOf(29), dateOf(30)], ["January 2", "January 31", "February 1"]);
  for (let n = 0; n < 400; n++) assert.equal(fromHash(toHash(n), n), n); assert.equal(fromHash("#january-20", 3), null); assert.equal(fromHash("#January-5", 9), 3); assert.equal(fromHash("#today", 9), 9); assert.equal(fromHash("#today", -1), null); for (const s of ["", "#", "#nope", "#january", "#january-99"]) assert.equal(fromHash(s, 29), null, s);
});
test("the couch gets one more, and nobody knows what the last one is", () => {
  for (const t of DAYS) assert.equal(t.lines.couch, SAME, t.id); assert.deepEqual(DAYS.filter((t) => t.right === "couch").map((t) => [t.id, t.after]), [["bench", "that’s two."]]); assert.equal(DAYS.at(-1).id, "unknown"); assert.equal(DAYS.filter((t) => !t.right).length, 1); assert.equal(DAYS.filter((t) => t.right === "owl").length, 14); assert.equal(DAYS.filter((t) => t.right === "pencil").length, 14); for (let i = 1; i < DAYS.length; i++) assert.notEqual(DAYS[i].color, DAYS[i - 1].color, DAYS[i].id);
});
test("you can't work out who's right from who was right yesterday", () => {
  const r = DAYS.map((t) => t.right); let same = 1, swap = 1; for (let i = 1; i < r.length; i++) { same = r[i] === r[i - 1] ? same + 1 : 1; swap = r[i] !== r[i - 1] ? swap + 1 : 1; assert.ok(same <= 3, `${DAYS[i].id}: the same one ${same} days running`); assert.ok(swap <= 5, `${DAYS[i].id}: turn and turn about for ${swap} days`); }
});
test("there's a picture for every day, for sending and for answering people", () => {
  const f = readdirSync(new URL("day/", dir)).sort(); assert.deepEqual(f, DAYS.map((_, i) => `${String(i + 2).padStart(2, "0")}.jpg`)); for (const n of f) assert.ok(statSync(new URL(`day/${n}`, dir)).size < 2.2e5, n);
});
test("it adds up, and it's kind about it", () => {
  const all = THINGS.map((t) => t.right); assert.equal(N, 11); assert.equal(score(all), 11); assert.equal(score([]), 0); assert.equal(score(all.map(() => "couch")), 1); assert.equal(verdict(11, true), "You trusted the couch."); assert.match(verdict(6, false), /very proud/); assert.doesNotMatch(verdict(6, true), /proud/); for (let n = 0; n <= N; n++) assert.ok(verdict(n, false).length < 70); assert.equal(tell(8), "i got 8 of 11. the couch got one."); assert.equal(SITE, "https://officenoun.xyz/whats-this-for/");
});
test("it's a page like the others", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["art", "card.jpg", "card.js", "day", "days.js", "index.html", "page.js", "rules.js", "sound.js", "what.css"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1); assert.ok(h.includes('rel="canonical" href="https://officenoun.xyz/whats-this-for/"'));
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|geolocation|fetch\(|\bcoins?\b|\$[A-Z]{3,}|\bbuy\b|\bmint/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs"));
  for (const [, id] of file("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(file("page.js"), /prefers-reduced-motion/); assert.ok(file("page.js").includes('"officenoun-whats-this"')); assert.ok(file("page.js").includes("when(day)") && file("page.js").includes("innerWidth < 400"), "a long date runs into the question on a small phone"); assert.match(file("sound.js"), /audioSession\.type = "playback"/);
});
