import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildReceipts, receiptPage, waited, wallPage, when } from "../scripts/receipts.mjs";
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
