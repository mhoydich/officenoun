import assert from "node:assert/strict"; import { test } from "node:test"; import { access, readFile } from "node:fs/promises";
const text = (p) => readFile(new URL("../" + p, import.meta.url), "utf8"), page = await text("public/about/index.html");
test("what is office noun: every page it sends you to is there, and every language", async () => {
  const languages = JSON.parse(await text("data/languages.json")).languages.map((l) => "/" + l.code + "/");
  for (const l of languages) assert.ok(page.includes(`href="${l}"`), l);
  for (const [, to] of page.matchAll(/href="(\/[^"#?]*)"/g)) if (to !== "/" && to !== "/llms.txt" && !languages.includes(to)) await access(new URL("../public" + (to.endsWith("/") ? to + "index.html" : to), import.meta.url));
});
test("the coin's address is the office's own, and it says what a coin like this can do to you", async () => {
  const mint = JSON.parse(await text("public/market/coins.json")).coins.find((c) => c.ticker === "OFFICENOUN").mint;
  assert.deepEqual([...page.matchAll(/<code>([^<]+)<\/code>/g)].map((m) => m[1]), [mint]);
  assert.match(page, /We made it, and we hold some\. It promises nothing, and you could lose everything you put in\./); assert.match(page, /ever ask for your wallet’s secret words/); assert.match(page, /isn’t part of Nouns DAO/);
});
test("tonight's five are on the market's list, with who they're not for", async () => {
  const { coins } = JSON.parse(await text("public/market/coins.json")), five = await text("public/five/index.html"), new5 = coins.filter((c) => c.image.includes("/five/")); assert.equal(new5.length, 5);
  for (const c of new5) { assert.ok(five.includes(c.mint), c.name); assert.match(c.blurb, /not offered in mainland china\.$/); await access(new URL("../public" + new URL(c.image).pathname, import.meta.url)); }
  assert.equal(new Set(coins.map((c) => c.mint)).size, coins.length); assert.match(await text("public/market/index.html"), /sixty-three coins/);
});
