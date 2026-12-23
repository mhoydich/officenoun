import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { carbon, title, SHORTWAVE } from "../scripts/carbon.mjs";
import { buildWire, stamps, when, wirePage, CHAIN } from "../scripts/wire.mjs";

const root = new URL("..", import.meta.url).pathname, site = "https://officenoun.xyz";
const list = JSON.parse(readFileSync(path.join(root, "data/wire.json"), "utf8"));
const later = Date.parse("2027-01-01T00:00:00Z");
const fresh = () => list.map((e) => ({ ...e, copies: {} }));
const quiet = { log: () => {}, wait: async () => {} };

function fake() {
  const calls = [];
  let n = 0;
  const fetch = async (url, options = {}) => {
    calls.push({ url, method: options.method ?? "GET", body: options.body && JSON.parse(options.body) });
    n += 1;
    const answer = url === SHORTWAVE ? { ok: true, post: { id: `post-${n}` } } : url.startsWith(`${CHAIN}/tx/`) ? { status: "included", height: 21371 } : { tx_hash: n.toString(16).padStart(64, "0") };
    return new Response(JSON.stringify(answer));
  };
  return { calls, fetch };
}

test("every post is fit to send", () => {
  assert.ok(list.length >= 8);
  assert.equal(new Set(list.map((e) => e.id)).size, list.length);
  for (const e of list) {
    assert.match(e.id, /^[a-z0-9-]{8,60}$/);
    assert.match(e.at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/);
    assert.ok(Number.isFinite(Date.parse(e.at)), e.id);
    assert.ok(e.short && e.short.length <= 280, e.id);
    assert.ok(e.text && Buffer.byteLength(e.text) <= 1900, `${e.id}: the chain takes 2048 bytes and adds a line`);
    assert.match(e.picture, /^https:\/\//);
    assert.ok(e.alt?.trim(), e.id);
    assert.ok(title(e.text) && Buffer.byteLength(title(e.text)) <= 200, e.id);
    assert.doesNotMatch(e.text + e.short + e.alt, /—|\bmike\b/i, e.id);
  }
});

test("the page shows all of them, newest first, and nothing plays by itself", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "wire-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await buildWire(root, dir, site, later);
  const html = await readFile(path.join(dir, "wire/index.html"), "utf8");
  const ids = [...html.matchAll(/<article id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, [...list].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).map((e) => e.id));
  assert.equal(html.match(/<img [^>]*alt="[^"]+"|<video [^>]*aria-label="[^"]+"/g).length, list.length);
  assert.equal(html.match(/<video controls muted /g).length, list.filter((e) => e.film).length);
  assert.doesNotMatch(html, /autoplay|—|<article[^>]* hidden/);
  assert.match(html, /test network\. it has no value and it can be reset/);
  const feed = JSON.parse(await readFile(path.join(dir, "wire/feed.json"), "utf8"));
  assert.equal(feed.version, "https://jsonfeed.org/version/1.1");
  assert.equal(feed.items.length, list.length);
  for (const item of feed.items) assert.ok(item.id && item.content_text && item.date_published);
});

test("a post whose time hasn't come is hidden and out of the feed", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "wire-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const first = Math.min(...list.map((e) => Date.parse(e.at)));
  await buildWire(root, dir, site, first);
  const html = await readFile(path.join(dir, "wire/index.html"), "utf8");
  assert.equal(html.match(/<article[^>]* hidden>/g).length, list.length - 1);
  assert.equal(JSON.parse(await readFile(path.join(dir, "wire/feed.json"), "utf8")).items.length, 1);
});

test("stamps link to the copies, and words can't turn into markup", () => {
  assert.deepEqual(stamps({}), []);
  assert.deepEqual(stamps({ chain: { tx: "a".repeat(64), block: 21371 } }), [["block 21,371", `${CHAIN}/block/21371`]]);
  assert.deepEqual(stamps({ x: "javascript:alert(1)" }), [["x", null]]);
  assert.equal(when("2026-12-23T10:00:25-08:00"), "december 23, 10:00 am pacific");
  assert.doesNotMatch(wirePage([{ ...list[0], text: "<script>x</script>", alt: '"><img src=x>' }], site, later), /<script>x|<img src=x/);
});

test("a dry run sends nothing", async () => {
  const { calls, fetch } = fake(), entries = fresh();
  assert.deepEqual(await carbon(entries, { ...quiet, now: later, fetch }), { sent: [], failed: [] });
  assert.equal(calls.length, 0);
  assert.ok(entries.every((e) => !Object.keys(e.copies).length));
});

test("each copy goes once, twenty seconds apart, and a second run sends nothing", async () => {
  const { calls, fetch } = fake(), entries = fresh(), waits = [];
  const first = await carbon(entries, { ...quiet, send: true, now: later, fetch, wait: async (ms) => waits.push(ms) });
  assert.equal(first.sent.length, list.length * 2);
  const posts = calls.filter((c) => c.method === "POST");
  assert.equal(posts.length, list.length * 2);
  assert.equal(waits.filter((ms) => ms >= 20000).length, posts.length - 1);
  assert.deepEqual(Object.keys(posts[0].body).sort(), ["noun", "text", "via", "who"]);
  assert.deepEqual(Object.keys(posts[1].body).sort(), ["body", "bot", "idempotency_key", "media_uri", "title"]);
  assert.equal(entries[0].copies.chain.block, 21371);
  const before = calls.length;
  assert.deepEqual(await carbon(entries, { ...quiet, send: true, now: later, fetch }), { sent: [], failed: [] });
  assert.equal(calls.length, before);
});

test("posts from the future wait", async () => {
  const { calls, fetch } = fake();
  await carbon(fresh(), { ...quiet, send: true, now: 0, fetch });
  assert.equal(calls.length, 0);
});

test("a request that fails leaves its copy empty and isn't tried again", async () => {
  let posts = 0;
  const entries = fresh();
  const fetch = async () => { posts += 1; return new Response("slow down", { status: 429 }); };
  const { sent, failed } = await carbon(entries, { ...quiet, send: true, now: later, fetch });
  assert.deepEqual([sent.length, failed.length, posts], [0, 2, 2]);
  assert.ok(entries.every((e) => !e.copies.shortwave && !e.copies.chain));
});
