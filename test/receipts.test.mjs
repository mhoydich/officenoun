import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildReceipts, film, onAt, receiptPage, waited, wallPage, when } from "../scripts/receipts.mjs";
const root = new URL("..", import.meta.url).pathname, site = "https://officenoun.xyz", list = JSON.parse(readFileSync(path.join(root, "data/receipts.json"), "utf8"));
const MINTS = ["8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu", "As8u7KjSeu2SismVWfz5R9bKWmSim9qWSr9o5MxHitMB"];
test("one receipt each, in order, with nobody's wallet or handle in it", () => {
  assert.ok(list.length >= 153); list.forEach((r, i) => {
    assert.equal(r.n, i + 1); assert.ok(r.name && r.note, `order ${r.n}`); assert.match(r.tx, /^[1-9A-HJ-NP-Za-km-z]{80,90}$/); assert.ok(r.wait === null || r.wait > 0, `order ${r.n}`);
    assert.deepEqual(Object.keys(r).sort(), ["at", "line", "n", "name", "note", "tx", "wait"]); assert.doesNotMatch(r.name + r.note, /@|[1-9A-HJ-NP-Za-km-z]{32,}/, `order ${r.n}`);
  });
  assert.equal(new Set(list.map((r) => r.line)).size, list.length, "nobody shares a line in the phone book"); assert.equal(new Set(list.map((r) => r.note)).size, list.length, "no two are the same");
});
test("the waiting time is said the way a person would say it", () => {
  assert.equal(waited(35), "35 seconds"); assert.equal(waited(61), "1 minute 1 second"); assert.equal(waited(60), "1 minute"); assert.equal(waited(3661), "1 hour 1 minute"); assert.equal(waited(3600), "1 hour"); assert.equal(waited(16371), "4 hours 32 minutes"); assert.equal(waited(null), "");
  assert.equal(when(1798038381), "december 23, 7:06:21 am");
});
test("every page has its own picture, its own words and a way to pass it on", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "receipts-")); t.after(() => rm(dir, { recursive: true, force: true }));
  assert.equal(await buildReceipts(root, dir, site), list.length); const read = (p) => readFile(path.join(dir, "receipts", p, "index.html"), "utf8"), wall = await read("");
  assert.equal(wall.match(/<li data-n=/g).length, list.length); assert.match(wall, /noindex/);
  for (const n of [1, 104, list.length]) {
    const html = await read(String(n)), r = list[n - 1]; assert.match(html, new RegExp(`og:image" content="https://live\\.officenoun\\.pages\\.dev/live/receipts/${n}\\.png"`)); assert.ok(html.includes(`https://solscan.io/tx/${r.tx}`)); assert.match(html, /noindex/); assert.match(html, /nothing to claim and nothing to sign/); assert.match(html, /they promise nothing/); assert.match(html, /not affiliated with Nouns DAO/);
    const left = MINTS.concat(r.tx).reduce((h, x) => h.replaceAll(x, ""), html); assert.doesNotMatch(left, /\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/, "no wallet addresses"); assert.equal(html.includes('rel="prev"'), n > 1); assert.equal(html.includes('rel="next"'), n < list.length);
  }
});
test("a name can't turn into markup", () => {
  const r = { ...list[0], name: '<img src=x onerror="a()">', note: "</p><script>x</script>" }; for (const html of [receiptPage(r, site, 9), wallPage([r, list[1]], site)]) assert.doesNotMatch(html, /<img src=x|<script>x/);
});
test("the page's own picture is there and isn't heavy", () => { assert.ok(statSync(path.join(root, "public/receipts/card.png")).size < 6e5); });
test("everybody gets fifteen seconds, and nobody has to share", () => {
  const fame = JSON.parse(readFileSync(path.join(root, "data/fifteen.json"), "utf8")), mine = Object.entries(fame.slots); assert.ok(mine.length >= 157); assert.equal(new Set(mine.map(([, s]) => s)).size, mine.length); for (const [n, s] of mine) { assert.ok(list[n - 1], `order ${n}`); assert.ok(s > 0 && s < 264); }
  for (const s of fame.shows) assert.equal(Date.parse(s) % 360000, 0, "a reel only changes every six minutes"); const f = { shows: ["2026-12-24T01:00:00.000Z"], slots: { 58: 59 } }; assert.deepEqual(onAt(f, 58), ["2026-12-24T01:14:45.000Z"]); assert.deepEqual(onAt(f, 59), []); assert.deepEqual(onAt(null, 1), []);
  const html = receiptPage(list[57], site, 157, f); assert.match(html, /december 23, at 5:14:45 pm pacific/); assert.ok(html.includes(film(58))); assert.doesNotMatch(receiptPage(list[57], site, 157, null), /fifteen seconds/);
  const late = { ...f, upto: { "2026-12-24T01:00:00.000Z": 50 } }; assert.deepEqual(onAt(late, 58), []); const soon = receiptPage(list[57], site, 157, { ...f, films: 57 }); assert.match(soon, /5:14:45 pm pacific/); assert.ok(!soon.includes(film(58)));
});
