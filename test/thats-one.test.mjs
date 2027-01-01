import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { GUESTS, LAST, LONG, MOST, OPENS, POKES, add, after, apart, before, clean, fold, fromLink, guest, his, key, reel, reminder, state, through, tidy, toLink, words } from "../public/thats-one/rules.js";
const dir = new URL("../public/thats-one/", import.meta.url), file = (f) => readFileSync(new URL(f, dir), "utf8"), h = file("index.html"), js = ["rules.js", "page.js", "wall.js", "sound.js"].map(file).join("\n"), front = readFileSync(new URL("../public/front-wall.js", import.meta.url), "utf8"), on = (...d) => tidy({ what: "a walk", marks: d });

test("one a day, and he never rubs any out", () => {
  let w = tidy(null); assert.deepEqual(w, { what: "", marks: [] }); w = add({ ...w, what: "a walk" }, "2027-01-01"); w = add(w, "2027-01-01"); assert.deepEqual(w.marks, ["2027-01-01"]); w = add(w, "2026-12-31"); assert.deepEqual(w.marks, ["2026-12-31", "2027-01-01"]);
  assert.deepEqual(tidy({ what: "<b>x</b>\n", marks: ["2027-13-01", "nope", 4, null, "2027-02-03", "2027-02-03"] }), { what: "b x /b", marks: ["2027-02-03"] }); assert.equal(tidy({ marks: "2027-01-01" }).marks.length, 0); assert.equal(clean("x".repeat(99)).length, LONG);
  assert.equal(tidy({ marks: Array.from({ length: MOST + 50 }, (_, i) => before("2035-01-01", i)) }).marks.length, MOST);
  assert.equal(key(new Date(2027, 0, 1, 23, 59)), "2027-01-01"); assert.equal(before("2027-01-01"), "2026-12-31"); assert.equal(before("2027-03-01"), "2027-02-28"); assert.equal(apart("2027-03-13", "2027-03-15"), 2); assert.equal(apart("2026-12-31", "2027-01-01"), 1);
});
test("he counts properly", () => {
  for (const [n, s] of [[1, "one"], [12, "twelve"], [20, "twenty"], [21, "twenty-one"], [99, "ninety-nine"], [100, "a hundred"], [101, "a hundred and one"], [365, "three hundred and sixty-five"], [999, "nine hundred and ninety-nine"], [1000, "1000"]]) assert.equal(words(n), s);
  assert.equal(after(1), "that’s one."); assert.equal(after(4), "tomorrow i get a run-up."); assert.equal(after(5), "that one’s my favorite."); for (const g of GUESTS) assert.equal(after(g.at - 1), "one more and somebody’s coming."); assert.equal(guest(7).says, "that’s a week."); assert.equal(guest(8), undefined);
  for (let i = 1; i < GUESTS.length; i++) assert.ok(GUESTS[i].at > GUESTS[i - 1].at); for (const s of [...POKES, ...GUESTS.map((g) => g.says)]) { assert.equal(s, s.toLowerCase()); assert.ok(s.length < 32, s); }
});
test("it says something kind whenever you turn up", () => {
  const t = "2027-01-10"; assert.equal(state(tidy({}), t).kind, "new"); assert.deepEqual([state(on(), t).kind, state(on(), t).h], ["ready", "A walk"]); assert.deepEqual([state(on(t), t).kind, state(on(t), t).h], ["done", "That’s one"]); assert.equal(state(on("2027-01-11"), t).kind, "done", "somebody's phone crossed a date line");
  assert.deepEqual([state(on("2027-01-09"), t).h, state(on("2027-01-09"), t).say], ["One so far", "He’s ready when you are."]); assert.match(state(on("2027-01-08"), t).say, /^Nobody came in yesterday\. That’s fine/); assert.match(state(on("2026-12-31"), t).say, /^It’s been nine days, and every one of your marks is still here\./);
  const all = Array.from({ length: 365 }, (_, i) => before("2027-12-31", i)); assert.match(state(tidy({ marks: all }), "2027-12-31").say, /whole year/); for (const s of [state(on("2026-01-01"), t).say, state(on(t), t).say]) assert.doesNotMatch(s, /streak|fail|broke|lost|only/i);
});
test("the reminder's a calendar file, thirty evenings, eight o'clock wherever you are", () => {
  const r = reminder(on(), new Date(2027, 0, 1, 9, 0)); assert.match(r, /^BEGIN:VCALENDAR\r\n/); assert.match(r, /DTSTART:20270101T200000\r\n/); assert.match(r, /RRULE:FREQ=DAILY;COUNT=30/); assert.match(r, /SUMMARY:Did you do it\? A walk\r\n/); assert.match(r, /BEGIN:VALARM[\s\S]*END:VALARM/); for (const l of r.split("\r\n")) assert.ok(l.length < 75, l);
  assert.match(reminder(on(), new Date(2027, 0, 1, 21, 0)), /DTSTART:20270102T200000/); assert.match(reminder(tidy({ what: "tea, then toast" }), new Date()), /Tea\\, then toast/); assert.match(reminder(tidy({}), new Date()), /SUMMARY:Did you do it\?\r\n/);
});
test("you can ask somebody to do it too, and the link's only got the thing in it", () => {
  assert.equal(toLink("ten pages"), "https://officenoun.xyz/thats-one/#ten%20pages"); assert.equal(toLink(""), "https://officenoun.xyz/thats-one/"); for (const s of ["a walk", "ten minutes’ practice", "50% less coffee"]) assert.equal(fromLink(new URL(toLink(s)).hash), s); assert.equal(fromLink("#%E0%A4%A"), ""); assert.equal(fromLink("#<img src=x>"), "img src=x");
});
test("he's doing one too, and there's a film for every evening", () => {
  const at = (s) => his(new Date(s)); assert.equal(new Date(OPENS).toISOString(), "2027-01-02T04:58:20.000Z"); assert.equal(at("2027-01-01T09:00:00-08:00"), 0); assert.equal(at("2027-01-01T20:58:19-08:00"), 0); assert.equal(at("2027-01-01T20:58:21-08:00"), 1); assert.equal(at("2027-01-02T20:00:00-08:00"), 1); assert.equal(at("2027-01-31T21:00:00-08:00"), 31); assert.equal(at("2027-06-01T12:00:00-07:00"), LAST); assert.ok(!through(new Date("2027-02-01T20:00:00-08:00")) && through(new Date("2027-02-01T21:00:00-08:00")), "then it says that was january");
  for (let n = 1; n <= LAST; n++) { const size = (x) => statSync(new URL(`${reel(n)}.${x}`, dir)).size; assert.ok(size("mp4") > 1e5 && size("mp4") < 15e5, `day ${n}`); assert.ok(size("jpg") < 6e4, `day ${n}'s picture`); } assert.equal(readdirSync(new URL("days/", dir)).length, LAST * 2); assert.ok(h.includes("The first one’s tonight.") && h.includes('preload="none"'));
});
test("a whole year fits on one picture", () => { for (const n of [0, 1, 5, 31, 100, 365, 1000, MOST]) { const f = fold(n, 960, 660); assert.ok(f.cols * f.rows * 5 >= n, `${n}`); assert.ok(f.rows * 23 * f.S <= 661 || n > 1500, `${n} ${JSON.stringify(f)}`); } });
test("it's a page like the others", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "days", "index.html", "one.css", "page.js", "rules.js", "sound.js", "wall.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js + front, /\u2014|innerHTML|style="|geolocation|fetch\(|\bcoins?\b|\$[A-Z]{3,}|\bbuy\b|\bmint/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs") && h.includes("we don’t see it"));
  for (const [, id] of file("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(file("page.js"), /prefers-reduced-motion/); assert.ok(file("page.js").includes('"officenoun-one-a-day"') && front.includes('"officenoun-one-a-day"'), "the front page looks in the same place");
});
