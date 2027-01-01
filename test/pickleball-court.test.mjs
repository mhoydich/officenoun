import test from "node:test";
import assert from "node:assert/strict";
import { QUESTIONS } from "../public/pickleball/court/questions.js";
import { TO, awards, back, begin, clock, comeBack, finish, join, leave, lineup, over, point, start, table, tally, winner } from "../public/pickleball/court/night.js";
const rng = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647, crew = (n) => start([..."ABCDEFGHIJ"].slice(0, n).map((name) => ({ name, noun: "x" })));
function play(s, r) { const l = lineup(s, r); s = begin(s, l, 0, 0); while (!over(s)) s = point(s, r() < 0.5 ? 0 : 1); const w = winner(s.live.score); return finish(s, { crown: s.live.teams[w][0], right: r() < 0.5, now: 12 * 60e3 }); }

test("everybody gets the same number of games, whatever size the group is", () => {
  for (let n = 4; n <= 10; n++) for (let seed = 1; seed < 12; seed++) { let s = crew(n); const r = rng(seed * 97 + n); for (let i = 0; i < 20; i++) { s = play(s, r); const g = Object.values(tally(s)).map((x) => x.games); assert.ok(Math.max(...g) - Math.min(...g) <= 1, `${n} people, game ${i + 1}: ${g}`); } }
});
test("nobody sits twice running when there's room", () => { for (let n = 5; n <= 8; n++) { let s = crew(n); const r = rng(n); for (let i = 0; i < 16; i++) s = play(s, r); for (let i = 1; i < s.games.length; i++) for (const id of s.games[i].sat) assert.ok(!s.games[i - 1].sat.includes(id), `${n}: ${id} sat games ${i} and ${i + 1}`); } });
test("turning up late doesn't get you five games in a row, and nor does coming back", () => {
  for (let seed = 1; seed < 20; seed++) { let s = crew(6); const r = rng(seed); for (let i = 0; i < 6; i++) s = play(s, r); s = join(s, { name: "Late", noun: "x", side: 2 }); const was = s.games.length; for (let i = 0; i < 7; i++) s = play(s, r); const late = s.games.slice(was).filter((g) => g.teams.flat().includes(6)).length; assert.ok(late >= 3 && late <= 5, `late played ${late} of 7`); assert.ok(s.games[was].teams.flat().includes(6), "but you're on for the next one");
    s = leave(s, 0); for (let i = 0; i < 6; i++) s = play(s, r); assert.ok(s.games.slice(-6).every((g) => !g.teams.flat().includes(0) && !g.sat.includes(0))); s = comeBack(s, 0); const now = s.games.length; for (let i = 0; i < 7; i++) s = play(s, r); const mine = s.games.slice(now).filter((g) => g.teams.flat().includes(0)).length; assert.ok(mine >= 3 && mine <= 5, `came back and played ${mine} of 7`); }
});
test("with four people, you've had every partner after three games", () => { for (let seed = 1; seed < 30; seed++) { let s = crew(4); const r = rng(seed), seen = new Set(); for (let i = 0; i < 3; i++) { s = play(s, r); seen.add(s.games[i].teams.map((t) => [...t].sort().join("")).sort().join("|")); } assert.equal(seen.size, 3); } });
test("two or three people play singles, and one person waits", () => { assert.equal(lineup(crew(2)).teams.flat().length, 2); assert.equal(lineup(crew(3)).sat.length, 1); assert.equal(lineup(crew(1)), null); });
test("a left and a right get put together, and stand on the right sides", () => { const s = start([{ name: "a", side: 0 }, { name: "b", side: 0 }, { name: "c", side: 1 }, { name: "d", side: 1 }]); for (let i = 1; i < 20; i++) for (const t of lineup(s, rng(i)).teams) { assert.ok(t[0] < 2 && t[1] > 1, String(t)); } });
test("it's to eleven, and you have to win by two", () => { let s = begin(crew(4), lineup(crew(4), rng(3)), 0); for (let i = 0; i < 10; i++) s = point(point(s, 0), 1); assert.deepEqual(s.live.score, [10, 10]); s = point(s, 0); assert.ok(!over(s)); s = back(s); assert.deepEqual(s.live.score, [10, 10]); s = point(point(s, 1), 1); assert.ok(over(s)); assert.equal(winner(s.live.score), 1); assert.deepEqual(point(s, 0).live.score, [10, 12], "no more points after that"); assert.equal(TO, 11); });
test("you can't crown yourself", () => { let s = begin(crew(4), lineup(crew(4), rng(3)), 0); for (let i = 0; i < 11; i++) s = point(s, 1); assert.throws(() => finish(s, { crown: s.live.teams[0][0] }), /won/); const done = finish(s, { crown: s.live.teams[1][1] }); assert.equal(done.crown, s.live.teams[1][1]); assert.equal(tally(done)[done.crown].crowns, 1); assert.throws(() => finish(begin(crew(4), lineup(crew(4)), 0)), /win/); });
test("the clock says about how many games are left", () => { let s = { ...crew(4), end: 60 * 60e3 }; assert.equal(clock(s, 0).games, 4); s = play(s, rng(4)); assert.equal(clock(s, 32 * 60e3).games, 2); assert.equal(clock(s, 70 * 60e3).games, 0); assert.equal(clock(crew(4), 0).left, null); });
test("everybody goes home with something, and it's only ever one thing", () => { for (let n = 2; n <= 9; n++) { let s = crew(n); const r = rng(n * 5); for (let i = 0; i < 9; i++) s = play(s, r); const a = awards(s); assert.equal(a.length, n); assert.equal(new Set(a.map((x) => x.id)).size, n); assert.ok(a.every((x) => x.title && x.why)); assert.equal(a[0].title, "Wears the crown home"); assert.equal(table(s)[0].id, a[0].id); } assert.deepEqual(awards(crew(4)), []); });
test("every question with an answer says which rule it's from", () => { assert.ok(QUESTIONS.length >= 24); for (const [q, a, rule] of QUESTIONS) { assert.match(q, /\?$/); assert.ok(q.length < 112, q); if (a) { assert.match(rule, /^\d{1,2}\.[A-Z](\.\d){0,2}$/, q); assert.ok(a.length < 90, a); } else assert.equal(rule, undefined); } assert.ok(QUESTIONS.filter((q) => !q[1]).length >= 8); });

import { existsSync, readFileSync } from "node:fs";
const at = (f) => new URL(`../public/pickleball/${f}`, import.meta.url), text = (f) => readFileSync(at(f), "utf8");
test("the court page is plain and safe, and there's nothing for sale on it", () => {
  const html = text("court/index.html"), js = ["court/court.js", "court/night.js", "court/questions.js", "sw.js"].map(text).join("\n"); assert.doesNotMatch(html + js, /\u2014|style="|onclick|innerHTML/); assert.doesNotMatch(html, /<script>/); assert.doesNotMatch(html + js, /\$[A-Z]{3,}|pump|\bbuy\b|\bprice\b|solana/i);
  assert.ok(html.includes("The names and the scores stay on this phone.")); assert.equal((js.match(/method: ?"POST"/g) ?? []).length, 0, "the court never posts anything"); for (const id of js.match(/\$\("([a-z\d]+)"\)/g).map((m) => m.slice(3, -2))) assert.ok(html.includes(`id="${id}"`), id);
});
test("it can go on a home screen, and opens without a signal", () => {
  const m = JSON.parse(text("app.webmanifest")); assert.equal(m.display, "standalone"); assert.ok(m.icons.some((i) => i.purpose === "maskable")); for (const i of m.icons) { const b = readFileSync(at(i.src)); assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes, i.src); }
  for (const f of text("sw.js").match(/KEEP = \[(.*?)\.\.\.Array/s)[1].match(/"([^"]+)"/g).map((s) => s.slice(1, -1))) { const u = f.startsWith("/") ? new URL(`../public${f}`, import.meta.url) : at(f); assert.ok(existsSync(u), f); }
  for (const f of ["index.html", "court/index.html"]) assert.match(text(f), /rel="manifest"/);
});
