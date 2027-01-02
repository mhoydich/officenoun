import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { BUSY, OVER, LAST, advice, clock, day, city, count, tidy, words, toHash, fromHash, MOST, LONG } from "../public/meteors/when.js";
const dir = new URL("../public/meteors/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["when.js", "sky.js", "page.js"].map(file).join("\n"), SAT = Date.UTC(2027, 0, 2, 18);

test("the busiest minute, on everybody's own clock", () => {
  assert.equal(new Date(BUSY).toISOString(), "2027-01-04T03:25:00.000Z");
  for (const [z, t, d] of [["America/Los_Angeles", "7:25 pm", "Sunday"], ["America/New_York", "10:25 pm", "Sunday"], ["Europe/London", "3:25 am", "Monday"], ["Africa/Abidjan", "3:25 am", "Monday"], ["Asia/Kolkata", "8:55 am", "Monday"], ["Asia/Tokyo", "12:25 pm", "Monday"], ["Pacific/Honolulu", "5:25 pm", "Sunday"]]) { assert.equal(clock(BUSY, z), t, z); assert.equal(day(BUSY, z), d, z); }
  assert.equal(city("America/Argentina/Buenos_Aires"), "Buenos Aires"); assert.equal(city(""), "UTC");
});
test("it says when to go out, and it's different if you're asleep, in the sun, or a long way south", () => {
  const kind = (z, n = SAT) => advice(z, n).kind;
  for (const [z, k] of [["America/Los_Angeles", "evening"], ["America/New_York", "evening"], ["Pacific/Honolulu", "evening"], ["Europe/London", "night"], ["Europe/Helsinki", "night"], ["Africa/Abidjan", "night"], ["Asia/Dubai", "morning"], ["Asia/Kolkata", "morning"], ["Asia/Tokyo", "morning"], ["Australia/Sydney", "south"], ["Pacific/Auckland", "south"], ["America/Argentina/Cordoba", "south"], ["Africa/Johannesburg", "south"], ["UTC", "night"]]) assert.equal(kind(z), k, z);
  assert.equal(advice("America/Los_Angeles", SAT).head, "Go out after midnight on Sunday night."); assert.equal(advice("Europe/Paris", SAT).head, "Go out at about 4:25 am on Monday."); assert.equal(advice("Asia/Tokyo", SAT).head, "Go out before it gets light on Monday.");
  for (const z of ["America/Los_Angeles", "Asia/Tokyo"]) { assert.equal(kind(z, OVER + 1), "over", z); assert.equal(kind(z, LAST + 1), "gone", z); } assert.equal(kind("Australia/Sydney", LAST + 1), "gone");
  for (const z of ["America/Denver", "Europe/Rome", "Asia/Seoul", "Australia/Perth"]) for (const n of [SAT, OVER + 1, LAST + 1]) { const a = advice(z, n); assert.ok(a.lines.length); assert.doesNotMatch([a.head, ...a.lines].join(" "), /undefined|NaN|\u2014|!/); }
});
test("a card for however many somebody saw, and none's fine", () => {
  assert.deepEqual(words(0), ["none came in.", "i was there, though."]); assert.equal(words(1)[0], "one came in."); assert.equal(words(23)[0], "23 came in."); assert.equal(words(null)[1], "came in?");
  for (const [v, n] of [["", null], ["  ", null], ["abc", null], ["0", 0], ["007", 7], ["12 or so", 12], ["99999999", MOST], [undefined, null]]) assert.equal(count(v), n, String(v));
  for (const [n, by] of [[0, ""], [23, "the dog"], [7, "友 / 50%"], [999, "a#b"]]) assert.deepEqual(fromHash(toHash(n, by)), { n, by }); assert.equal(toHash(null, "x"), "");
  for (const bad of ["", "#", "#x", "#1234", "#-3", "#5/%E0%A4%A"]) assert.equal(fromHash(bad), null, bad); assert.equal(tidy("<b>mo</b>\n"), "b mo /b"); assert.ok([...tidy("z".repeat(99))].length === LONG);
});
test("it's a page like the others, and it says what it keeps", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "meteors.css", "page.js", "sky.js", "when.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|geolocation|fetch\(|\$[A-Z]{3,}|\bbuy\b|\bmint/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs") && h.includes("we don’t get a copy") && js.includes("We don’t find out where you are"));
  for (const [, id] of file("page.js").matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.ok(h.includes(`maxlength="${LONG}"`)); assert.match(file("page.js"), /prefers-reduced-motion/); for (const u of ["earthsky.org", "starwalk.space", "ase.exopla.net"]) assert.ok(h.includes(u), u);
});
