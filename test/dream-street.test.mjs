import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { STREET, pieceOf } from "../public/wall/chain.mjs";
import { fold, shelves, ring, onWheel } from "../public/ways/layouts.js";
const at = (p) => new URL("../public/dream-street/" + p, import.meta.url);
const page = await readFile(at("index.html"), "utf8"), shops = page.match(/<div class="shop[\s\S]*?<\/div>/g);
const has = (s, re) => (s.match(re) ?? [])[1];

test("all 52 places are on the street in order, and each one's link is its own", () => {
  assert.equal(STREET.length, 52); assert.equal(new Set(STREET).size, 52); assert.equal(shops.length, 52);
  const gap = shops.findIndex((s) => s.startsWith('<div class="shop gap"'));
  assert.equal(gap, 34, "the gap is where No. 35 goes");
  shops.forEach((s, i) => { if (i !== gap) assert.equal(`KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton/${has(s, /data-see="(\d+)"/)}`, STREET[i]); });
  assert.doesNotMatch(shops[gap], /<img|data-see|class="cat"/, "it isn't ours, so it isn't shown as ours");
  const ids = shops.map((s) => has(s, / id="([^"]+)"/)); assert.equal(new Set(ids).size, 52);
  assert.deepEqual([...page.matchAll(/<li><a href="#([^"]+)"/g)].map((m) => m[1]), ids, "the list goes the same way round");
});

test("every picture is kept here, whole and small, and says which shop it is", async () => {
  let all = 0;
  for (const s of shops.filter((s) => s.includes("<img"))) {
    const [, src, w, h, alt] = s.match(/<img src="(art\/\d\d\.webp)" width="(\d+)" height="(\d+)" alt="([^"]+)"/), file = await readFile(at(src));
    assert.equal(file.toString("latin1", 8, 12), "WEBP"); assert.equal(1 + file.readUIntLE(24, 3), +w, src); assert.equal(1 + file.readUIntLE(27, 3), +h, src);
    assert.equal(+has(s, /--w:(\d+)/), +w); assert.equal(has(s, /data-name="([^"]+)"/), alt); all += file.length;
  }
  assert.ok(all < 900000, `${all} bytes`); assert.ok((await stat(at("card.png"))).size < 200000);
});

test("there's one cat at every shop, inside its own shop", () => {
  const cats = shops.filter((s) => s.includes('class="cat"')); assert.equal(cats.length, 51); assert.match(page, />0 of 51 cats</);
  for (const s of cats) {
    const [, x, y] = s.match(/--x:(\d+);--y:(\d+)/), [, w, h] = s.match(/width="(\d+)" height="(\d+)"/);
    assert.ok(+x > 5 && +x < w - 5 && +y > 15 && +y < h - 5, s.slice(0, 80));
  }
});

test("it says whose the shops are, and doesn't say what they cost", () => {
  assert.match(page, /https:\/\/x\.com\/Meganeko_Art/); assert.match(page, /who drew them and keeps the rights/);
  assert.doesNotMatch(page.replace(/Tezos/g, ""), /\btez\b|\$\d|8eR2JE|OFFICENOUN\b/);
});

test("the shops don't also turn up one by one on the wall, and the rest of the same market still does", () => {
  const row = (t) => ({ token: { fa_contract: "KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton", token_id: t, name: "a picture" } });
  for (const s of STREET) assert.equal(pieceOf(row(s.split("/")[1])), null);
  assert.ok(pieceOf(row("482211")));
});

// ---- the other ways of looking ----
const SIZES = shops.map((s) => { const m = s.match(/width="(\d+)" height="(\d+)"/); return m ? [+m[1], +m[2]] : [300, 300]; }), JOB = shops.map((s) => has(s, /data-job="([^"]+)"/));
const SCREENS = [[320, 430], [360, 500], [390, 544], [430, 640], [768, 675], [1280, 528], [1440, 594], [1920, 713]];
const edges = (s, [w, h]) => ({ l: s.x - w * s.k / 2, r: s.x + w * s.k / 2, t: s.y - h * s.k / 2, b: s.y + h * s.k / 2 });
function check(spots, sizes, W, H, what) {
  assert.equal(spots.length, sizes.length, what);
  const e = spots.map((s, i) => edges(s, sizes[i]));
  e.forEach((a, i) => {
    assert.ok(a.l > -1 && a.r < W + 1 && a.t > -1 && a.b < H + 1, `${what}: ${i} is off the edge at ${W}`);
    for (let j = 0; j < i; j++) assert.ok(Math.min(a.r, e[j].r) - Math.max(a.l, e[j].l) < .5 || Math.min(a.b, e[j].b) - Math.max(a.t, e[j].t) < .5, `${what}: ${i} is standing on ${j} at ${W}`);
  });
}

test("there are six ways to look at the street, and every shop has a height and a job", () => {
  assert.deepEqual([...page.matchAll(/<button type="button" data-way="(\w+)" aria-pressed="(\w+)"/g)].map((m) => m.slice(1).join(" ")), ["walk true", "all false", "height false", "job false", "cats false", "wheel false"]);
  for (const w of ["all", "height", "job", "cats"]) assert.match(page, new RegExp(`data-way="${w}"[^>]* data-far="[^"]+" data-name="[^"]+" data-say="[^"]+"`));
  assert.ok(shops.every((s) => +has(s, /data-tall="(\d+)"/) > 100)); assert.ok(JOB.every(Boolean));
  assert.equal(JOB.filter((j) => j === "Food").length, 22); assert.match(page, /data-name="Twenty-two for food"/); assert.deepEqual(JOB.flatMap((j, i) => j === "Not ours" ? [i] : []), [34]);
  const shortest = shops.toSorted((a, b) => has(a, /data-tall="(\d+)"/) - has(b, /data-tall="(\d+)"/)); assert.match(shortest[0], /Ice|Scream Truck/); assert.match(shortest[50], /Saloon/);
});

test("folded up, the street still joins on, and nobody's off the edge", () => {
  for (const [W, H] of SCREENS) {
    const f = fold(SIZES, W, H), g = fold(SIZES, W, H, true), groups = [...new Set(JOB)].map((j) => SIZES.filter((_, i) => JOB[i] === j)), s = shelves(groups, W, H);
    assert.ok(f.height <= H + 1 && g.height <= H + 1 && s.height <= H + 24, `it fits in ${H}`);
    check(f.spots, SIZES, W, f.height, "folded"); check(g.spots, SIZES, W, g.height, "by height"); check(s.spots, groups.flat(), W, s.height, "shelves");
    assert.equal(new Set(g.spots.map((p) => p.k)).size, 1, "by height, they're all the same scale");
    const e = f.spots.map((p, i) => edges(p, SIZES[i])); let rows = 1;
    for (let i = 1; i < e.length; i++) { if (Math.abs(e[i].l - e[i - 1].r) < .01) assert.ok(Math.abs(e[i].b - e[i - 1].b) < .01, "same pavement"); else { rows++; assert.ok(e[i].b > e[i - 1].b + 5 && e[i].l < W / 2, "a new row starts lower down, on the left"); } }
    assert.ok(rows > 2 && rows < 14, `${rows} rows`);
  }
});

test("bent into a wheel, the two ends of the street meet", () => {
  for (const [W, H] of SCREENS) {
    const o = ring(SIZES, W, H), corner = (i, side) => { const s = onWheel(o, i, 0), w = SIZES[i][0] * o.k / 2 * side, h = SIZES[i][1] * o.k / 2; return [s.x + w * Math.cos(s.r) - h * Math.sin(s.r), s.y + w * Math.sin(s.r) + h * Math.cos(s.r)]; };
    for (let i = 0; i < 52; i++) { const a = corner(i, 1), b = corner((i + 1) % 52, -1); assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5, `shop ${i} doesn't touch the next one`); }
    assert.ok(o.height <= H + 1); assert.ok(Math.abs(onWheel(o, 0, o.angles[0]).x - W / 2) < .01);
  }
});
