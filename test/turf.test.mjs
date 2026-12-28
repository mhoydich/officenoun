import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { grid, jobs, town, wheel, onWheel, GROUND, LINE, SQUARE } from "../public/ways/layouts.js";
const at = (p) => new URL("../public/turf/" + p, import.meta.url);
const page = await readFile(at("index.html"), "utf8"), lots = page.match(/<div class="lot"[\s\S]*?<\/div>/g), has = (s, re) => (s.match(re) ?? [])[1];
const OURS = 35; // the buildings we own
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

// ---- the other ways of looking ----
const SCREENS = [[320, 430], [360, 500], [390, 544], [430, 640], [768, 675], [1280, 528], [1440, 594], [1920, 713]], TALL = lots.map((s) => +has(s, /data-tall="(\d+)"/));
const jobOf = lots.map((s) => has(s, /data-job="([^"]+)"/)), counts = [...new Set(jobOf)].map((j) => jobOf.filter((k) => k === j).length).sort((a, b) => b - a);
// the bit of each picture that's got a building on it, not the empty sky around it
const wide = (s) => s.k * SQUARE, footprint = (s, i) => ({ l: s.x - LINE / 2 * wide(s), r: s.x + LINE / 2 * wide(s), b: s.y + (GROUND - .5) * wide(s), t: s.y + (GROUND - .5 - TALL[i] / SQUARE) * wide(s) });
const clash = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > .5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > .5;
function check(spots, W, height, what) {
  assert.equal(spots.length, OURS, what);
  const f = spots.map(footprint);
  f.forEach((a, i) => {
    assert.ok(a.l > -1 && a.r < W + 1 && a.t > -1 && a.b < height + 1, `${what}: number ${i} is off the edge at ${W}`);
    for (let j = 0; j < i; j++) assert.ok(!clash(a, f[j]), `${what}: ${i} and ${j} are standing on each other at ${W}`);
  });
}

test("there are seven ways to look, and each one says what it is", () => {
  assert.deepEqual([...page.matchAll(/<button type="button" data-way="(\w+)" aria-pressed="(\w+)"/g)].map((m) => m.slice(1).join(" ")), ["walk true", "all false", "height false", "color false", "job false", "map false", "wheel false"]);
  for (const w of ["all", "height", "color", "job", "map"]) assert.match(page, new RegExp(`data-way="${w}"[^>]* data-far="[^"]+" data-name="[^"]+" data-say="[^"]+"`));
});

test("in rows, by job and on the map, everybody's whole, on the page and not standing on anybody else", () => {
  for (const [W, H] of SCREENS) {
    const g = grid(OURS, W, H), j = jobs(counts, W, H), t = town(lots.map(place), TALL, W, H);
    check(g.spots, W, g.height, "rows"); check(j.spots.map((s) => s), W, j.height, "jobs"); check(t.spots, W, t.height, "map");
    assert.ok(g.height <= H + 1 && j.height <= H + 24 && t.height <= H + 1, `${W} fits in ${H}`); assert.ok(wide(g.spots[0]) > W / 9 || W > 700, "and they're not too small");
    assert.equal(j.labels.length, counts.length);
    // nobody's been moved more than a couple of doors along
    const far = t.spots.map((s, i) => Math.hypot(s.x - t.pins[i].x, s.y + (GROUND - .5) * wide(s) - t.pins[i].y) / wide(s));
    assert.ok(Math.max(...far) < 1.3, `the furthest shuffle at ${W} is ${Math.max(...far).toFixed(2)} pictures`);
  }
});

test("the wheel holds everybody, the office starts at the top, and it goes all the way round", () => {
  for (const [W, H] of SCREENS) {
    const o = wheel(OURS, W, H), top = onWheel(o, 0, 0), next = onWheel(o, 1, o.angles[1]), w = o.k * SQUARE;
    assert.ok(Math.abs(top.x - W / 2) < .01 && top.y > 0 && Math.abs(next.x - top.x) < .01 && Math.abs(next.y - top.y) < .01);
    for (let i = 0; i < OURS; i++) { const s = onWheel(o, i, .4), up = Math.hypot(s.x - o.x, s.y - o.y); assert.ok(Math.abs(up - o.R - (GROUND - .5) * w) < .01); }
    assert.ok(o.angles[1] * o.R >= LINE * w, "there's a gap between neighbors"); assert.ok(o.height <= Math.min(W, H) + 1);
  }
});

test("thirteen for lunch and one for work", () => {
  assert.equal(jobOf.filter((j) => j === "Work").length, 1); assert.equal(jobOf[0], "Work");
  assert.equal(jobOf.filter((j) => j === "Lunch").length, 13); assert.match(page, /data-name="Thirteen for lunch"/);
  assert.deepEqual(lots.map((s) => s.includes("data-food=")), jobOf.map((j) => j === "Lunch"));
  assert.deepEqual(lots.map((s) => +has(s, /data-shade="(\d+)"/)).sort((a, b) => a - b), lots.map((_, i) => i));
});

test("every building has a small picture with no sky behind it", async () => {
  let all = 0;
  for (const s of lots) { const file = await readFile(at(`cut/${has(s, /data-see="(\d+)"/)}.webp`)); assert.equal(file.toString("latin1", 8, 16), "WEBPVP8X"); assert.ok(file[20] & 16, "it's see-through"); all += file.length; }
  assert.ok(all < 600000, `${all} bytes`);
});
