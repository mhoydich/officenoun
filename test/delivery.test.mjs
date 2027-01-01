import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { count, headline, line, ofYear, reminder, says, share, status, until } from "../public/delivery/days.js";
const dir = new URL("../public/delivery/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "days.js", "doorstep.js"].map(text).join("\n");

test("they all turn up, one a day, and none of them twice", () => {
  for (const y of [2027, 2028]) { const seen = new Set(); for (let d = new Date(y, 0, 1, 23, 59); d.getFullYear() === y; d = new Date(y, d.getMonth(), d.getDate() + 1, d.getDate() % 2 ? 0 : 23, d.getDate() % 2 ? 0 : 59)) { const s = status(d); assert.equal(s.year, y); assert.equal(s.got + s.left, ofYear(y)); assert.equal(s.got, seen.size + 1, d.toString()); seen.add(s.got); assert.ok(line(d).length > 10 && headline(s) && says(s, d.getHours()).length <= 11); } assert.equal(seen.size, ofYear(y)); }
  assert.equal(ofYear(2027), 365); assert.equal(ofYear(2028), 366); assert.equal(ofYear(2100), 365);
});

test("before, first, last", () => {
  const eve = status(new Date(2026, 11, 31, 22)); assert.deepEqual(eve, { year: 2027, all: 365, got: 0, left: 365 }); assert.equal(headline(eve), "Your 2027 is out for delivery"); assert.match(count(eve), /^0 of 365 delivered/); assert.equal(until(new Date(2026, 11, 31, 22, 40)), "1 hour and 20 minutes"); assert.equal(until(new Date(2026, 11, 31, 23, 59, 30)), "1 minute"); assert.equal(until(new Date(2027, 0, 1, 23, 0)), "1 hour");
  const one = status(new Date(2027, 0, 1, 0, 0, 0)); assert.equal(headline(one), "Day 1 of your 2027 is here"); assert.equal(count(one), "1 of 365 delivered. 364 on the truck."); assert.match(share(one), /^day 1 of my 2027 got here\. 364 still on the truck/);
  const last = status(new Date(2027, 11, 31, 23)); assert.equal(last.left, 0); assert.match(count(last), /The truck’s empty/); assert.match(line(new Date(2027, 11, 31, 23)), /last one/); for (let i = 0; i < 365; i++) { const d = new Date(2027, 0, 1 + i, 9), t = line(d), n = /a (Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\b/i.exec(t); if (n) assert.ok(["Sun", "Mon", "Tues", "Wednes", "Thurs", "Fri", "Satur"][d.getDay()].startsWith(n[1].slice(0, 3)), `${d}: ${t}`); }
});

test("52 Mondays, and a review when you've had all of it", () => {
  let m = 0; for (let i = 0; i < 365; i++) if (new Date(2027, 0, 1 + i, 12).getDay() === 1) m++; assert.equal(m, 52); const r = reminder(new Date(Date.UTC(2027, 0, 1, 18, 5)), 2027); for (const s of ["DTSTART;VALUE=DATE:20271231", "DTEND;VALUE=DATE:20280101", "SUMMARY:Review 2027"]) assert.ok(r.includes(s + "\r\n"), s); for (const l of r.split("\r\n")) assert.ok(l.length <= 75, l);
});

test("the truck's got exactly as many boxes on it as there are days left", () => {
  const src = text("doorstep.js"), packed = new Function(`${/export const packed = .*;/.exec(src)[0].replace("export const packed =", "return")}`)(); for (const n of [365, 364, 200, 26, 1, 0]) { const b = packed(n); assert.equal(b.length, n); assert.equal(new Set(b.map(String)).size, n); assert.ok(b.every(([x, y]) => x < 26 && y <= 14)); } assert.match(src, /of packed\(left\)/);
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "days.js", "delivery.css", "doorstep.js", "index.html", "page.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1); assert.equal(h.match(/<details>/g).length, 6); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "You can count them"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/); const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const k of ["darkbrown", "mailbox", "square yellow saturated"]) assert.ok(src.includes(`"${k}"`), k);
});
