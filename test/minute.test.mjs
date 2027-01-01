import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { CHAT, COMES, CREW, HELLO, LATE, LONG, QUESTIONS, WAITS, another, back, clean, hashOf, mark, mmss, phase, read } from "../public/minute/say.js";
const dir = new URL("../public/minute/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "say.js", "room.js", "sound.js"].map(text).join("\n");

test("the meeting's in the link, and it's the same meeting for everybody who opens it", () => {
  const m = { at: 1799082000000, mins: 30, about: "budget, again" }; assert.deepEqual(read(hashOf(m)), m); assert.deepEqual(read(hashOf({ ...m, about: "" })), { ...m, about: "" }); for (const bad of ["", "#", "#at=5&for=30", "#at=1799082000000", "#at=1799082000000&for=31", "#at=x&for=30", "#at=9e99&for=30", null]) assert.equal(read(bad), null, String(bad));
  assert.equal(read("#at=1799082000000&for=30&about=%3Cimg%20src%3Dx%3E").about, "img srcx"); assert.equal(clean("x".repeat(80)).length, 34); assert.equal(clean(undefined), "");
});

test("it waits, it starts, it runs over, and if you finish early you get the rest back", () => {
  const at = 1799082000000, m = { at, mins: 30 }; assert.deepEqual(phase(m, at - 61000), { part: "wait", left: 61 }); assert.equal(phase(m, at).part, "on"); assert.equal(phase(m, at + 30 * 6e4).part, "on"); assert.deepEqual(phase(m, at + 30 * 6e4 + 192000), { part: "over", by: 192 }); assert.deepEqual(phase(m, at, at + 18 * 6e4), { part: "done", back: 12 }); assert.deepEqual(phase(m, at, at + 40 * 6e4), { part: "done", back: 0 });
  assert.equal(mmss(118), "1:58"); assert.equal(mmss(5), "0:05"); assert.equal(back(12), "You’ve all got 12 minutes back."); assert.equal(back(1), "You’ve all got a minute back."); assert.match(back(0), /^Right on time/);
  const late = another({ at, mins: 30, about: "budget" }, at + 20000); assert.deepEqual(late, { at: at + 80000, mins: 30, about: "budget" }); assert.deepEqual(read(hashOf(late)), late); assert.equal(phase(late, at + 20000).left, 60); assert.ok(LATE <= 300);
  const d = (h, mi, s = 0) => +new Date(2027, 0, 4, h, mi, s); assert.equal(mark(d(9, 56)), d(10, 0)); assert.equal(mark(d(9, 28)), d(9, 30)); assert.equal(mark(d(9, 31)), null, "half an hour's not a minute"); assert.equal(mark(d(9, 59, 50)), null, "and ten seconds isn't either");
});

test("four of ours, in order, and something better to talk about", () => {
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const c of CREW) for (const k of ["body", "head", "glasses"]) assert.ok(src.includes(`"${c.look[k]}"`), c.look[k]); assert.equal(CREW.length, COMES.length); assert.equal(CREW.length, HELLO.length); for (let i = 1; i < COMES.length; i++) assert.ok(COMES[i] > COMES[i - 1] && COMES[i] < 1);
  assert.ok(QUESTIONS.length >= 24); assert.equal(new Set(QUESTIONS).size, QUESTIONS.length); for (const q of QUESTIONS) { assert.match(q, /[?.]$/); assert.ok(q.length <= 60, q); } for (const [who, w] of CHAT) { assert.ok(who < CREW.length); assert.ok(w.length <= 36, w); } for (const w of WAITS) assert.ok(w <= 5); assert.ok(LONG.includes(30));
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "minute.css", "page.js", "room.js", "say.js", "sound.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "We don’t see them, and nothing’s saved", 'for="about"', "You can leave it"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
