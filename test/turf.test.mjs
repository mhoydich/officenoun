import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const at = (p) => new URL("../public/turf/" + p, import.meta.url);
const page = await readFile(at("index.html"), "utf8"), lots = page.match(/<div class="lot"[\s\S]*?<\/div>/g), has = (s, re) => (s.match(re) ?? [])[1];
const OURS = 33; // the buildings we own
const place = (s) => has(s, /data-at="([^"]+)"/).split(",").map(Number), [ox, oy] = place(lots[0]);

test("every building we own is here once, and the walk starts at the office", () => {
  assert.equal(lots.length, OURS); assert.equal(has(lots[0], /data-name="([^"]+)"/), "Office"); assert.deepEqual([ox, oy], [2, 23]);
  assert.match(page, new RegExp(`We’ve got ${OURS - 1} more places around town`)); assert.match(page, new RegExp(`with our ${OURS} buildings marked on it`));
  assert.equal(new Set(lots.map((s) => has(s, /data-see="(\d+)"/))).size, OURS); assert.equal(new Set(lots.map((s) => place(s).join())).size, OURS);
  const ids = lots.map((s) => has(s, / id="([^"]+)"/)); assert.equal(new Set(ids).size, OURS);
  assert.deepEqual([...page.matchAll(/<li><a href="#([^"]+)"/g)].map((m) => m[1]), ids, "the list goes the same way round");
});

test("the blocks are counted right, and it's nearest first", () => {
  const blocks = lots.map((s) => { const [x, y] = place(s), n = Math.abs(x - ox) + Math.abs(y - oy); assert.equal(+has(s, /data-blocks="(\d+)"/), n, s.slice(0, 90)); return n; });
  assert.deepEqual(blocks, [...blocks].sort((a, b) => a - b));
  assert.deepEqual([...page.matchAll(/<li><a href="[^"]+"><span>(\d+)<\/span>/g)].map((m) => +m[1]), blocks);
});

test("every other building has its own red square in the right place on the map", () => {
  const squares = [...page.match(/<g class="ours">([\s\S]*?)<\/g>/)[1].matchAll(/x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)"/g)].map(([, x, y, w]) => [Math.round(+x + w / 2), -Math.round(+y + w / 2)].map((n) => n + 0).join());
  assert.deepEqual(squares.sort(), lots.slice(1).map((s) => place(s).map((n) => n + 0).join()).sort());
});

test("every picture is kept here, whole and square", async () => {
  let all = 0;
  for (const s of lots) {
    const [, src, id, alt] = s.match(/<img src="(art\/(\d+)\.webp)" width="900" height="900" alt="([^"]+)"/), file = await readFile(at(src));
    assert.equal(file.toString("latin1", 8, 12), "WEBP"); assert.equal(has(s, /data-see="(\d+)"/), id); assert.equal(has(s, /data-name="([^"]+)"/), alt); all += file.length;
  }
  assert.ok(all < 1100000, `${all} bytes`); assert.ok((await stat(at("card.png"))).size < 320000);
});

test("there's somewhere to have lunch, and every place has a line that fits its sign", () => {
  assert.ok(lots.filter((s) => s.includes("data-food=")).length >= 12);
  for (const s of lots) { const say = has(s, /data-say="([^"]+)"/); assert.ok(say && say.length <= 110, s.slice(0, 80)); }
});

test("it says whose the buildings are, and doesn't say what they cost", () => {
  assert.match(page, /https:\/\/x\.com\/turfnft/); assert.match(page, /the drawings are theirs/); assert.match(page, /The Noun is cc0/);
  assert.doesNotMatch(page, /\$\d|\d ETH\b|\bfloor price\b|8eR2JE|OFFICENOUN\b/);
});
