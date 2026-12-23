import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import vm from "node:vm";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8");
vm.runInThisContext("globalThis.window=globalThis"); vm.runInThisContext(await read("certificates/coins.js")); vm.runInThisContext(await read("certificates/cert.js"));
const coins = globalThis.OfficeCertificates, C = globalThis.OfficeCertificate;

test("every address on the page matches the office's own coin list", async () => {
  const list = JSON.parse(await read("market/coins.json")).coins, html = await read("certificates/index.html");
  assert.equal(coins.length, 5);
  for (const c of coins) { const m = list.find((x) => x.ticker === c.ticker); assert.equal(m.mint, c.mint); assert.equal(m.name, c.name); assert.ok(html.includes(`<code>${c.mint}</code>`)); assert.ok(html.includes(`data-copy="${c.mint}"`)); assert.ok(C.svg(c).includes(c.mint)); await access(new URL(`../public/certificates/${c.ticker.toLowerCase()}.png`, import.meta.url)); }
});

test("the engraving follows the address, down to one letter", () => {
  const seen = new Set();
  for (const c of coins) { assert.deepEqual(C.plan(c.mint), C.plan(c.mint)); seen.add(JSON.stringify(C.plan(c.mint))); const near = c.mint.slice(0, -1) + (c.mint.endsWith("8") ? "9" : "8"); seen.add(JSON.stringify(C.plan(near))); }
  assert.equal(seen.size, 10);
});

test("the certificates promise nothing and own up to the timer", async () => {
  const html = await read("certificates/index.html");
  for (const c of coins) { const s = C.svg(c); assert.match(s, /entitles you to<\/text><text[^>]*>nothing</); assert.match(s, /office itself, on a timer/); }
  assert.match(html, /4\.7 cents every five minutes, split between the five\. It's us, not a crowd/); assert.doesNotMatch(html, /is making small trades/); assert.match(html, /not advice/); assert.doesNotMatch(html, /guarantee|undervalued|100x/i);
});
