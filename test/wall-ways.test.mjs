import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { DRAWER, keyOf } from "../public/wall/chain.mjs";
import { blocks, fold, onWheel, rings, shelves } from "../public/ways/layouts.js";
const at = (p) => new URL("../" + p, import.meta.url), text = (p) => readFile(at(p), "utf8"), json = async (p) => JSON.parse(await text(p));
const wall = (await json("public/wall/pieces.json")).pieces, like = (await json("public/wall/ways.json")).pieces, pieces = (await json("data/pieces.json")).pieces, page = await text("public/wall/index.html"), code = await text("public/wall/looking.js");
const known = wall.filter((p) => like[keyOf(p)]), WAYS = [...page.matchAll(/data-way="(\w+)" aria-pressed/g)].map((m) => m[1]);

test("what we say about each picture is about one that's on the wall, and it makes sense", () => {
  const up = new Set(wall.map(keyOf)), places = [...code.matchAll(/^const WHERE = (.*);$/gm)][0][1], slug = new Map(pieces.map((p) => [keyOf(p), p.slug]));
  for (const [k, v] of Object.entries(like)) {
    assert.ok(up.has(k), k); assert.ok(!DRAWER.has(k), k);
    assert.ok(v.hue === null || (Number.isInteger(v.hue) && v.hue >= 0 && v.hue < 360), k); assert.equal(v.hue === null, v.vivid < 10, k);
    for (const n of [v.light, v.vivid]) assert.ok(n >= 0 && n <= 100, k); assert.ok(v.px === null || (Number.isInteger(v.px) && v.px >= 8), k);
    assert.match(places, new RegExp(`\\b${v.at}"?:`)); if (v.slug) assert.equal(v.slug, slug.get(k)); assert.equal(typeof v.who, "string");
  }
  assert.ok(known.length > 140);
});

test("there's a small copy of every one, and a small moving copy of the ones that move", async () => {
  let still = 0, moving = 0; const files = new Set(await readdir(at("public/wall/small/")));
  for (const p of known) {
    const f = await readFile(at("public/wall/small/" + p.pic)); assert.equal(f.toString("latin1", 8, 12), "WEBP"); still += f.length; files.delete(p.pic);
    const m = like[keyOf(p)].moves; if (!m) continue;
    const g = await readFile(at("public/wall/small/" + m)); assert.ok(g.includes("ANMF"), `${m} doesn't move`); assert.ok(g.length < 160000, m); moving += g.length; files.delete(m);
  }
  assert.deepEqual([...files], [], "small copies nobody uses"); assert.ok(still / known.length < 7000, `${still} bytes`); assert.ok(moving < 6e6, `${moving} bytes`);
});

test("every button's link is its own, and no picture's link is the same as something else's", () => {
  assert.deepEqual(WAYS, ["frames", "all", "artist", "color", "moving", "chain", "size", "wheel"]);
  const ids = [...page.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]), names = Object.values(like).map((v) => v.slug).filter(Boolean);
  assert.equal(new Set(names).size, names.length); for (const n of names) assert.ok(!ids.includes(n) && !WAYS.includes(n), n);
  for (const w of WAYS.slice(1, -1)) assert.match(code, new RegExp(`\\n    ${w}: \\[`), `${w} has nothing on its sign`);
});

const SIZES = known.map((p) => [p.w / p.h * 100, 100]), SCREENS = [[320, 340], [360, 390], [390, 503], [430, 560], [768, 675], [1280, 528], [1440, 594], [1920, 713]];
const box = (s, [w, h]) => ({ l: s.x - w * s.k / 2, r: s.x + w * s.k / 2, t: s.y - h * s.k / 2, b: s.y + h * s.k / 2 });
function check(spots, sizes, W, H, what) {
  assert.equal(spots.length, sizes.length, what); const e = spots.map((s, i) => box(s, sizes[i]));
  e.forEach((a, i) => {
    assert.ok(a.l > -1 && a.r < W + 1 && a.t > -1 && a.b < H + 1, `${what}: ${i} is off the edge at ${W}`); assert.ok(a.b - a.t > 5, `${what}: you can't see ${i} at ${W}`);
    for (let j = 0; j < i; j++) assert.ok(Math.min(a.r, e[j].r) - Math.max(a.l, e[j].l) < .5 || Math.min(a.b, e[j].b) - Math.max(a.t, e[j].t) < .5, `${what}: ${i} is on top of ${j} at ${W}`);
  });
}
test("in every way of looking, every picture's on the screen and none of them are on top of each other", () => {
  const n = SIZES.length, cut = [SIZES.slice(0, 46), SIZES.slice(46, 56), SIZES.slice(56)];
  for (const [W, H] of SCREENS) {
    const a = fold(SIZES, W, H); check(a.spots, SIZES, W, H, "all");
    const b = blocks(cut, [58, 18, 24], W, H); check(b.spots, SIZES, W, b.height, "moving"); assert.ok(b.height < H + 1); assert.equal(b.labels.length, 3);
    b.labels.forEach((l, i) => { const first = b.spots[[0, 46, 56][i]]; assert.ok(l.y <= box(first, SIZES[[0, 46, 56][i]]).t + 1, "a name's under its pictures"); });
    const c = shelves([SIZES.slice(0, 19), SIZES.slice(19, 32), SIZES.slice(32)], W, H); check(c.spots, SIZES, W, c.height, "artist"); assert.ok(c.height < H + 8);
    const w = rings(n, W, H), half = w.size * .95 / 2; assert.equal(w.places.length, n); assert.ok(w.R + w.rim < w.places[0].far && w.R > 20);
    for (const turn of [0, 1, 4]) {
      const hub = { ...w, y: w.y, angles: w.places.map((p) => p.angle), far: w.places.map((p) => p.far), ks: SIZES.map((s) => w.size * .95 / Math.max(...s)) }, spots = SIZES.map((_, i) => onWheel(hub, i, turn));
      spots.forEach((s, i) => { assert.equal(s.k, hub.ks[i]); assert.ok(Math.hypot(s.x - w.x, s.y - w.y) + half < Math.min(W, H) / 2 + 1, `wheel: ${i} sticks out at ${W}`); for (let j = 0; j < i; j++) assert.ok(Math.hypot(s.x - spots[j].x, s.y - spots[j].y) > half * 1.8, `wheel: ${i} is on top of ${j} at ${W}`); });
    }
  }
  for (const n of [1, 2, 7, 40, 400]) assert.equal(rings(n, 390, 500).places.length, n);
});

test("the page still works without any of it, and it says what it should", async () => {
  const js = await text("public/wall/wall.js");
  assert.match(js, /ways\.json"\)[^;]*\.catch\(\(\) => \(\{\}\)\)/); assert.match(js, /import\("\.\/looking\.js"\)[\s\S]{0,300}\.catch\(\(\) => null\)/);
  assert.match(page, /class="ways" id="ways"[^>]* hidden>/); assert.match(page, /id="sign" hidden>/); assert.match(page, /The artists keep their rights/);
  for (const s of [page, code]) assert.doesNotMatch(s, /\$OFFICENOUN|floor price|\bbuy\b|worth \d/i);
  assert.ok((await stat(at("public/wall/brush.svg"))).size < 12000);
});
