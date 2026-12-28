import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  buildPaidWire,
  buildStats,
  caseStudyPage,
  mediaKitPage,
  paidCatalog,
  paidFeed,
  paidWirePage,
  validatePaidWire,
} from "../scripts/paid-wire.mjs";
import {
  buildAdSpec,
  buildBriefText,
  computeQuote,
  routeChannels,
  safeHttpsUrl,
  splitThreadPosts,
} from "../public/wire/broadcast.js";

const root = path.resolve(import.meta.dirname, "..");
const site = "https://officenoun.xyz";
const data = JSON.parse(readFileSync(path.join(root, "data/paid-wire.json"), "utf8"));
const wireList = JSON.parse(readFileSync(path.join(root, "data/wire.json"), "utf8"));
const everywhereList = JSON.parse(readFileSync(path.join(root, "data/everywhere.json"), "utf8"));
const thousand = JSON.parse(readFileSync(path.join(root, "data/thousand.json"), "utf8"));
const stats = buildStats(data, wireList, everywhereList);

test("paid-wire data stays honest, safe, and grounded in repo receipts", () => {
  assert.equal(validatePaidWire(data), true);
  assert.equal(data.checkout, null);
  assert.equal(data.paymentsAccepted, false);
  assert.equal(data.x402Released, false);

  const totalFromThousand = thousand.ours.reduce((s, r) => s + Number(r.paid.replace("$", "")), 0);
  assert.equal(stats.totalAdSpendUsd, totalFromThousand);
  assert.equal(stats.totalAdSpendUsd, 448);
  assert.equal(stats.wireEntries, wireList.length);
  assert.equal(stats.liveEverywhere, everywhereList.filter((e) => e.state === "live").length);

  for (const t of data.talent) {
    const svg = readFileSync(path.join(root, "public", t.svg), "utf8");
    assert.match(svg, /viewBox="0 0 320 320"/, `${t.id} must be a whole Noun`);
  }

  for (const pkg of data.packages) assert.equal(pkg.checkout, null);
  assert.throws(() => validatePaidWire({ ...data, checkout: "live" }), /checkout null/);
  assert.throws(() => validatePaidWire({ ...data, paymentsAccepted: true }), /paymentsAccepted false/);
  assert.throws(() => validatePaidWire({ ...data, boardUrl: "javascript:alert(1)" }), /invalid boardUrl/);
});

test("sample threads stay within 280 characters and enforce coin quarantine", () => {
  for (const key of ["nonCoinThread", "coinThread"]) {
    const sample = data.examples[key];
    for (const post of sample.posts) {
      assert.ok(post.text.length <= 280, `${key} ${post.no} exceeds 280 chars: ${post.text.length}`);
    }
  }
  assert.equal(data.examples.coinThread.distribution, "wire-and-x");
  for (const blocked of ["office-tv-chyron", "the-loom", "shortwave", "pointcast-chain", "linkedin", "the-walls"]) {
    assert.equal(data.examples.coinThread.routes[blocked], "blocked", `${blocked} must be blocked for coin threads`);
  }
  assert.equal(data.examples.nonCoinThread.routes["the-walls"], "blocked");
});

test("configurator helpers enforce https URLs, coin locks, and proposed pricing", () => {
  assert.equal(safeHttpsUrl("https://example.org/test"), "https://example.org/test");
  assert.equal(safeHttpsUrl(""), "");
  for (const bad of ["javascript:alert(1)", "http://example.org", "https://u:p@example.org", "data:text/html,hi"]) {
    assert.equal(safeHttpsUrl(bad), null, bad);
  }

  const normalQuote = computeQuote(data, { packageId: "thread-pack", addonIds: ["ticker-bug"], coin: false });
  assert.equal(normalQuote.totalUsd, 115);
  assert.equal(normalQuote.distribution, "all-eligible");

  const coinQuote = computeQuote(data, { packageId: "air-break", addonIds: ["ticker-bug"], coin: true });
  assert.equal(coinQuote.totalUsd, 150);
  assert.equal(coinQuote.distribution, "wire-and-x");
  assert.ok(coinQuote.coinWarning.length > 0);

  const routed = routeChannels(data.channels, ["the-wire", "x-thread", "shortwave", "pointcast-chain", "linkedin", "the-floor"], { coin: true });
  const byId = new Map(routed.map((r) => [r.id, r.routeState]));
  assert.equal(byId.get("the-wire"), "on");
  assert.equal(byId.get("x-thread"), "on");
  assert.equal(byId.get("shortwave"), "blocked");
  assert.equal(byId.get("pointcast-chain"), "blocked");
  assert.equal(byId.get("linkedin"), "blocked");
  assert.equal(byId.get("the-floor"), "manual");

  const posts = splitThreadPosts({ sponsor: "Demo", disclosure: "#ad", headline: "Test", copy: "Hello", url: "https://example.org", coin: true });
  assert.equal(posts.length, 3);
  assert.match(posts[1].text, /wire-and-x/);
  assert.match(posts[1].text, /lose everything/);

  const brief = buildBriefText({
    config: { sponsor: "Demo", disclosure: "paid wire", headline: "H", ticker: "T", copy: "C", talent: "phone", accent: "red", coin: true },
    quote: coinQuote,
    routed,
    validatedUrl: "https://example.org",
  });
  assert.match(brief, /pilot request only/i);
  assert.match(brief, /wire-and-x/);

  const spec = buildAdSpec({
    data,
    config: { sponsor: "Demo", disclosure: "paid wire", headline: "H", ticker: "T", copy: "C", talent: "phone", accent: "red", coin: true },
    quote: coinQuote,
    routed,
    validatedUrl: "https://example.org",
  });
  assert.equal(spec.checkout, null);
  assert.equal(spec.paymentsAccepted, false);
});

test("generated pages, catalog, and feed render cleanly with zero forms, trackers, or fake claims", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "paid-wire-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await buildPaidWire(root, dir, site);

  const paidHtml = await readFile(path.join(dir, "wire/paid/index.html"), "utf8");
  const receiptHtml = await readFile(path.join(dir, "wire/paid/receipt/index.html"), "utf8");
  const agentMd = await readFile(path.join(dir, "wire/paid/agent.md"), "utf8");
  const kitHtml = await readFile(path.join(dir, "wire/media-kit/index.html"), "utf8");
  const sampleSlate = await readFile(path.join(dir, "wire/media-kit/sample-slate-1280x720.svg"), "utf8");
  const sampleThread = await readFile(path.join(dir, "wire/media-kit/sample-thread.md"), "utf8");
  const caseHtml = await readFile(path.join(dir, "wire/case-study/index.html"), "utf8");
  const catalog = JSON.parse(await readFile(path.join(dir, "wire/paid/catalog.json"), "utf8"));
  const feed = JSON.parse(await readFile(path.join(dir, "wire/paid/feed.json"), "utf8"));

  for (const html of [paidHtml, receiptHtml, kitHtml, caseHtml]) {
    assert.doesNotMatch(html, /<form|type="submit"|autoplay|innerHTML|—/);
    const visibleText = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(visibleText, /!/, "keep plain copy free of exclamation marks");
    assert.doesNotMatch(html, /googletagmanager|analytics\.js|facebook\.net/i);
    assert.match(html, /href="\/wire\/broadcast\.css"/);
    assert.match(html, /src="\/wire\/broadcast\.js"/);
    assert.match(html, /No payments collected/i);
    assert.match(html, /wire-and-x/);
  }
  assert.match(paidHtml, /data-configurator/);
  assert.match(paidHtml, /href="\/countersign\/"/);
  assert.match(receiptHtml, /SAMPLE-001/);
  assert.match(receiptHtml, /Zero paid wire runs have been published yet/);
  assert.match(agentMd, /officenoun\.paid-wire-brief\/v1/);
  assert.match(sampleSlate, /width="1280" height="720"/);
  assert.match(sampleSlate, /viewBox="0 0 320 320"/);
  assert.match(sampleThread, /## 1\/3/);
  assert.match(kitHtml, /Channel 4 \(Daniel Fitzhugh\)/);
  assert.match(kitHtml, /Gmail and Google Drive are not connected/i);
  assert.match(caseHtml, /block 0224/i);
  assert.match(caseHtml, /\$448/);
  assert.equal(catalog.checkout, null);
  assert.equal(catalog.paymentsAccepted, false);
  assert.equal(catalog.stats.totalAdSpendUsd, 448);
  assert.equal(feed.version, "https://jsonfeed.org/version/1.1");
  assert.deepEqual(feed.items, []);
  assert.equal(feed._officenoun.example_item._officenoun.sample, true);

  // Confirm embedded JSON safely escapes script tags.
  const evil = structuredClone(data);
  evil.rules[0] = "</script><img src=x onerror=alert(1)>";
  for (const html of [paidWirePage(evil, site, stats), mediaKitPage(evil, site, stats), caseStudyPage(evil, site, stats)]) {
    assert.doesNotMatch(html, /<img src=x onerror=alert\(1\)>/);
  }
  assert.equal(paidCatalog(data, site, stats).x402Released, false);
  assert.equal(paidFeed(data, site)._officenoun.paymentsAccepted, false);
});

test("broadcast.js stays DOM-safe and free of network calls", () => {
  const js = readFileSync(path.join(root, "public/wire/broadcast.js"), "utf8");
  assert.doesNotMatch(js, /innerHTML|outerHTML|document\.write|eval\(|new Function|\bfetch\(|XMLHttpRequest/);
});
