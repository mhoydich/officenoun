import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { ASKS, PEOPLE, SCORE, WEEK, base, called, choices, dice, fromLink, isDave, metBy, mix, newOn, next, plan, read, room, sent, tidy, times, toLink, today, up, word, wrong } from "../public/first-day/people.js";
const dir = new URL("../public/first-day/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["hall.js", "page.js", "people.js", "sound.js"].map(text).join("\n");
const data = {}; new Function("window", readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"))(data); const has = (kind, name) => data.OfficeStaffData.images[kind].some((x) => x[0] === name);

test("everybody's a whole person, and nobody has somebody else's name", () => {
  assert.equal(new Set(PEOPLE.map((p) => p.name)).size, PEOPLE.length); assert.equal(new Set(PEOPLE.map((p) => p.id)).size, PEOPLE.length); assert.equal(PEOPLE.length, ASKS + (WEEK - 1) * 3);
  for (const p of PEOPLE) { assert.ok(has("heads", p.head) && has("bodies", p.body) && has("glasses", p.glasses), p.id); assert.match(p.why, /^[A-Z].*\.$/); assert.ok(p.why.length < 60, p.why); assert.equal(p.name, p.name.toLowerCase()); }
  assert.deepEqual(newOn(1).map((p) => p.name), ["dave", "linda", "craig", "other dave", "big dave", "also dave"]); for (let d = 2; d <= WEEK; d++) assert.equal(newOn(d).length, 3, String(d)); assert.equal(metBy(WEEK).length, PEOPLE.length);
  for (const p of PEOPLE) assert.equal(room(p), Math.floor(base(p.day) + newOn(p.day).indexOf(p) / 2), p.id);
});
test("four names, one of them's right, and a dave comes with the other daves", () => {
  for (let seed = 1; seed < 400; seed++) { const rnd = dice(seed), day = 1 + seed % WEEK, p = plan(day, seed % 2 ? ["owl", "gavel"] : [], rnd); assert.equal(p.before.length + p.after.length, ASKS); assert.equal(new Set([...p.before, ...p.after].map((q) => q.who.id)).size, ASKS);
    for (const q of [...p.before, ...p.after]) { assert.equal(q.names.length, 4); assert.equal(new Set(q.names).size, 4); assert.equal(q.names.filter((n) => n === q.who.name).length, 1); for (const n of q.names) assert.ok(metBy(day).some((m) => m.name === n), `you haven't met ${n}`); if (isDave(q.who)) assert.ok(q.names.every((n) => /dave$/.test(n)), q.names.join()); }
    if (day > 1 && seed % 2) assert.deepEqual(p.before.map((q) => q.who.id).filter((i) => ["owl", "gavel"].includes(i)).sort(), ["gavel", "owl"], "the ones you forgot come back"); for (const q of p.before) assert.ok(q.who.day < day); }
  const seen = new Set(); for (let s = 1; s < 60; s++) seen.add(choices(PEOPLE[1], newOn(1), dice(s)).indexOf("linda")); assert.equal(seen.size, 4, "it isn't always the same button"); assert.deepEqual(mix([1, 2, 3], dice(3)).sort(), [1, 2, 3]);
});
test("it gets faster, unless you ask", () => {
  const a = times(6), g = a.at.slice(1).map((t, i) => t - a.at[i]); for (let i = 1; i < g.length; i++) assert.ok(g[i] <= g[i - 1]); assert.ok(Math.min(...g) >= .949); assert.ok(a.end < 10); const b = times(6, true); for (let i = 1; i < 6; i++) assert.ok(b.at[i] - b.at[i - 1] > 3);
});
test("it knows which day you're on", () => {
  assert.equal(next(null, "2027-01-04"), 1); assert.equal(next({ day: 1, on: "2027-01-04" }, "2027-01-04"), 1); assert.equal(next({ day: 1, on: "2027-01-04" }, "2027-01-05"), 2); assert.equal(next({ day: 7, on: "2027-01-04" }, "2027-02-05"), 7); assert.equal(today(new Date(2027, 0, 4, 9)), "2027-01-04");
  for (const bad of [null, "", "{", "[]", "{}", '{"day":0,"on":"2027-01-04"}', '{"day":9,"on":"2027-01-04"}', '{"day":1.5,"on":"2027-01-04"}', '{"day":2,"on":"<b>"}']) assert.equal(read(bad), null, String(bad)); assert.deepEqual(read('{"day":3,"on":"2027-01-04","forgot":["owl","zzz",7]}'), { day: 3, on: "2027-01-04", forgot: ["owl"] }); assert.deepEqual(read('{"day":3,"on":"2027-01-04","forgot":"owl"}').forgot, []);
  assert.equal(called(1), "First day"); assert.equal(called(WEEK), "Day seven"); assert.equal(SCORE.length, ASKS + 1); assert.equal(sent(1, 4), "first day. six people asked me what they’re called and i got four."); assert.match(sent(2, 6), /^day two\..*all six\.$/); assert.match(sent(1, 0), /none of them\.$/); assert.equal(word(3), "three");
  assert.equal(wrong(PEOPLE[2], "dave"), "Dave’s the couch. This is Craig. He holds everything together."); assert.equal(wrong(PEOPLE[3], null), "This is Other Dave. There’s always another one."); assert.equal(up("night dave"), "Night Dave");
});
test("you can put anybody's name on the sign", () => {
  for (const n of ["Sam", "Zoë", "O’Neill", "李雷", "Mary-Jane", "J. R."]) assert.equal(fromLink(new URL(toLink(n)).hash), n); assert.equal(toLink(" "), "https://officenoun.xyz/first-day/"); assert.equal(tidy("  <b>Sam</b>  "), "bSamb"); assert.ok(tidy("x".repeat(50)).length <= 18); assert.equal(fromLink("#%E0%A4%A"), ""); assert.equal(fromLink(""), "");
});
test("it's a page like the others", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "first.css", "hall.js", "index.html", "page.js", "people.js", "sound.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|geolocation|fetch\(|\bcoins?\b|\$[A-Z]{3,}|\bbuy\b|\bmint/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs") && h.includes("in your own browser"));
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /try \{ return read\(localStorage/); assert.match(text("page.js"), /prefers-reduced-motion/); assert.ok(h.includes('id="the-sign"') && readFileSync(new URL("../public/free/index.html", import.meta.url), "utf8").includes("/first-day/#the-sign"));
});
