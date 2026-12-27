import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { STREET, pieceOf } from "../public/wall/chain.mjs";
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
