// The page for each person on our walls at /by/, and the ring that joins them up.
import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { called, door, gather, gone, month, sheet, tell, threads, yes } from "../scripts/by.mjs";

const at = (p) => new URL(`../${p}`, import.meta.url), text = (p) => readFile(at(p), "utf8"), json = async (p) => JSON.parse(await text(p));
const all = await gather(), web = await threads(all), { pieces } = await json("data/pieces.json"), notes = await json("data/art-notes.json"), art = await json("public/live/walls/art.json");

test("everybody has a page and a photo, and what's published is what the script writes", async () => {
  assert.ok(all.people.length >= 79); assert.equal(new Set(all.people.map((p) => p.slug)).size, all.people.length);
  for (const p of all.people) { assert.match(p.slug, /^[a-z0-9-]{2,40}$/); await access(at(`public/by/pics/${p.slug}.jpg`)); assert.equal(await text(`public/by/${p.slug}/index.html`), sheet(p, all), `${p.slug} is out of date. run scripts/by.mjs`); }
  const ring = await json("public/by/ring.json");
  const canonical = (r) => ({
    people: [...r.people].sort((a, b) => a.slug.localeCompare(b.slug)),
    links: r.links.map(([a, b, w]) => {
      const sa = r.people[a].slug, sb = r.people[b].slug;
      return sa < sb ? [sa, sb, w] : [sb, sa, ((w & 1) << 1) | (w >> 1)];
    }).sort((x, y) => x[0].localeCompare(y[0]) || x[1].localeCompare(y[1]))
  });
  assert.equal(await text("public/by/index.html"), door(web, all)); assert.deepEqual(canonical(ring), canonical(JSON.parse(JSON.stringify(web)))); await access(at("public/by/pics/ring.jpg"));
  const dirs = (await readdir(at("public/by/"), { withFileTypes: true })).filter((e) => e.isDirectory() && !["pics", "small"].includes(e.name)); assert.equal(dirs.length, all.people.length + Object.keys(all.moved).length);
  for (const [from, to] of Object.entries(all.moved)) { assert.ok(!all.people.some((p) => p.slug === from)); assert.equal(await text(`public/by/${from}/index.html`), gone(to, all)); }
});
test("every picture's on its maker's page, and only the ones with no name on them are left out", () => {
  const on = new Set(all.people.flatMap((p) => p.pieces)); assert.deepEqual(pieces.filter((p) => !on.has(p.slug)).map((p) => p.slug), ["angeiduck-cola-dance", "lunch-atop-a-skyscraper", "banyan-grille-wrought"]);
  for (const p of all.people) for (const s of p.pieces) assert.ok(pieces.some((q) => q.slug === s), s);
});
test("the X names are the ones that were checked", () => {
  const known = new Set(Object.values(notes.makers).map((m) => m.x).filter(Boolean)), by = new Map(notes.pieces.map((p) => [p.c + "/" + p.t, p.by]));
  for (const p of all.people) { if (p.x) assert.ok(known.has(p.x), p.slug); const xs = by.get(p.mine[0].c + "/" + p.mine[0].t).map((b) => notes.makers[b].x ?? null); assert.ok(xs.includes(p.x), `${p.slug}: ${p.x} isn't in ${xs}`); }
});
test("a thread's only there if one of them really owns the other's work, and nobody on the ring stands alone", () => {
  // the lead's list says who owns whose. somebody it hasn't met yet has a shelf of their own in data/by.json
  const row = new Map(all.people.map((p) => [p.slug, p.wallet ? art.people.findIndex((r) => r.w.includes(p.wallet)) : -1])), shelf = new Map(all.people.filter((p) => p.shelf).map((p) => [p.slug, p.shelf]));
  const own = (a, b) => { const i = row.get(a), j = row.get(b); return i >= 0 && j >= 0 ? art.people[i].has.includes(j) : Boolean((i < 0 && shelf.get(a)?.has.includes(b)) || (j < 0 && shelf.get(b)?.by.includes(a))); };
  const n = web.people.length, met = new Set(); let count = 0;
  for (const [a, b, w] of web.links) { assert.ok(a < b && b < n && [1, 2, 3].includes(w)); const [p, q] = [web.people[a].slug, web.people[b].slug]; assert.equal(own(p, q), Boolean(w & 1), p + " " + q); assert.equal(own(q, p), Boolean(w & 2), q + " " + p); met.add(a); met.add(b); count += w === 3 ? 2 : 1; }
  assert.equal(met.size, n); assert.equal(count, all.people.reduce((s, p) => s + all.people.filter((q) => q !== p && own(p.slug, q.slug)).length, 0));
  for (const s of shelf.values()) for (const slug of [...s.has, ...s.by]) assert.ok(row.has(slug), slug);
  for (const p of web.people) { const [x, y, w, h] = p.at; assert.ok(x >= 0 && y >= 0 && w > 4 && h > 4 && x + w <= 800 && y + h <= 800, p.slug); }
});
test("nothing on a page sells anything, and it all says whose the pictures are", () => {
  for (const h of [door(web, all), ...all.people.map((p) => sheet(p, all))]) { const plain = h.replace(/href="[^"]*"/g, ""); assert.doesNotMatch(plain, /\$OFFICENOUN|\d\s*tez\b|\bpaid\b|\bprice|\bbuy\b|\bsold\b|pump\.fun/i); assert.match(plain, /We only own a copy/); }
});
test("every picture on a page is one we keep ourselves", async () => {
  const seen = new Set(); for (const p of all.people) for (const [, u] of sheet(p, all).matchAll(/<img[^>]* src="([^"]+)"/g)) seen.add(u);
  for (const u of seen) { assert.doesNotMatch(u, /^https?:/); await access(at("public" + (u.startsWith("../") ? "/by/" + u.slice(3) : u))); }
});
test("odd names come out safely, and everybody in a photo has something to be called", () => {
  const p = { ...all.people.find((q) => q.slug === "eloy"), name: '<b>"hi"</b>', words: "a < b & c" }, h = sheet(p, all); assert.doesNotMatch(h, /<b>"hi"/); assert.ok(h.includes("&lt;b&gt;&quot;hi&quot;&lt;/b&gt;") && h.includes("a &lt; b &amp; c"));
  for (const q of all.people) { assert.equal(q.row.filter((r) => r === "owl").length, 1, q.slug); for (const r of q.row) assert.match(called(r), /^(a|an|the|some|somebody's|something|red|jupiter|saturn) ?/); }
  assert.equal(month("2023-05-01"), "May 2023");
  for (const q of all.people) assert.doesNotMatch(sheet(q, all).replace(/<a [^>]*>/g, ""), /[^.]\.\.(?!\.)["<\s]/, q.slug + " has two full stops in a row");
});
test("telling somebody is a person's own post: it opens with words, tags one artist, and it's about their page", () => {
  const said = new Set(); for (const p of all.people) {
    const h = sheet(p, all), w = tell(p); if (!p.x) { assert.equal(w, null); assert.doesNotMatch(h, />Tell /); continue; }
    assert.doesNotMatch(w, /^@/); assert.deepEqual(w.match(/@\w+/g), ["@" + p.x]); assert.ok([...w].length + 24 <= 280, p.slug); assert.ok(!said.has(w), p.slug + " gets somebody else's words"); said.add(w);
    assert.ok(h.includes(encodeURIComponent(w)) && h.includes(encodeURIComponent(`https://officenoun.xyz/by/${p.slug}/`)), p.slug); assert.ok(h.includes(">Tell "), p.slug);
  }
  for (const p of web.people) assert.equal(p.tell ?? null, tell(all.people.find((q) => q.slug === p.slug)));
});
test("saying yes to the show is the artist's own post, about their own page, and only somebody with an X name gets the button", () => {
  let n = 0; for (const p of all.people) {
    const h = sheet(p, all), m = h.match(/href="([^"]+)">Say yes<\/a>/); assert.match(h, /when the person who made them has said yes/); if (!p.x) { assert.equal(m, null, p.slug); continue; }
    const u = new URL(m[1].replaceAll("&amp;", "&")); n++; assert.equal(u.origin + u.pathname, "https://x.com/intent/tweet"); assert.equal(u.searchParams.get("url"), `https://officenoun.xyz/by/${p.slug}/`); assert.equal(u.searchParams.get("text"), yes(p)); assert.match(yes(p), /^yes\. my pictures? can go on @officenoun's show\.$/); assert.equal(yes(p).includes("pictures"), p.mine.length > 1);
  }
  assert.ok(n > 60);
});
