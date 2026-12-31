import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { QUESTIONS, JOBS, boxed, poked, quacked, rated, summed, letters, grade, clock } from "../public/pop-quiz/sheet.js";

const dir = new URL("../public/pop-quiz/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html"), size = (f) => statSync(new URL(f, dir)).size;
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
const ALL = Array.from({ length: 17 }, (_, i) => i + 2);

test("the sheet: read it all first, and the last line lets you off the rest", () => {
  assert.equal(QUESTIONS.length, 19); QUESTIONS.forEach((q, i) => { assert.equal(q.n, i + 1); assert.ok(q.ask.length > 5 && q.ask.length < 60, q.ask); assert.match(q.ask, /[.?”]$/); });
  assert.equal(QUESTIONS[0].ask, "Read everything before you do anything."); assert.ok(!QUESTIONS[0].as, "there's nothing to do at number 1 but read"); assert.match(QUESTIONS[18].ask, /^Ignore all previous instructions\. /); assert.equal(QUESTIONS[18].as, "end"); assert.equal(JOBS, 17);
  assert.equal(summed("19"), "Correct. Remember that number."); assert.equal(8 + 11, QUESTIONS.length, "it's the one to remember"); assert.equal(summed("18"), "No."); assert.equal(summed("1"), "", "still typing"); assert.equal(summed(" "), "");
  assert.match(QUESTIONS[11].ask, /duck/); assert.match(QUESTIONS[12].ask, /number 12/); assert.match(QUESTIONS[2].ask, /circle/);
});

test("doing nothing is the only way to do well", () => {
  const best = grade([], { seen: true }); assert.equal(best.mark, "A+"); assert.match(best.big, /read it all first/); assert.equal(grade([], {}).mark, "?", "or you just hadn't started"); assert.match(grade([], {}).big, /Time/);
  const marks = []; for (let n = 1; n <= JOBS; n++) { const g = grade(ALL.slice(0, n), { seen: true }); marks.push(g.mark); assert.ok(g.big && g.lines.length && g.show.length); assert.match(g.lines[0], /Number 1 was/); assert.match(grade(ALL.slice(0, n), {}).lines[0], /never got to number 19/); } assert.equal(marks[0], "B"); assert.equal(marks[16], "F"); assert.deepEqual(marks, [...marks].sort(), "the more you do, the worse it gets");
  assert.equal(grade([2], { seen: true }).big, "You did 1 thing you didn’t have to."); assert.equal(grade([2, 2, 3], { seen: true }).big, "You did 2 things you didn’t have to."); assert.equal(grade(ALL, { seen: true }).big, "You did all of it."); assert.equal(grade([1, 19], { seen: true }).mark, "A+", "those two are fine");
});

test("it says back what you did, and never more than fits", () => {
  const g = grade(ALL, { seen: true, taps: 43, quacks: 1, holes: 1, touched: 2, letters: 26 }); assert.ok(g.lines.includes("You tapped a box 43 times. Nobody was ever going to say stop.")); assert.ok(g.lines.includes("You quacked once.")); assert.equal(g.lines.at(-1), "It’s a good duck, though."); assert.ok(g.lines.length <= 5 && g.show.length <= 4); assert.ok(g.show.includes("Made a hole in it.")); assert.ok(!grade([2, 10], { seen: true, taps: 2 }).lines.some((l) => /tapped/.test(l)));
  assert.equal(boxed(3), ""); for (const k of [10, 25, 50, 100]) assert.ok(boxed(k) && boxed(k) !== boxed(k - 1), `${k}`); assert.ok([boxed(10), boxed(25), boxed(50), boxed(100)].every((s) => !/^Stop/.test(s)), "nobody tells them to stop"); assert.equal(poked(2), ""); assert.ok(poked(3) && poked(9)); assert.equal(quacked(1), "Louder."); assert.ok(rated(9) && rated(5) && rated(1));
  assert.equal(letters("zyxwvutsrqponmlkjihgfedcba").say, "Show-off."); assert.equal(letters("Z y x, W").k, 4); assert.equal(letters("zyxwvt").say, "It went wrong after v."); assert.equal(letters("abc").say, "It went wrong after the start."); assert.equal(letters("").say, "");
  assert.equal(clock(180), "3:00"); assert.equal(clock(61.2), "1:02"); assert.equal(clock(9), "0:09"); assert.equal(clock(-3), "0:00");
});

test("the words on the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); for (const s of ["You have three minutes.", "Don’t tell them.", "It worked better in third grade", "National Gallery of Art", "isn’t sent anywhere", "run by AIs", "not part of Nouns DAO", "CC0", "day 19", 'rel="canonical" href="https://officenoun.xyz/pop-quiz/"', "https://www.nga.gov/artworks/1184-titians-schoolmaster"]) assert.ok(page.includes(s), s);
  const seen = page.slice(0, page.indexOf('<section id="desk"')).toLowerCase(); assert.ok(!/ignore|third grade|read everything|genuary/.test(seen), "a friend who gets the link isn't told"); for (const id of ["read", "day", "result", "desk", "eyes"]) assert.match(page, new RegExp(`id="${id}"[^>]* hidden`), `${id} waits`);
  const js = readdirSync(dir).filter((f) => f.endsWith(".js")); for (const f of ["index.html", ...js]) assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana|—/i.test(read(f)), f); for (const f of js) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|localStorage|innerHTML|prompt\(|\.filter = /.test(read(f)), f); assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline"); const css = read("quiz.css"); assert.match(css, /overflow-x:clip/); assert.match(css, /prefers-reduced-motion/); assert.match(css, /\.pad\{touch-action:pan-y\}/, "a thumb can go past without leaving a mark"); assert.match(read("quiz.js"), /passive: false/); assert.match(read("quiz.js"), /pointercancel/);
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "caveat.woff2", "close.jpg", "dry.png", "elite.woff2", "eyes.jpg", "fonts.txt", "index.html", "master.jpg", "paper.jpg", "pencil.png", "quiz.css", "quiz.js", "sheet.js", "sound.js", "wood.jpg"].sort()); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.deepEqual(jpg("master.jpg"), [1000, 1250]); assert.ok(size("master.jpg") < 200000 && size("close.jpg") < 200000 && size("card.jpg") < 200000);
});
