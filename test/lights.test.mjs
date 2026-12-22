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

test("the song only ever plays lit windows, and one new light can change it", async () => {
  const b = {}; vm.createContext(b); vm.runInContext("var window=globalThis;" + "delete globalThis.document;", b); vm.runInContext(await read("lights/song.js"), b); const Song = b.OfficeSong, rank = []; P.order.forEach((w, i) => { rank[w] = i + 1; });
  const play = (n) => { const out = []; for (let s = 0; s < Song.STEPS * Song.FLOORS; s++) for (const x of Song.notes(s, (k) => rank[k] <= n)) { assert.ok(x.k >= 0 && x.k < 1000 && rank[x.k] <= n); out.push(s + ":" + x.k); } return out; };
  assert.equal(play(0).length, 0); const a = play(343), z = play(1000); assert.ok(a.length > 200 && a.length < 500, String(a.length)); assert.ok(z.length > 900); assert.ok(new Set(z.map((x) => x.split(":")[1])).size === 1000);
  assert.notDeepEqual(play(344), a);
});
