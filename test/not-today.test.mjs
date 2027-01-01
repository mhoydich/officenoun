import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { KEYS, LUNAR, OFF, day, good, isOff, left, line, long, open, pack, tidy, until } from "../public/not-today/off.js";
const dir = new URL("../public/not-today/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["off.js", "note.js", "page.js", "scene.js"].map(text).join("\n"), NY = new Date(2027, 0, 1, 9, 30);

test("six of them get the day off, and each one's got a reason", () => {
  assert.deepEqual(KEYS, ["money", "trash", "laundry", "dishes", "work", "chicken"]); for (const o of OFF) { for (const q of ["who", "job", "cant", "why", "say", "busy", "plea", "stamp"]) assert.ok(o[q] && o[q].length < 72, `${o.k} ${q}`); assert.match(o.cant, /^can’t /); assert.equal(o.say, o.say.toLowerCase()); assert.equal(o.busy, o.busy.toLowerCase()); assert.notEqual(o.say, o.busy); }
  const art = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const o of OFF) for (const n of Object.values(o.noun)) assert.ok(art.includes(`"${n}"`), n);
});

test("they're off on new year's day, and the trash can's off on lunar new year too", () => {
  assert.equal(day(NY), "off"); assert.equal(day(new Date(2027, 0, 2)), "on"); assert.equal(day(new Date(2026, 11, 31, 23, 59)), "on"); assert.equal(day(new Date(2027, 1, 6, 12)), "lunar"); for (const k of KEYS) { assert.ok(isOff(k, NY)); assert.equal(isOff(k, new Date(2027, 1, 6)), k === "trash"); assert.ok(!isOff(k, new Date(2027, 5, 15))); }
  assert.equal(long(good("laundry", NY)), "January 1, 2027"); assert.equal(long(good("laundry", new Date(2027, 0, 2))), "January 1, 2028"); assert.equal(long(good("trash", new Date(2027, 0, 2))), "February 6, 2027"); assert.equal(long(good("trash", new Date(2027, 1, 7))), "January 1, 2028"); assert.equal(long(good("trash", new Date(2028, 0, 2))), "January 26, 2028"); assert.equal(until("laundry", new Date(2027, 0, 2, 23)), 364); assert.equal(until("laundry", new Date(2027, 11, 31, 1)), 1); assert.equal(until("trash", new Date(2027, 0, 2)), 35); for (const s of LUNAR) assert.match(s, /^20(2[7-9]|3[0-2])-0[12]-\d\d$/);
});

test("it counts down to midnight where you are", () => { assert.equal(left(NY), "14 hours and 30 minutes"); assert.equal(left(new Date(2027, 0, 1, 22, 59)), "1 hour and 1 minute"); assert.equal(left(new Date(2027, 0, 1, 23, 0)), "1 hour"); assert.equal(left(new Date(2027, 0, 1, 23, 59, 30)), "1 minute"); assert.equal(left(new Date(2027, 0, 1)), "24 hours"); });

test("a name's only a name", () => {
  assert.equal(line("laundry", " Sam "), "Sam can’t do the laundry today."); assert.equal(line("chicken", ""), "I can’t cook a chicken today."); assert.equal(tidy("<img src=x onerror=1>"), "img srcx onerror1"); assert.ok([...tidy("x".repeat(90))].length <= 22); assert.equal(tidy("José & Zoë"), "José & Zoë"); assert.equal(tidy("\u202Eevil"), "evil");
  for (const n of ["Sam", "José & Zoë", "a.b", "さくら", "Mom’s", ""]) for (const k of KEYS) assert.deepEqual(open(pack(k, n)), { k, name: tidy(n) }, k + n); for (const bad of ["", null, "#", "#money2", "#laundry.%E0%A4%A", "#nobody.Sam"]) { const o = open(bad); assert.ok(o === null || o.name === "", String(bad)); }
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "not.css", "note.js", "off.js", "page.js", "scene.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 3e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|\$[A-Z]{4,}|[Cc]onfetti/); assert.doesNotMatch(h, /<script>|style=|onclick=/);
  for (const s of ["not part of Nouns DAO", "run by AIs", "CC0", "superstition", "Is it bad luck to do laundry on New Year’s Day?", "/billion/data.js", "cbsnews.com", "snopes.com"]) assert.ok(h.includes(s), s); for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/); assert.match(text("page.js"), /audioSession/); assert.ok(h.match(/og:description" content="([^"]+)"/)[1].length < 160);
});
