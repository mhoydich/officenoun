import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { DAY, aside, clock, headline, minOf, nowIs, sky } from "../public/monday/day.js";
const dir = new URL("../public/monday/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "day.js", "room.js"].map(text).join("\n"), at = (d, h2, m = 0) => new Date(2027, 0, d, h2, m);

test("there's something for every hour of it, and every page is really there", () => {
  for (let i = 1; i < DAY.length; i++) assert.ok(DAY[i].at > DAY[i - 1].at); assert.equal(new Set(DAY.map((x) => x.href)).size, DAY.length); for (const x of DAY) { assert.match(x.href, /^\/[a-z/-]+\/$/); assert.ok(existsSync(new URL(`../public${x.href}index.html`, import.meta.url)), x.href); assert.ok(x.title.length <= 34, x.title); assert.ok(x.line.length <= 58, x.line); assert.ok(x.says.length <= 14, x.says); }
  /* none of them has a coin on it, because this page hasn't */ for (const x of DAY) assert.doesNotMatch(readFileSync(new URL(`../public${x.href}index.html`, import.meta.url), "utf8"), /\$[A-Z]{4,}|pump\.fun|dexscreener/i, x.href);
});

test("it knows what time it is, and it knows it isn't always Monday", () => {
  assert.equal(DAY[nowIs(8 * 60 + 57)].href, "/minute/"); assert.equal(DAY[nowIs(9 * 60)].href, "/volunteer/"); assert.equal(DAY[nowIs(23 * 60)].href, "/lamp/"); assert.equal(DAY[nowIs(120)].href, "/lamp/", "two in the morning's still last night"); assert.equal(DAY[nowIs(7 * 60)].href, "/gm/");
  assert.equal(headline(at(4, 9, 4)), "It’s 9:04 on a Monday."); assert.equal(headline(at(5, 14, 30)), "It’s 2:30 on a Tuesday."); assert.equal(aside(at(4, 9)), "Here’s what you need."); assert.match(aside(at(2, 9)), /Come back on Monday/); assert.match(aside(at(3, 9)), /till tomorrow/); assert.equal(clock(0), "12:00"); assert.equal(clock(725), "12:05"); assert.equal(minOf(at(4, 13, 30)), 810);
  assert.deepEqual([120, 400, 600, 1060, 1300].map(sky), ["night", "dawn", "day", "dusk", "night"]);
});

test("the page", () => {
  const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const x of DAY) for (const k of ["body", "head", "glasses"]) assert.ok(src.includes(`"${x.look[k]}"`), x.look[k]); assert.ok(!DAY.some((x) => x.look.head === "lightbulb"), "that one isn't a head");
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "day.js", "index.html", "monday.css", "page.js", "room.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "They’re all free"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/);
});
