import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile, access } from "node:fs/promises";
const at = (p) => new URL("../public/" + p, import.meta.url), read = (p) => readFile(at(p), "utf8");
const load = async () => { const c = vm.createContext({ module: { exports: {} } }); vm.runInContext(await read("network/network.js"), c); return c.module.exports; };

test("28 stops, on the map and in the lists, and each has a thread of its own", async () => {
  const html = await read("network/index.html"), map = html.slice(html.indexOf('<svg class="map"'), html.indexOf('<div class="cars">')), lists = html.slice(html.indexOf('<div class="lines">'), html.indexOf('<div class="more">'));
  const a = [...map.matchAll(/<a href="(https:[^"]+)" data-stop="([^"]+)"/g)].filter((m) => m[2] !== "hub"), b = [...lists.matchAll(/<li data-stop="([^"]+)"><a href="(https:[^"]+)">/g)]; assert.equal(a.length, 28); assert.deepEqual(a.map((m) => m[2]), b.map((m) => m[1]));
  for (const m of b) { assert.equal(m[2], "https://" + m[1]); assert.match(m[1], /^(officenoun|pointcast|elsegundo|nounsmoney)\.xyz\//); assert.ok(lists.includes("https://pointcast.xyz/loom?to=" + encodeURIComponent(m[2]))); } assert.equal(new Set(b.map((m) => m[1])).size, 28);
});
test("riders are pictures, never names", async () => {
  const html = await read("network/index.html"), js = await read("network/network.js"), png = await readFile(at("network/riders.png")); assert.equal(png.readUInt32BE(16), 17 * 32); assert.equal(new Set([...html.matchAll(/data-rider="(\d+)"/g)].map((m) => m[1])).size, 17);
  assert.doesNotMatch(html.replace(/@officenoun/g, ""), /@[A-Za-z_]\w/); assert.doesNotMatch(js.replace(/@officenoun/g, ""), /@[A-Za-z_]\w/); assert.doesNotMatch(js, /localStorage|innerHTML|sendBeacon/); assert.match(html, /want off, say so/);
});
test("a stop lights up for a day, and slashes don't matter", async () => {
  const { key, fresh, seat } = await load(), now = Date.parse("2026-12-23T00:00:00Z"); assert.equal(key("https://officenoun.xyz/card/"), key("officenoun.xyz/card")); assert.equal(key("https://pointcast.xyz/loom?to=x"), "pointcast.xyz/loom");
  const m = fresh([{ kind: "url", address: "https://officenoun.xyz/card", updatedAt: "2026-12-22T20:00:00Z", count: 2 }, { kind: "url", address: "https://officenoun.xyz/memo", updatedAt: "2026-12-20T20:00:00Z", count: 9 }, { kind: "topic", address: "#loom", updatedAt: "2026-12-22T20:00:00Z", count: 4 }], now); assert.deepEqual({ ...m }, { "officenoun.xyz/card": 2 }); assert.deepEqual({ ...fresh(null, now) }, {}); assert.equal(seat(0), "first car, window seat on the left"); assert.equal(seat(16), "sixth car, middle seat");
});
test("the network has its pictures", async () => { for (const f of ["poster.png", "card.jpg", "riders.png", "network.css"]) await access(at("network/" + f)); });
