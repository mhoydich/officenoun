import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { FIRST, LAST, OTHERS, TWICE, ask, coming, guest, nouns, num, today } from "../public/happy-new-year/days.js";
const dir = new URL("../public/happy-new-year/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["days.js", "page.js", "scene.js", "sound.js"].map(text).join("\n"), jan = (d) => ask(num(2027, 1, d));

test("there's an answer for every day of 2027", () => {
  for (let n = FIRST; n <= LAST; n++) { const a = ask(n); assert.match(a.strip, /^(sun|mon|tue|wed|thu|fri|sat) [a-z]{3} \d\d?$/); assert.ok(["y", "x", "n", "m"].includes(a.tone), a.strip); assert.ok(a.word.length > 1 && a.word.split("\n").every((l) => l.length <= 10), `${a.strip} ${a.word}`); assert.match(a.say, /[.!?”]$/, a.strip); assert.ok(a.say.length < 160, `${a.strip} ${a.say.length}`); assert.doesNotMatch(a.say, /WEEKDAY|MONTH|LEFT|undefined|NaN|\u2014/); if (a.tone === "x") assert.equal(a.word, "yes!"); if (a.tone === "n") assert.equal(a.word, "no"); if (n < LAST) assert.match(coming(a), /^(The next one’s|After this it’s|There’s another one on|Tomorrow it’s) .+\.$/, a.strip); }
  assert.equal(LAST - FIRST, 366); assert.equal(today(new Date(2027, 0, 4, 23, 59)), num(2027, 1, 4)); assert.equal(ask(num(2028, 1, 2)).next, null); assert.equal(ask(num(2026, 11, 2)).word, "ask\nsomebody");
});

test("january goes the way january goes", () => {
  assert.equal(jan(4).strip, "mon jan 4"); for (const d of [1, 2, 3, 4, 5, 6, 7, 9, 10]) assert.equal(jan(d).tone, "y", `january ${d}`); for (const d of [12, 13, 14]) assert.equal(jan(d).tone, "x", `january ${d}`); for (const d of [15, 16, 17, 18, 20, 25, 31]) assert.equal(jan(d).tone, "n", `january ${d}`); assert.equal(jan(11).word, "quietly"); assert.equal(jan(19).word, "by email");
  assert.equal(ask(num(2027, 4, 1)).word, "yes"); assert.equal(ask(num(2027, 4, 1)).then, "no"); assert.equal(TWICE.word, "then no"); assert.match(jan(18).say, /Martin Luther King Jr\. Day/); assert.equal(new Date(Date.UTC(2027, 0, 18)).getUTCDay(), 1);
  /* halfway is halfway */ assert.equal(num(2027, 7, 2) - num(2027, 1, 1), 182); assert.equal(num(2028, 1, 1) - num(2027, 7, 3), 182); assert.equal(ask(num(2027, 7, 3)).word, "too early"); assert.equal(2027 - 1751, 276); assert.match(ask(num(2027, 3, 25)).word, /276/);
});

test("the other new years", () => {
  assert.equal(OTHERS.length, 17); for (let i = 1; i < OTHERS.length; i++) assert.ok(OTHERS[i].n > OTHERS[i - 1].n, OTHERS[i].name); for (const o of OTHERS) { const a = ask(o.n); assert.ok(a.tone === "x" || /^January 1$|^2028$|Islamic/.test(o.name), o.name); assert.equal(ask(o.n - 1).next.name, o.name); }
  assert.deepEqual([[2, 6], [2, 7], [3, 20], [9, 12], [10, 2]].map(([m, d]) => ask(num(2027, m, d)).strip), ["sat feb 6", "sun feb 7", "sat mar 20", "sun sep 12", "sat oct 2"]); assert.match(coming(jan(15)), /Lunar New Year, in 22 days/); assert.match(coming(jan(12)), /^Tomorrow it’s Hen Galan/);
});

test("everybody who comes to the desk is somebody", () => {
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const n of nouns()) for (const k of ["body", "head", "glasses"]) assert.ok(src.includes(`"${n[k]}"`), n[k]); for (let n = FIRST; n <= LAST; n++) assert.ok(guest(n).head); assert.equal(guest(num(2027, 2, 6)).head, "goat"); assert.equal(guest(num(2027, 1, 25)).head, "bagpipe");
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "days.js", "hny.css", "index.html", "january.png", "page.js", "scene.js", "sound.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.ok(statSync(new URL("january.png", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "Nobody did.", "scottishdailyexpress.co.uk", "galaxus.ch", "january.png"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
