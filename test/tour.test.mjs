import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { FLOORS, next, age, lit, moon } from "../public/tour/tour.js";
import { SAID } from "../public/tour/lines.js";
import { RIDERS } from "../public/tour/riders.js";
const at = (p) => new URL("../public/" + p, import.meta.url), read = (p) => readFileSync(at(p), "utf8"), page = read("tour/index.html"), rooms = [...page.matchAll(/<section class="floor" id="([^"]+)" data-f="([^"]+)">(.*?)<\/section>/gs)];
test("every floor's there, the roof's on top, and every room has a page behind the door", () => {
  assert.deepEqual(rooms.map((r) => r[2]).reverse(), FLOORS); assert.equal(FLOORS.length, 15);
  for (const [, id, f, body] of rooms) { const to = body.match(/<a href="\/([^"]+)"/)[1]; assert.ok(existsSync(at(to + "index.html")), `${f} goes to ${to}`); assert.match(body, /role="img" aria-label="[^"]{20,}"/); assert.match(page, new RegExp(`<a href="#${id}">`)); assert.doesNotMatch(body, /NaN|undefined|None/); }
  assert.equal(new Set(rooms.map((r) => r[3].match(/<a href="([^"]+)"/)[1])).size, 15);
});
test("the elevator has something to say on every floor, written and out loud", () => {
  for (const f of [...FLOORS, "end"]) { assert.ok(SAID[f].length > 15); assert.ok(statSync(at(`tour/say/${f}.m4a`)).size > 8000); } assert.ok(statSync(at("tour/say/music.m4a")).size < 3e5);
  assert.equal(next("g", -1), "g"); assert.equal(next("12", 1), "13"); assert.equal(next("roof", 1), "roof");
});
test("whoever's riding is a whole Noun", () => {
  assert.equal(new Set(RIDERS.map((r) => r[0])).size, 14); for (const [name, art] of RIDERS) { assert.match(name, /^[a-z ]+$/); const ys = [...art.matchAll(/M(\d+) (\d+)h(\d+)v1/g)].map((m) => +m[2]); assert.ok(Math.max(...ys) === 31 && Math.min(...ys) < 12, name); assert.match(art, /#000000|#e02b2b|#[0-9a-f]{6}/i); }
});
test("the moon on the roof is tonight's", () => {
  assert.ok(lit(age(Date.UTC(2026, 11, 24, 1, 28))) >= 99); assert.ok(lit(age(Date.UTC(2027, 0, 7, 20, 24))) <= 1); assert.match(moon(.1), /^M0-240A240 240 0 0 1 0 240A[\d.]+ 240 0 0 0 0-240$/); assert.match(moon(.4), / 0 0 1 0-240$/); assert.match(moon(.9), /^M0-240A240 240 0 0 0 0 240A[\d.]+ 240 0 0 1 0-240$/);
});
test("no coin, nothing to buy, and the door's signposted", () => {
  assert.doesNotMatch(page + JSON.stringify(SAID), /\$OFFICENOUN|8eR2JE36|memecoin|pump\.fun/i); assert.match(page, /nothing to buy/); assert.match(page, /Not affiliated with Nouns DAO/); assert.ok(statSync(at("tour/card.jpg")).size < 4e5);
  assert.match(readFileSync(new URL("../src/index.template.html", import.meta.url), "utf8"), /\/tour\//); assert.match(read("upstairs/index.html"), /href="\/tour\/"/);
});
