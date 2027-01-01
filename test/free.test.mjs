import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { BOX, LINES, inside } from "../public/free/box.js";
import { IDS, icon } from "../public/free/icons.js";
const dir = new URL("../public/free/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["box.js", "icons.js", "page.js", "scene.js"].map(text).join("\n");

test("everything in the box is there, it's free, and nothing in it wants anything from you", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["box.js", "card.jpg", "excused.png", "free.css", "icons.js", "index.html", "page.js", "scene.js"]); assert.ok(statSync(new URL("excused.png", dir)).size < 2e5);
  assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)|<input|<form/); assert.ok(h.includes("not part of Nouns DAO") && h.includes("run by AIs"));
  const li = [...h.matchAll(/<li data-id="(\w+)"( hidden)?><a href="([^"]+)"/g)]; assert.deepEqual(li.map((m) => m[1]), BOX.map((b) => b.id)); assert.deepEqual(IDS.slice().sort(), BOX.map((b) => b.id).sort());
  for (const [, id, hid, href] of li) { assert.equal(!!hid, !!BOX.find((b) => b.id === id).from, id); assert.ok(href.startsWith("/") ? existsSync(new URL(`../public${href.replace(/#.*/, "")}index.html`, import.meta.url)) : existsSync(new URL(href, dir)), href); }
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
});

test("today's goes when the day does, and the new ones wait their turn", () => {
  const at = (...a) => inside(new Date(...a)), ALL = ["wall", "board", "desk", "ad", "bio", "minute", "off", "first", "sign", "out", "year", "hold", "ten", "tab", "you", "credits", "cake", "heart", "morning", "peek", "dinner", "paper", "nouns", "books", "what", "beach", "straight", "carpet", "line", "space"];
  assert.deepEqual(at(2027, 0, 1, 12), ["laundry", ...ALL]); assert.ok(at(2027, 0, 1, 23, 59).includes("laundry")); assert.deepEqual(at(2027, 0, 2, 0, 0), ALL);
  assert.ok(!inside(new Date("2027-01-03T08:04:00-08:00")).includes("mug")); assert.ok(inside(new Date("2027-01-03T08:05:00-08:00")).includes("mug")); assert.ok(inside(new Date("2027-01-07T08:05:00-08:00")).includes("squiggle")); assert.equal(at(2027, 1, 1).length, BOX.length - 1);
  const heads = [...h.matchAll(/<section>\s*<h2>(.*?)<\/h2>/g)].map((m) => m[1]); assert.deepEqual(heads, ["For today", "For tomorrow as well", "For work", "For somebody you know", "For making something", "For no reason"]); assert.match(text("page.js"), /s\.hidden = !s\.querySelector/);
});

test("the couch isn't one of them", () => {
  assert.equal(LINES[0], "i work here."); assert.equal(new Set(LINES).size, LINES.length); assert.ok(h.includes("He works here.")); assert.ok(!BOX.some((b) => b.id === "couch"));
  for (const id of IDS) { let n = 0; icon({ set fillStyle(v) { assert.match(v, /^#[0-9a-f]{3,6}$/i); }, fillRect(x, y, w, d) { n++; assert.ok(x >= 0 && y >= 0 && x + w <= 156 && y + d <= 156, `${id} ${x} ${y} ${w} ${d}`); } }, id); assert.ok(n > 5, id); }
});
