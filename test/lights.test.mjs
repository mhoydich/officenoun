import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8");
const box = { window: {} }; vm.runInNewContext(await read("lights/plan.js"), box); const P = box.window.OfficeLights;

test("a thousand windows, each with one place in line, and the towers add up", async () => {
  assert.equal(P.order.length, 1000); assert.equal(new Set(P.order).size, 1000); assert.equal(Math.min(...P.order), 0); assert.equal(Math.max(...P.order), 999);
  assert.match(await read("lights/lights.js"), /\[\[16, 10\], \[26, 15\], \[30, 15\]\]/); assert.equal(16 * 10 + 26 * 15 + 30 * 15, 1000);
});

test("the address is the office's own, and the page owns up", async () => {
  const list = JSON.parse(await read("market/coins.json")).coins, html = await read("lights/index.html");
  assert.equal(P.mint, list.find((c) => c.ticker === "OFFICENOUN").mint); assert.ok(html.includes(`<code>${P.mint}</code>`));
  assert.match(html, /entitles you to nothing/); assert.match(html, /you could lose all/); assert.match(html, /trades it on a timer/); assert.match(html, /The office holds some/);
});
