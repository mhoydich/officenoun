import assert from "node:assert/strict"; import { test } from "node:test"; import { access, readFile } from "node:fs/promises";
const text = (p) => readFile(new URL("../" + p, import.meta.url), "utf8");
test("a wrong address gets our own page, and everything on it is somewhere", async () => {
  const page = await text("public/404.html"), links = [...page.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  assert.match(page, /<meta name="robots" content="noindex">/); /* one script, and all it knows is what's moved */ assert.doesNotMatch(page.replace('<script src="/404.js"></script>', ""), /<script|market|coin/i); assert.match(page, /alt="[^"]{20,}"/);
  assert.ok(links.length > 5);
  for (const to of links) { assert.match(to, /^\//, "it's shown at any address, so nothing on it can be relative"); if (to !== "/" && to !== "/llms.txt") await access(new URL("../public" + (to.endsWith("/") ? to + "index.html" : to), import.meta.url)); }
  assert.match(await text("scripts/build.mjs"), /entry\.name !== "404\.html"/, "no dock and no counter on it");
});
test("the market has its five real addresses before any script runs", async () => {
  const page = await text("public/market/index.html"), { active_desks } = JSON.parse(await text("public/market/desks.json"));
  assert.equal(active_desks.length, 5);
  for (const d of active_desks) assert.ok(page.includes(`<strong>${d.chain}</strong><span class="desk-sub">$${d.ticker}</span></td><td colspan="7"><code>${d.address}</code>`), d.chain);
});
test("the coin's page says it sends nothing, so the build leaves it alone", async () => {
  assert.match(await text("src/desk.template.html"), /connects to nothing, sends nothing/); assert.match(await text("scripts/build.mjs"), /const UNSEEN = new Set\(\[[^\]]*"desk"/);
});
