import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { carbon, short, takes, title, SHORTWAVE, SHORTWAVE_SPEC } from "../scripts/carbon.mjs";
import { buildWire, stamps, when, wirePage, yard, CHAIN, CHAIN_NET, GENESIS, wireRss, wireFeed, validateWire } from "../scripts/wire.mjs";

const root = new URL("..", import.meta.url).pathname, site = "https://officenoun.xyz";
const list = JSON.parse(readFileSync(path.join(root, "data/wire.json"), "utf8"));
const later = Date.parse("2027-01-01T00:00:00Z");
const fresh = () => list.map((e) => ({ ...e, copies: {} }));
const quiet = { log: () => {}, wait: async () => {} };

const PICTURES = "One picture a post, on one of these hosts exactly: pointcast.xyz, officenoun.xyz, live.officenoun.pages.dev.";
function fake({ spec = { api: { pictures: PICTURES } }, chain, included = true } = {}) {
  const calls = [];
  let n = 0;
  const fetch = async (url, options = {}) => {
    calls.push({ url, method: options.method ?? "GET", body: options.body && JSON.parse(options.body) });
    if (url === SHORTWAVE_SPEC) return new Response(JSON.stringify(spec));
    if (url.startsWith(`${CHAIN}/tx/`)) return new Response(JSON.stringify(included ? { status: "included", height: 21371 } : { status: "pending" }));
    n += 1;
    if (url !== SHORTWAVE && chain) return chain();
    return new Response(JSON.stringify(url === SHORTWAVE ? { ok: true, post: { id: `post-${n}` } } : { tx_hash: n.toString(16).padStart(64, "0") }));
  };
  return { calls, fetch };
}
const posts = (calls) => calls.filter((c) => c.method === "POST");
const waves = (calls) => calls.filter((c) => c.url === SHORTWAVE);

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
  const tx = "a".repeat(64);
  assert.equal(yard(tx), `https://pointcast.xyz/chain/yard/?api=https://pointcast-devnet.mhoydich.workers.dev&genesis=${GENESIS}&verifier=/chain/yard/verifier&tx=${tx}`);
  assert.deepEqual(stamps({ chain: { tx, block: 21371 } }), [["block 21,371", yard(tx)]]);
  assert.deepEqual(stamps({ chain: { tx } }), [["on the chain", yard(tx)]]);
  assert.deepEqual(stamps({ chain: { tx: "nope", block: 5 } }), []);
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

test("the Floor teaser is on the wire and both feeds, with no automatic social copies", async () => {
  const entry = list.find((e) => e.id === "2026-12-28-five-doors");
  assert.equal(entry.distribution, "wire-and-x");
  assert.equal(entry.link, site + "/live/floor/");
  assert.equal(entry.film, site + "/live/clips/five-doors.mp4");
  assert.equal(entry.short, entry.text.replaceAll("\n\n", " ") + " " + entry.link);
  assert.match(entry.short, /hold some and receive creator fees/);
  for (const url of [entry.picture, entry.film]) assert.ok(readFileSync(path.join(root, "public", new URL(url).pathname)).length);
  assert.ok(wirePage([entry], site, later).includes(entry.film));
  assert.ok(wireRss([entry], site, later).includes(entry.film));
  assert.equal(wireFeed([entry], site, later).items[0].attachments[0].url, entry.film);
  const { calls, fetch } = fake(), logs = [];
  const invalid = { ...entry, distribution: "unknown" };
  assert.throws(() => validateWire([invalid]), /invalid distribution/);
  for (const send of [false, true]) {
    await carbon([entry, invalid], { ...quiet, send, now: later, fetch, log: (s) => logs.push(s) });
  }
  assert.deepEqual(calls, []);
  assert.deepEqual(logs, []);
});

test("each eligible copy goes once and saving its receipts keeps restricted posts intact", async () => {
  const { calls, fetch } = fake(), entries = fresh(), waits = [];
  const allowed = entries.filter((e) => !e.distribution);
  let saved;
  const first = await carbon(entries, { ...quiet, send: true, now: later, fetch, wait: async (ms) => waits.push(ms), save: async (rows) => { saved = structuredClone(rows); } });
  assert.deepEqual(saved, entries);
  assert.ok(saved.filter((e) => e.distribution).every((e) => !Object.keys(e.copies).length));
  assert.equal(first.sent.length, allowed.length * 2);
  assert.equal(calls[0].url, SHORTWAVE_SPEC);
  const sent = posts(calls);
  assert.equal(sent.length, allowed.length * 2);
  assert.equal(waits.filter((ms) => ms >= 20000).length, sent.length - 1);
  sent.forEach((c, i) => assert.equal(c.url, i % 2 ? SHORTWAVE : `${CHAIN}/bot/post`));
  assert.deepEqual(Object.keys(sent[0].body).sort(), ["body", "bot", "idempotency_key", "media_uri", "title"]);
  assert.deepEqual(Object.keys(sent[1].body).sort(), ["alt", "chain", "image", "noun", "text", "via", "who"]);
  assert.deepEqual(sent[1].body.chain, { net: CHAIN_NET, block: 21371, tx: "1".padStart(64, "0") });
  assert.equal(sent[1].body.image, sent[0].body.media_uri);
  for (const c of waves(calls)) assert.ok([...c.body.alt].length <= 300 && c.body.text.length <= 280);
  const before = calls.length;
  assert.deepEqual(await carbon(entries, { ...quiet, send: true, now: later, fetch }), { sent: [], failed: [] });
  assert.equal(calls.length, before);
});

test("no shortwave copies until it says it takes pictures, and the stamp is still there next time", async () => {
  const before = fake({ spec: { api: { write: "text" } } }), entries = fresh().slice(0, 1);
  const first = await carbon(entries, { ...quiet, send: true, now: later, fetch: before.fetch });
  assert.deepEqual(first.sent.map((s) => s.name), ["chain"]);
  assert.equal(waves(before.calls).length, 0);
  assert.equal(entries[0].copies.shortwave, undefined);
  const after = fake();
  await carbon(entries, { ...quiet, send: true, now: later, fetch: after.fetch });
  assert.equal(posts(after.calls).length, 1);
  assert.equal(waves(after.calls)[0].body.chain.block, 21371);
});

test("without a block, shortwave goes anyway, with no stamp", async () => {
  for (const how of [{ included: false }, { chain: () => new Response("no", { status: 500 }) }]) {
    const { calls, fetch } = fake(how), entries = fresh().slice(0, 1);
    await carbon(entries, { ...quiet, send: true, now: later, fetch });
    assert.equal(waves(calls).length, 1);
    assert.equal(waves(calls)[0].body.chain, undefined);
    assert.ok(waves(calls)[0].body.image);
    assert.ok(entries[0].copies.shortwave);
  }
});

test("pictures only from listed hosts, and alt text fits", async () => {
  assert.ok(takes(PICTURES, "https://live.officenoun.pages.dev/a.png"));
  assert.ok(!takes(PICTURES, "https://example.com/a.png"));
  assert.ok(!takes(PICTURES, "https://pages.dev/a.png"));
  assert.ok(!takes(PICTURES, "https://officenoun.xyz/a.svg"));
  assert.equal(short("a  b"), "a b");
  assert.ok([...short("noun ".repeat(100))].length <= 300 && short("noun ".repeat(100)).endsWith("noun"));
  const { calls, fetch } = fake();
  await carbon([{ ...fresh()[0], picture: "https://example.com/a.png" }], { ...quiet, send: true, now: later, fetch });
  assert.equal(waves(calls)[0].body.image, undefined);
  assert.equal(waves(calls)[0].body.alt, undefined);
});

test("an x copy is a link to one of our own posts", () => {
  const x = list.map((e) => e.copies?.x).filter(Boolean);
  assert.ok(x.length >= 3);
  for (const url of x) assert.match(url, /^https:\/\/x\.com\/officenoun\/status\/\d{16,20}$/);
});

test("posts from the future wait", async () => {
  const { calls, fetch } = fake();
  await carbon(fresh(), { ...quiet, send: true, now: 0, fetch });
  assert.equal(calls.length, 0);
});

test("a request that fails leaves its copy empty and isn't tried again", async () => {
  let asked = 0;
  const entries = fresh();
  const fetch = async () => { asked += 1; return new Response("slow down", { status: 429 }); };
  const { sent, failed } = await carbon(entries, { ...quiet, send: true, now: later, fetch });
  assert.deepEqual([sent.length, failed.length, asked], [0, 1, 2]);
  assert.ok(entries.every((e) => !e.copies.shortwave && !e.copies.chain));
});

test("the rss feed carries the same posts, with pictures, and nothing early", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "wire-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await buildWire(root, dir, site, later);
  const xml = await readFile(path.join(dir, "wire/feed.xml"), "utf8");
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<rss version="2\.0"/);
  assert.equal(xml.match(/<item>/g).length, list.length);
  assert.equal(xml.match(/<enclosure url="https:[^"]+" length="0" type="image\/(png|jpeg|gif)"\/>/g).length, list.length);
  assert.equal(xml.match(/medium="video"/g).length, list.filter((e) => e.film).length);
  assert.doesNotMatch(xml, /&(?!amp;|lt;|gt;|quot;)/);
  assert.match(await readFile(path.join(dir, "wire/index.html"), "utf8"), /type="application\/rss\+xml"[^>]*href="\/wire\/feed\.xml"/);
  const tricky = wireRss([{ ...list[0], text: "a <b> & \"c\"" }], site, later);
  assert.match(tricky, /<title>a &lt;b&gt; &amp; &quot;c&quot;<\/title>/);
  assert.doesNotMatch(tricky, /<b>/);
  assert.equal(wireRss(list, site, 0).includes("<item>"), false);
});

test("the site's first feed address carries the wire too, without the posts that stay on the wire and X", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "wire-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await buildWire(root, dir, site, later);
  const xml = await readFile(path.join(dir, "feed.xml"), "utf8"), out = list.filter((e) => e.distribution !== "wire-and-x");
  assert.match(xml, /<title>Office Noun<\/title>/); assert.match(xml, /href="https:\/\/officenoun\.xyz\/feed\.xml" rel="self"/);
  assert.equal(xml.match(/<item>/g).length, out.length);
  for (const e of list) assert.equal(xml.includes(`/wire/#${e.id}<`), out.includes(e), e.id);
});
