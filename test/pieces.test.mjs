// The page for each picture on our walls at /piece/: every one there, credited, whole, and nothing on it about money.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access, readdir } from "node:fs/promises";
import { day, home, index, page, said } from "../scripts/pieces.mjs";

const at = (p) => new URL(`../${p}`, import.meta.url), text = (p) => readFile(at(p), "utf8"), json = async (p) => JSON.parse(await text(p));
const { pieces, film } = await json("data/pieces.json"), notes = await json("data/art-notes.json");

test("every piece has a page and a share picture, and what's published is what the script writes", async () => {
  assert.equal(new Set(pieces.map((p) => p.slug)).size, pieces.length); assert.ok(pieces.length >= 128);
  for (const [i, p] of pieces.entries()) {
    assert.match(p.slug, /^[a-z0-9-]{2,60}$/); await access(at(`public/piece/pics/${p.slug}.jpg`));
    assert.equal(await text(`public/piece/${p.slug}/index.html`), page(p, pieces.at(i - 1), pieces[(i + 1) % pieces.length], film), `${p.slug} is out of date. run scripts/pieces.mjs`);
  }
  assert.equal(await text("public/piece/index.html"), index(pieces)); await access(at("public/piece/pics/hello.jpg"));
  const dirs = (await readdir(at("public/piece/"), { withFileTypes: true })).filter((e) => e.isDirectory() && e.name !== "pics"); assert.equal(dirs.length, pieces.length);
});
test("the maker's named the way the checked notes name them, and the links are safe ones", () => {
  const known = new Map(notes.pieces.map((p) => [p.c + "/" + p.t, p]));
  for (const p of pieces) {
    const n = known.get(p.c + "/" + p.t); assert.ok(n, p.slug); assert.ok(p.by.trim() && p.name.trim(), p.slug);
    assert.deepEqual(p.x, n.by.map((b) => notes.makers[b].x).filter(Boolean), `${p.slug} has an X name the notes don't`);
    for (const u of [p.link, p.shop, p.site, home(p)]) if (u) assert.match(u, /^https?:\/\/[^\s"<>]+$/, p.slug);
  }
});
test("nothing on a page sells anything, and nobody's told what a picture cost", () => {
  for (const [i, p] of pieces.entries()) { const h = page(p, pieces.at(i - 1), pieces[(i + 1) % pieces.length], film).replace(/<nav[\s\S]*?<\/nav>/, "").replace(/href="[^"]*"/g, ""); assert.doesNotMatch(h, /\$OFFICENOUN|\d\s*tez\b|\bpaid\b|\bprice|\bbuy\b|pump\.fun/i, p.slug); assert.match(h, /they're cc0/); assert.match(h, /We only own a copy/); }
});
test("odd names come out safely, and a skeleton gets called one", () => {
  const p = { ...pieces[0], name: '<b>"hi"</b> & co', by: "a<b", line: "a < b", know: "& so on", x: [], site: null, shop: "https://objkt.com/users/tz1", kind: "thing" }, h = page(p, pieces[1], pieces[2], film);
  assert.doesNotMatch(h, /<b>|a<b/); assert.ok(h.includes("&lt;b&gt;&quot;hi&quot;&lt;/b&gt; &amp; co")); assert.equal(home(p), "https://objkt.com/users/tz1");
  assert.equal(said({ kind: "skeleton", name: "👒😿" }), "A skeleton"); assert.equal(day("2026-12-03"), "December 3");
});
test("the ones that do something say what, and the real one's always sealed off from the page", async () => {
  const js = await text("public/piece/piece.js"), css = await text("public/piece/piece.css"), all = pieces.filter((p) => p.play); assert.equal(all.length, 10);
  assert.match(js, /setAttribute\("sandbox", "allow-scripts allow-pointer-lock"\)/); assert.doesNotMatch(js, /allow-same-origin|allow-top-navigation|allow-popups|allow-forms/); assert.match(css, /\.film iframe\{/);
  for (const [i, p] of pieces.entries()) {
    const h = page(p, pieces.at(i - 1), pieces[(i + 1) % pieces.length], film); if (!p.play) { assert.doesNotMatch(h, /id="toy"/); assert.ok(!p.tall && !p.size, p.slug); continue; }
    const [says, can] = p.play; assert.ok(says.length <= 20 && /^[A-Z]/.test(says) && /^[a-z]/.test(can), p.slug); assert.ok(h.includes(`id="toy" href="${film}/real/${p.slug}/"`) && h.includes(`>${says}</a><a class="b"`), "it works without a script, as a link");
  }
  const door = index(pieces).replace(/&#39;/g, "'"); for (const p of all) assert.match(door, new RegExp(`<a href="${p.slug}/#play"><img src="/wall/art/${p.pic.replace(".", "\\.")}"[^>]*><b>${p.play[1][0].toUpperCase() + p.play[1].slice(1)}</b>`), p.slug); assert.match(door, /Ten of them do something when you touch them<\/h2>/); assert.ok(door.indexOf('id="q"') < door.indexOf('id="rest"') && door.indexOf('id="rest"') < door.indexOf('class="toys"') && door.indexOf('class="toys"') < door.indexOf('id="folk"'), "the box for your name comes first"); assert.equal(new Set(all.map((p) => p.play[1])).size, 10);
});
