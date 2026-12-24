// /tv/: seven channels in one set. The pages it shows belong to other tests; this one holds the parts it leans on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import vm from "node:vm";

const at = (p) => new URL("../public/" + p, import.meta.url), text = (p) => readFile(at(p), "utf8"), plain = (v) => JSON.parse(JSON.stringify(v));
const [page, js, css, chan] = await Promise.all(["tv/index.html", "tv/tv.js", "tv/tv.css", "tv/channels.js"].map(text));
const box = { Intl, Date, Math }; box.window = box; vm.runInNewContext(chan, box); const C = box.CHANNELS;

test("the list on the page is the list in the set", () => {
  assert.deepEqual(plain(C.LIST.map((c) => c.n)), [1, 2, 3, 4, 5, 6, 7]);
  const rows = [...page.matchAll(/<li data-n="(\d)"><b>(\d)<\/b><div><h3><a href="([^"]+)">([^<]+)<\/a><\/h3><p>([^<]+)<\/p>/g)]; assert.equal(rows.length, 7);
  for (const [i, m] of rows.entries()) { const c = C.LIST[i]; assert.equal(+m[1], c.n); assert.equal(m[2], m[1]); assert.equal(m[4], c.name); assert.equal(m[5].replaceAll("’", "'"), c.what.replaceAll("’", "'")); }
  assert.deepEqual([C.step(7, 1), C.step(0, 1), C.step(0, -1), C.step(1, -1)], [0, 1, 7, 0]); assert.deepEqual([C.find("#3"), C.find("#0"), C.find("#8"), C.find("#x"), C.find("")], [3, 0, null, null, null]);
});

test("every channel has a page, and the things we lean on are still in it", async () => {
  for (const c of C.LIST) { const s = await text((c.src ? "tv/" + c.src : c.page.slice(1)) + "index.html"); assert.ok(s.length > 200, c.id); }
  const has = async (p, ...ids) => { const s = await text(p); for (const id of ids) assert.match(s, new RegExp(`id="${id}"`), `${p} has lost #${id}`); };
  await has("live/index.html", "tv", "on", "sound"); await has("window/index.html", "tv", "sound"); await has("track/index.html", "track", "call", "sound"); await has("stable/index.html", "yard", "yard-name", "news", "back", "sound");
  assert.match(await text("stable/index.html"), /class="door" data-horse="0"/); assert.match(await text("stable/stable.js"), /classList\.toggle\("is-out"/); assert.match(await text("stable/stable.js"), /GO = 88, HOME = 190/);
  assert.match(await text("track/race.js"), /300/); const r = { Math, Date }; r.window = r; vm.runInNewContext(await text("track/race.js"), r); assert.equal(r.RACE.EPOCH, Date.UTC(2026, 11, 24, 22));
});

test("there's a train out of tokyo every two hours, and it stops at every stop once", () => {
  const T = plain(C.TRIP); assert.equal(T.length, 20); assert.equal(C.ROUND, 7200); assert.equal(new Set(T.map((x) => x[0])).size, 20); assert.equal(T[0][1], "tokyo"); assert.equal(T.at(-1)[1], "el segundo");
  const on = (h, m, s = 0) => C.trip(Date.UTC(2026, 11, 25, h, m, s)); assert.deepEqual(plain(on(8, 0)), { i: 0, reel: 102, here: "tokyo", stop: true, at: 0, next: "seoul", wait: 720 });
  assert.equal(on(8, 6, 30).here, "the sea"); assert.equal(on(8, 6, 30).next, "seoul"); assert.equal(on(8, 6, 30).wait, 330); assert.equal(on(9, 59, 59).here, "el segundo"); assert.equal(on(9, 59, 59).next, "tokyo"); assert.equal(on(10, 0).here, "tokyo");
  const list = C.pieces(5), ts = list.match(/https:.*\.ts/g); assert.equal(ts.length, 1200); assert.equal(ts[0], "https://live.officenoun.pages.dev/live/r107/000.ts"); assert.equal(list.match(/DISCONTINUITY/g).length, 19); assert.match(list, /ENDLIST\n$/);
});

test("the school: half a minute a lesson, round and round, and every slide's there", async () => {
  const d = JSON.parse(await text("tv/lessons/lessons.json")), cards = await readdir(at("tv/lessons/cards/")), n = d.lessons.length; assert.equal(n, cards.length); assert.ok(n > 30);
  for (const x of d.lessons) { assert.ok(cards.includes(x.card), x.slug); assert.ok(x.title && x.short && x.try, x.slug); assert.doesNotMatch(x.card, /memo|census/, "those two heads are only an outline, so it looks like glasses on their own"); }
  assert.equal(C.EACH, 32); let was = null; for (let s = 0; s < n * C.EACH * 2; s++) { const k = C.lesson(s * 1000, n); if (was) assert.ok((k.i === was.i && k.part >= was.part) || (k.i === (was.i + 1) % n && k.part === 0 && was.part === 2), `at ${s}`); was = k; }
  assert.equal((await stat(at("tv/lessons/cards/" + cards[0]))).size > 2000, true);
});

test("one leaf a day, at midnight in el segundo", () => {
  assert.equal(C.plant(Date.UTC(2026, 11, 24, 23)).leaves, 123); assert.equal(C.plant(Date.UTC(2026, 11, 25, 7, 59, 59)).leaves, 123); assert.equal(C.plant(Date.UTC(2026, 11, 25, 8)).leaves, 124); assert.equal(C.plant(Date.UTC(2026, 11, 25, 7, 59, 0)).left, 60);
  assert.deepEqual([C.long(5), C.long(60), C.long(3 * 3600 + 61)], ["5 s", "1 min", "3 h 1 min"]);
});

test("the window's times are the ones on its own page, and then it's christmas day every day", async () => {
  const w = await text("window/index.html"), rows = [...w.matchAll(/<li data-at="(\d+)"><time>[^<]+<\/time><b>([^<]+)<\/b>/g)].map((m) => [+m[1], m[2]]); assert.deepEqual(plain(C.TWO), rows);
  assert.equal(C.coming(rows[0][0] * 1000 - 90000), "the sun goes down, in 1 min"); const u = C.LIST[1].until; assert.equal(u, rows.at(-1)[0] * 1000);
  assert.equal(C.get(2, u - 1).id, "window"); const c = C.get(2, u); assert.deepEqual([c.id, c.n, c.name, c.src], ["again", 2, "the window", "again/"]); assert.equal(C.get(3, u).id, "track"); assert.equal(C.get(0, u), undefined);
  assert.equal(C.coming(u + 1000), "the box gets opened, in 8 h 29 min"); assert.equal(C.coming(u + 3 * 864e5 + 17 * 36e5), "cows, again, in 12 min"); assert.equal(C.again(u + 5000, u / 1000), u / 1000 - 86395);
});

test("it asks nobody for anything but the channels, and the small print's there", async () => {
  for (const f of ["tv/index.html", "tv/again/index.html", "tv/train/index.html", "tv/lessons/index.html", "tv/plant/index.html"]) for (const m of (await text(f)).matchAll(/<(?:script|link|img|iframe|video)[^>]*(?:src|href)="([^"]+)"/g)) assert.doesNotMatch(m[1], /^(https?:)?\/\//, `${f} asks for ${m[1]}`);
  const out = (js + chan + await text("tv/train/train.js") + await text("tv/again/again.js") + await text("tv/lessons/lessons.js") + await text("tv/plant/plant.js")).match(/https?:\/\/[^"' )]+/g); assert.deepEqual([...new Set(out)].sort(), ["https://elsegundo.xyz/university/noun-school/", "https://live.officenoun.pages.dev/live/"]);
  assert.doesNotMatch(js + chan, /localStorage|document\.cookie|innerHTML/); assert.match(page, /memecoin this office made\. It entitles you to nothing, and you could lose all/); assert.match(page, /there’s no betting/); assert.doesNotMatch(page, /\bbuy\b|pump/i);
  assert.doesNotMatch(page, /\/(lamp|sky|desks|lights)\//, "the lamps stay away from the coin"); assert.match(css, /prefers-reduced-motion/);
});
