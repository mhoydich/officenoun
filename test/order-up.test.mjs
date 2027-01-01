import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { MAX, MIN, THINGS, clock, fit, gap, list, next, plan, state } from "../public/order-up/plan.js";
const dir = new URL("../public/order-up/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "plan.js", "scene.js", "sound.js"].map(text).join("\n");

test("for a toast at midnight, the bread goes in at 11:58", () => {
  const ready = next(new Date(2026, 11, 31, 16, 40), "00:00"); assert.equal(+ready, +new Date(2027, 0, 1)); const p = plan(THINGS, ready);
  assert.deepEqual(p.map((t) => `${clock(t.start)} ${t.name}`), ["11:12 a load of laundry", "11:45 a frozen pizza", "11:53 a soft egg", "11:57 popcorn", "11:58 toast"]);
  assert.equal(list(p, ready).split("\n").length, 7); assert.ok(list(p, ready).startsWith("Ready at 12:00:\n11:12 a load of laundry\n") && list(p, ready).endsWith("officenoun.xyz/order-up"));
  /* dinner works too, and so does something that takes all day */ const din = next(new Date(2027, 0, 4, 16, 0), "19:00"); assert.equal(clock(plan([{ id: "a", on: true, minutes: 135 }], din)[0].start), "4:45"); assert.deepEqual(plan(THINGS.map((t) => ({ ...t, on: false })), din), []);
});

test("it's always the next one, and it gets a minute to say so", () => {
  const at = (...a) => next(new Date(...a), "00:00"); assert.equal(+at(2026, 11, 31, 23, 59, 59), +new Date(2027, 0, 1)); assert.equal(+at(2027, 0, 1, 0, 0, 0), +new Date(2027, 0, 1)); assert.equal(+at(2027, 0, 1, 0, 0, 59), +new Date(2027, 0, 1)); assert.equal(+at(2027, 0, 1, 0, 1, 0), +new Date(2027, 0, 2));
  assert.equal(+next(new Date(2027, 0, 4, 18, 59), "19:00"), +new Date(2027, 0, 4, 19)); assert.equal(+next(new Date(2027, 0, 4, 19, 1), "19:00"), +new Date(2027, 0, 5, 19)); assert.equal(+next(new Date(2026, 11, 31, 20, 0), "19:00"), +new Date(2027, 0, 1, 19));
});

test("where everybody's got to, and how long that is in words", () => {
  const ready = new Date(2027, 0, 1), t = { start: new Date(2026, 11, 31, 23, 58) }; assert.equal(state(t, new Date(2026, 11, 31, 23, 57, 59), ready), "wait"); assert.equal(state(t, new Date(2026, 11, 31, 23, 58), ready), "in"); assert.equal(state(t, ready, ready), "ready");
  assert.equal(gap(0), "0 seconds"); assert.equal(gap(1000), "1 second"); assert.equal(gap(90000), "90 seconds"); assert.equal(gap(120000), "2 minutes"); assert.equal(gap(3600000), "1 hour"); assert.equal(gap(3660000), "1 hour 1 minute"); assert.equal(gap(7 * 3600000 + 8 * 60000), "7 hours 8 minutes"); assert.equal(fit(0), MIN); assert.equal(fit(99999), MAX); assert.equal(fit("x"), MIN); assert.equal(fit(3.4), 3);
  assert.equal(new Set(THINGS.map((q) => q.id)).size, THINGS.length); for (const q of THINGS) assert.ok(q.minutes >= MIN && q.minutes <= MAX && ["put in", "have", "make"].includes(q.verb), q.id);
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "index.html", "order-up.css", "page.js", "plan.js", "scene.js", "sound.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 4e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "Somebody still has to look in the oven.", "The minutes are a guess.", "it doesn’t save anything"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); for (const [, id] of h.matchAll(/<label for="(\w+)"/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
