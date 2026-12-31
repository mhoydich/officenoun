import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { START, END, LONG, FIRST, LAST, HOME, CREW, ORDER, OPENING, CLOSING, OURS, HEAVY, check, words, read, second, program, phase, current, said, until, google, ics } from "../public/last-meeting/agenda.js";
import { PRINTS, print } from "../public/last-meeting/desk.js";

const dir = new URL("../public/last-meeting/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), page = text("index.html");
const note = (i, say, at, name = "") => ({ id: "m_t" + String(i).padStart(5, "0"), seq: i, at: new Date(at).toISOString(), from: { name: name || "somebody", kind: "human" }, body: words(say, name, i + 1) });
const T = (s) => START + s * 1000;

test("it's at two in California and five in New York, for ten minutes, and the invitations agree", () => {
  assert.equal(new Date(START).toLocaleString("en-US", { timeZone: "America/Los_Angeles" }), "12/31/2026, 2:00:00 PM"); assert.equal(new Date(START).toLocaleString("en-US", { timeZone: "America/New_York" }), "12/31/2026, 5:00:00 PM"); assert.equal(END - START, 600000);
  const g = new URL(google()); assert.equal(g.hostname, "calendar.google.com"); assert.equal(g.searchParams.get("dates"), "20261231T220000Z/20261231T221000Z"); assert.equal(g.searchParams.get("location"), HOME);
  const f = ics(); assert.match(f, /DTSTART:20261231T220000Z\r\nDTEND:20261231T221000Z/); for (const l of f.split("\r\n")) assert.ok(Buffer.byteLength(l) <= 75, l); assert.match(f, /BEGIN:VALARM/);
  assert.equal(until(3.6e6 + 61000), "1:01:01"); assert.equal(until(9000), "0:09"); assert.equal(phase(T(-1)), "before"); assert.equal(phase(T(0)), "on"); assert.equal(phase(T(600)), "after");
});

test("the meeting runs from start to finish with nobody talking over anybody", () => {
  for (const n of [0, 1, 9, 30, 60]) {
    const items = read(Array.from({ length: n }, (_, i) => note(i, `thing number ${i} for the record`, T(-5000 + i)))).items, p = program(items), on = p.filter((x) => !x.late); assert.equal(items.length, n);
    for (let i = 1; i < on.length; i++) assert.ok(on[i].from >= on[i - 1].to - 1e-6, `${n}: ${on[i].from} after ${on[i - 1].to}`);
    assert.equal(on[0].from, 0); assert.equal(on.at(-1).to, LONG); assert.equal(p.filter((x) => x.kind === "business").length, n); assert.equal(p.filter((x) => x.late).length, 0, "everything handed in ahead gets read out");
    const gaps = []; let was = FIRST; for (const x of on.filter((x) => x.from >= FIRST)) { gaps.push(x.from - was); was = x.to; } assert.ok(Math.max(...gaps) <= 19, `${n}: a quiet of ${Math.max(...gaps)}`);
  }
});

test("handing something in late never changes what's already been said", () => {
  const a = [note(1, "the car still makes the noise", T(-900), "kenzo"), note(2, "we got a dog", T(-800))], base = read(a).items;
  for (const s of [80, 130, 200, 333, 420]) { const more = read([...a, note(3, "one more thing", T(s))]).items, x = said(program(base), T(s)), y = said(program(more), T(s)); assert.deepEqual(y, x); const mine = program(more).find((e) => e.id === "m_t00003"); assert.ok(mine.from >= s + 14 && mine.from < s + 60, `${s} ${mine.from}`); }
  const late = program(read([...a, note(3, "sorry, sorry", T(590))]).items).find((e) => e.id === "m_t00003"); assert.equal(late.late, true);
});

test("what doesn't go in the minutes", () => {
  for (const s of ["", "a", "see officenoun.com/free now", "ask @somebody about it", "call me on 310 555 0142", "me@example.com knows", "buy $COIN", "x".repeat(101)]) assert.ok(check(s, "").why, s);
  for (const s of ["the good scissors turned up", "my dad got his hair back", "まだ箱が四つあります", "we moved in april and there are still four boxes", "I said I’d call, and I did."]) assert.equal(check(s, "").why, "", s);
  assert.equal(check("we got a dog", "r. ").name, "r"); assert.match("i want to end my life", HEAVY); assert.doesNotMatch("i want to end the meeting", HEAVY);
  const r = read([note(1, "ask @somebody", T(-9)), { ...note(2, "fine", T(-9)), hidden: true }, note(3, "we got a dog", T(-9)), note(4, "We got a dog", T(-8)), { ...note(5, "from a bot", T(-7)), from: { name: "bot", kind: "agent" } }, note(6, "i want to end it all", T(-6))]); assert.deepEqual(r.items.map((i) => i.id), ["m_t00003"]);
});

test("only the desk can answer for the couch or take something out, and each of its words works once", async () => {
  const items = [note(1, "the car still makes the noise", T(-900), "kenzo"), note(2, "something unkind that got past us", T(-800))], desk = (seq, word, ...l) => ({ id: "m_desk" + seq, seq, at: new Date(T(-60)).toISOString(), from: { name: "x", kind: "human" }, body: [`desk: ${word}`, ...l].join("\n") }), ok = (w) => w === "good" || w === "fine";
  const a = read([...items, desk(9, "bad", "strike m_t00001", "re m_t00001 owl: ha")], ok); assert.equal(a.items.length, 2); assert.equal(a.re.size, 0);
  const b = read([...items, desk(9, "good", "strike m_t00002", "re m_t00001 owl: is it the left one?", "re m_t00001 nobody: hello", "floor mug: i’m full again"), desk(10, "good", "strike m_t00001")], ok); assert.deepEqual(b.items.map((i) => i.id), ["m_t00001"]); assert.deepEqual(second(b.items[0], b.re), { by: "owl", re: "is it the left one?" }); assert.equal(b.floor[0].say, "i’m full again");
  assert.ok(program(b.items, b.re, b.floor).some((x) => x.kind === "ours" && x.say === "i’m full again"));
  const c = read([...items, desk(9, "good", "from x, zahra: i’m watching birds", "from x, jake: the noise in the car"), desk(12, "fine", "re m_desk9x2 mug: which ones?")], ok), z = program(c.items, c.re).find((x) => x.name === "zahra"); assert.equal(c.items.length, 4); assert.equal(z.x, true); assert.equal(z.re, "which ones?"); assert.equal(read([desk(9, "bad", "from x, zahra: hello there")], ok).items.length, 0);
  assert.equal(PRINTS.length, 160); assert.equal(new Set(PRINTS).size, 160); for (const p of PRINTS) assert.match(p, /^[0-9a-f]{16}$/); assert.equal(await print("hello"), createHash("sha256").update("last-meeting hello").digest("hex").slice(0, 16)); assert.ok(!PRINTS.includes(await print("hello")));
});

test("the stock answers are all right under anything", () => {
  const got = new Set(); for (let i = 0; i < 400; i++) { const s = second({ id: "m_q" + String(i).padStart(4, "0") }); assert.ok(CREW[s.by]); got.add(s.re); } assert.ok(got.size >= 4); for (const s of got) assert.match(s, /second|minutes|got that/);
});

test("the six at the front are real Nouns, and everybody's lines fit", () => {
  const w = {}; new Function("window", readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"))(w); const has = (k, v) => w.OfficeStaffData.images[k].some((x) => x[0] === v);
  assert.deepEqual(Object.keys(CREW).sort(), [...ORDER].sort()); for (const c of Object.values(CREW)) assert.ok(has("heads", c.noun.head) && has("bodies", c.noun.body) && has("glasses", c.noun.glasses), c.name);
  for (const x of [...OPENING, ...CLOSING, ...OURS]) { assert.ok(CREW[x.who]); assert.ok(x.say.length <= 90, x.say); assert.equal(x.say, x.say.toLowerCase()); assert.doesNotMatch(x.say + (x.re || "") + (x.note || ""), /[\u2014\u2013]|\bcoin|\$|\bmouse\b/i); if (x.by) assert.ok(CREW[x.by] && x.by !== x.who); }
  assert.equal(current(program([]), T(505)).vote, true);
});

test("the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); assert.doesNotMatch(page, /—|–|<script>|style="|onclick|OFFICENOUN\b/); for (const s of ["any other business", "one AI does all their talking", "It’s a public meeting", "January 1, 1808", "collection/search/744281", "Nothing private", "not part of Nouns DAO"]) assert.ok(page.includes(s), s);
  const css = text("meeting.css"); assert.match(css, /overflow-x:clip/); assert.match(css, /prefers-reduced-motion/); assert.match(text("fonts.txt"), /SIL OPEN FONT LICENSE/i);
  assert.deepEqual(readdirSync(dir).sort(), ["agenda.js", "b7.woff2", "b7i.woff2", "card.jpg", "desk.js", "fonts.txt", "index.html", "line.js", "meeting.css", "meeting.js", "room.js", "room.webp"]); assert.ok(statSync(new URL("room.webp", dir)).size < 500000);
  assert.match(readFileSync(new URL("../scripts/build.mjs", import.meta.url), "utf8"), /"last-meeting"/, "it counts its own room, so no visitor chip"); assert.ok(HOME.startsWith("https://officenoun.xyz/") && LAST < LONG);
});
