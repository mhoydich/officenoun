import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { came, welcome } from "../public/whats-this-for/rules.js";
import { reminder } from "../public/whats-this-for/days.js";
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8"), build = read("scripts/build.mjs"), set = (name) => JSON.parse(`[${new RegExp(`const ${name} = new Set\\(\\[([\\s\\S]*?)\\]\\)`).exec(build)[1]}]`);

test("it remembers which days you've been, and says so when you come back", () => {
  assert.deepEqual(came(["2027-01-03", "2027-01-02", "2027-01-02", "nope", 4, null]), ["2027-01-02", "2027-01-03"]); assert.deepEqual(came("x"), []); assert.equal(came(Array.from({ length: 900 }, (_, i) => `2${String(i).padStart(3, "0")}-01-01`)).length, 400);
  assert.equal(welcome(0), "There’s a new one tomorrow."); assert.equal(welcome(1), welcome(0)); assert.equal(welcome(2), "You came back. There’s a new one tomorrow."); assert.equal(welcome(3), "That’s three days you’ve been. There’s a new one tomorrow."); assert.match(welcome(31), /^That’s 31 days/); for (let n = 0; n < 40; n++) assert.doesNotMatch(welcome(n), /streak|lost|missed|undefined/);
  assert.match(read("public/whats-this-for/page.js"), /if \(kept\.came\.includes\(t\)\) return;/);
});
test("a page that's counted without the dock is one that never said it wasn't", () => {
  const counted = set("COUNTED"), unseen = new Set(set("UNSEEN")), skip = new Set(set("VISITS_SKIP")), promise = new RegExp(/const PROMISE = \/(.+)\/i;/.exec(build)[1], "i"); assert.equal(new Set(counted).size, counted.length); for (const p of ["thats-one", "privacy", "settle"]) assert.ok(!counted.includes(p), p);
  for (const p of counted) { assert.ok(unseen.has(p) && !skip.has(p), p); const f = `public/${p}/index.html`; if (existsSync(new URL(`../${f}`, import.meta.url))) { const t = read(f).replace(/<[^>]*>/g, " ").replace(/\s+/g, " "); assert.doesNotMatch(t, promise, p); assert.doesNotMatch(t, /we don.t see|we can.t see|isn.t sent|doesn.t send|that.s all we hear|nowhere else/i, `${p} says we don't find out`); } }
});
test("it can ask you again tomorrow, and it stops when there's nothing new", () => {
  const r = reminder(new Date(2027, 0, 3, 12, 45)); assert.match(r, /^BEGIN:VCALENDAR\r\n/); assert.match(r, /DTSTART:20270104T124500\r\nDTEND:20270104T125000\r\n/); assert.match(r, /RRULE:FREQ=DAILY;COUNT=28\r\n/, "the last one's january 31"); assert.match(r, /BEGIN:VALARM[\s\S]*END:VALARM/); for (const l of r.split("\r\n")) assert.ok(l.length < 75, l);
  assert.match(reminder(new Date(2027, 0, 30, 9, 5)), /DTSTART:20270131T090500[\s\S]*COUNT=1\r\n/); assert.match(reminder(new Date(2027, 0, 9, 23, 58)), /DTSTART:20270110T235800\r\nDTEND:20270111T000300/); for (const d of [new Date(2027, 0, 1, 12), new Date(2027, 0, 31, 9), new Date(2027, 4, 1)]) assert.equal(reminder(d), null);
});
test("the link in the calendar has an address of its own, and it's the same page", () => {
  assert.match(reminder(new Date(2027, 0, 3, 12, 45)), /\r\nURL:https:\/\/officenoun\.xyz\/whats-this-for\/again\/#today\r\n/); assert.match(build, /"whats-this-for"\), page = [\s\S]{0,160}"again"[\s\S]{0,200}<base href="\/whats-this-for\/">/); const keep = read("public/privacy/index.html"); assert.match(keep, /has an address of its own, so we can tell when somebody’s come back with it, but not who/); assert.match(keep, /<p class="when">january 1, 2027\./);
  const f = new URL("../dist/whats-this-for/again/index.html", import.meta.url); if (existsSync(f)) { const h = readFileSync(f, "utf8"); assert.match(h, /^<!doctype html>/i); assert.equal(h.match(/<base /g).length, 1); assert.match(h, /noindex/); assert.match(h, /rel="canonical" href="https:\/\/officenoun\.xyz\/whats-this-for\/"/); assert.equal((h.match(/pointcast\.xyz\/visits\.js/g) || []).length, 1); assert.doesNotMatch(h, /office-presence\.js/); }
});
