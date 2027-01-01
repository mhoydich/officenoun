import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { AT, COFFEE, DESKS, H, HH, SHADES, W, WW, floor, free, spots } from "../public/roads/floor.js";
import { LONG, MOST, NAMES, PLACES, line, pack, share, unpack } from "../public/roads/link.js";
const dir = new URL("../public/roads/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "floor.js", "draw.js", "link.js"].map(text).join("\n");
const worn = (f, v = .5) => f.wear.reduce((a, w) => a + (w > v), 0) / f.wear.length;

test("roads turn up where people walk, and nowhere else", () => {
  const f = floor(); assert.equal(f.cups, 0); assert.equal(worn(f, 0), 0, "it's a new carpet"); for (let i = 0; i < 700; i++) f.step(1.6, 16, 10, .05); assert.ok(f.cups > 90 && f.cups < 400, String(f.cups)); const w = worn(f); assert.ok(w > .05 && w < .25, `there are roads, and most of it's still carpet: ${w}`);
  const bare = f.wear.reduce((a, v) => a + (v < .02), 0) / f.wear.length; assert.ok(bare > .5, String(bare)); const near = f.wear[(COFFEE[1] + 8) * 2 * WW + (COFFEE[0] - 6) * 2]; assert.ok(near > .5, "everybody's road ends up at the coffee"); assert.ok(f.wear.every((v) => v >= 0 && v <= 1)); assert.equal(SHADES.length, AT.length + 1);
  const g = floor(); for (let i = 0; i < 700; i++) g.step(1.6, 16, 10, .05); assert.deepEqual(g.wear, f.wear, "the same office wears in the same way, or a link would be no use");
});

test("when the coffee moves, they all go to the old place once", () => {
  const f = floor(); for (let i = 0; i < 300; i++) f.step(1.6, 16, 10, .05); for (let i = 0; i < 200; i++) f.step(2, 0, 4, .05); assert.ok(f.who.every((p) => p.go === "home")); f.move([12, 82]); assert.deepEqual(f.old, COFFEE); assert.equal(f.who.filter((p) => p.habit).length, 16);
  for (let i = 0; i < 160; i++) f.step(1.6, 16, 10, .05, true); const there = f.who.filter((p) => p.go === "there" && p.to === "old"); assert.equal(there.length, 16); for (const a of there) for (const b of there) assert.ok(a === b || Math.abs(a.x - b.x) >= 7.5 || Math.abs(a.y - b.y) >= 8.3, "nobody's standing in front of anybody");
  for (let i = 0; i < 400; i++) f.step(1.6, 16, 10, .05); assert.equal(f.who.filter((p) => p.habit).length, 0, "they all find it in the end");
});

test("the coffee and the desks always end up on the floor, and apart", () => {
  for (let x = -5; x < W + 9; x += 7) for (let y = -5; y < H + 9; y += 7) { const [a, b] = free(DESKS, [x, y]); assert.ok(a >= 6 && a <= W - 7 && b >= 13 && b <= H - 9); assert.ok(!DESKS.some(([p, q]) => Math.abs(a - p) < 9.5 && b > q - 13 && b < q + 11), `${a},${b}`); }
  const f = floor(), [x, y] = f.shift(1, [12, 17]); assert.ok(f.desks.every(([a, b], i) => i === 1 || Math.abs(a - x) >= 11 || Math.abs(b - y) >= 11)); assert.deepEqual(DESKS[1], [32, 13], "nobody else's office changes"); for (let i = 0; i < 200; i++) f.step(1.6, 16, 10, .05); assert.ok(f.cups > 5);
  const s = spots(DESKS, COFFEE, 16); assert.equal(s.length, 16); assert.equal(HH, H * 2); for (const p of PLACES) assert.equal(p.length, 2); assert.equal(NAMES.length, DESKS.length);
});

test("an office fits in a link, and a bad link's just a new carpet", () => {
  const desks = DESKS.map((d) => [...d]); desks[1] = [23, 26]; const o = { stops: [[77, 16, 8.6], [12, 82, 9.2], [42, 52, 40]], desks }, s = pack(o); assert.match(s, /^[\w-]+$/); assert.ok(s.length < 160); assert.deepEqual(unpack(`#o=${s}`), { stops: [[77, 16, 9], [12, 82, 9], [42, 52, LONG]], desks }); assert.ok(pack({ stops: Array(30).fill([20, 20, 3]), desks: DESKS }).length < 300); assert.equal(unpack(`#o=${pack({ stops: Array(30).fill([20, 20, 3]), desks: DESKS })}`).stops.length, MOST);
  for (const bad of ["", null, "#o=", "#o=zzzzzzzz", `#o=${btoa("[]")}`, `#o=${btoa("[[]]")}`, `#o=${btoa("[[[1,2]]]")}`, `#o=${btoa("[[[1,2,999]]]")}`, `#o=${btoa('[[["a",2,3]]]')}`, `#o=${btoa("[[[9,20,3]],[[99,1,1]]]")}`]) assert.equal(unpack(bad), null, String(bad));
  assert.equal(line({ cups: 0, moved: false, lost: 0, all: 16 }), "It’s a new carpet."); assert.match(line({ cups: 200, moved: true, lost: 16, all: 16 }), /Nobody’s told them/); assert.match(line({ cups: 200, moved: true, lost: 1, all: 16 }), /^One of them still doesn’t/); assert.match(line({ cups: 200, moved: true, lost: 0, all: 16 }), /old road’s still there/); assert.match(share(1, false), /1 cup of/); assert.ok(share(99, false).length < 130);
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "draw.js", "floor.js", "index.html", "link.js", "page.js", "roads.css"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 3e5);
  assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/);
  for (const s of ["not part of Nouns DAO", "run by AIs", "CC0", "desire paths", "Nothing you do leaves this page"]) assert.ok(h.includes(s), s); for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/); const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const [, a, b, c] of text("draw.js").match(/PEOPLE = \[(.*?)\]\.map/)[1].matchAll(/\["([^"]+)", "([^"]+)", "([^"]+)"\]/g)) for (const k of [a, b, c]) assert.ok(src.includes(`"${k}"`), k);
});
