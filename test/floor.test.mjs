import assert from "node:assert/strict"; import { test } from "node:test"; import { readFile } from "node:fs/promises";
import * as paint from "../live-lib/floor/paint.js"; import { schedule, written, piece, know, LIVE, PATIENCE, STALE } from "../live-lib/floor.js"; import reels from "../live-lib/reels/index.js"; import { trade, listed, paired, priced, POOL, COIN, SOL } from "../live-lib/floor/state.js";
const dir = new URL("../public/live/r" + LIVE[0] + "/", import.meta.url), raw = async (f) => { const b = await readFile(new URL(f, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const state = { hour: { in: 314, buys: 4, out: 6, sells: 1 }, price: 0.0000531, change: -4.7, cap: 53054, pool: 7460, day: 10230, sell: [98.57, 891.83, 3133], trades: [{ at: 1000, in: true, usd: 42.1 }, { at: 900, in: false, usd: 6.81 }] };
test("every reel the floor names is there, and it never plays the art hour", () => { for (const s of schedule) { assert.ok(reels[s.reel]); assert.notEqual(s.reel, 9); } });
test("numbers go on every piece of the film, change only the panel, and no byte can look like a start code", async () => {
  const L = paint.letters(await raw("glyphs.bin")), tools = { L, a: new Uint8Array(await raw("a.yuv")), b: new Uint8Array(await raw("b.yuv")) };
  for (const i of [0, 4, 17, 59]) {
    const n = String(i).padStart(3, "0"), was = new Uint8Array(await raw(n + ".ts")), now = await written(was.slice(), await raw(n + ".bin"), tools, state, 1798360000, i), d = new DataView(await raw(n + ".bin")); let ours = 0, other = 0, low = 0;
    const mine = new Uint8Array(was.length); for (let r = 0; r < d.getUint32(0, true); r++) mine.fill(1, d.getUint32(4 + r * 6, true), d.getUint32(4 + r * 6, true) + d.getUint16(8 + r * 6, true));
    for (let k = 0; k < was.length; k++) if (mine[k]) { if (was[k] !== now[k]) ours++; if (now[k] < 4) low++; } else if (was[k] !== now[k]) other++;
    assert.ok(ours > 500, n); assert.equal(other, 0); assert.equal(low, 0); assert.equal(mine.reduce((a, b) => a + b, 0), 2 * 640 * 336 * 1.5);
  }
});
test("a trade is read the right way round", () => {
  const side = (coins, sol) => [{ owner: POOL, mint: COIN, uiTokenAmount: { amount: String(coins * 1e6), decimals: 6 } }, { owner: POOL, mint: SOL, uiTokenAmount: { amount: String(sol * 1e9), decimals: 9 } }];
  assert.equal(trade({ blockTime: 5, meta: { preTokenBalances: side(1000, 10), postTokenBalances: side(900, 11) } }).in, true);
  assert.equal(trade({ blockTime: 5, meta: { preTokenBalances: side(1000, 10), postTokenBalances: side(1100, 9) } }).in, false);
  assert.equal(trade({ blockTime: 5, meta: { preTokenBalances: side(1000, 10), postTokenBalances: side(1100, 11) } }), null, "putting money in the pool isn't a trade");
});
test("if nobody answers, the piece still goes out", async () => {
  const files = async (u) => { const p = new URL(u).pathname; try { return new Response(await readFile(new URL("../public" + p, import.meta.url))); } catch { return new Response("", { status: 404 }); } };
  const real = { fetch: globalThis.fetch, now: Date.now, caches: globalThis.caches }; globalThis.fetch = () => Promise.reject(new Error("no answer")); globalThis.caches = { default: { match: async () => null, put: async () => {} } }; const later = Date.UTC(2026, 11, 28, 20) ; Date.now = () => later;
  try { const seq = Math.floor((later / 1000 - Date.UTC(2026, 11, 22, 12) / 1000) / 6) - 2, r = await piece({ request: new Request("https://x.test/live/floor/" + seq + ".ts"), env: { ASSETS: { fetch: files } }, params: { name: seq + ".ts" }, waitUntil() {} }); assert.equal(r.status, 200); assert.match(r.headers.get("x-numbers"), /^(from the film|live)/); assert.equal((await r.arrayBuffer()).byteLength % 188, 0); } finally { Object.assign(globalThis, { fetch: real.fetch, caches: real.caches }); Date.now = real.now; }
});
test("the pieces of the street with no panel on them go out as they are", async () => {
  const b = await readFile(new URL("../public/live/r125/000.bin", import.meta.url)); assert.equal(b.readUInt32LE(0), 0);
  const c = await readFile(new URL("../public/live/r125/020.bin", import.meta.url)); assert.ok(c.readUInt32LE(0) > 1000);
});
test("nothing half done is left lying about for the next visitor", async () => {
  const src = await readFile(new URL("../live-lib/floor.js", import.meta.url), "utf8") + await readFile(new URL("../live-lib/floor/state.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /\|\|=/); assert.match(src, /\(kit = \{ L/); assert.ok(src.includes("replace(/[^ -~]/g"));
});
test("the panel always has something true on it: the last hour if nobody reads us the trades, and the time if nobody tells us anything", async () => {
  const L = paint.letters(await raw("glyphs.bin")), a = new Uint8Array(await raw("a.yuv")), was = a.slice(), full = paint.numbers(a, L, state, 1798360000), hour = paint.numbers(a, L, { ...state, trades: [] }, 1798360000), late = paint.numbers(a, L, null, 1798360000);
  assert.notDeepEqual(full, hour); assert.notDeepEqual(hour, late); assert.deepEqual(a, was, "the blank stays blank"); for (const p of [full, hour, late]) assert.ok(p.every((v) => v > 3));
});
test("three places say the same things in three ways", () => {
  const p = priced([{ id: COIN, usdPrice: 5e-5, mcap: 5e4, liquidity: 7800, holderCount: 579, stats24h: { priceChange: 7, buyVolume: 6000, sellVolume: 7000 }, stats1h: { buyVolume: 313, numBuys: 4 } }, { id: SOL, usdPrice: 60 }]);
  assert.equal(p.day, 13000); assert.equal(p.sol, 60); assert.deepEqual(p.hour, { in: 313, buys: 4, out: 0, sells: 0 });
  const q = paired({ pair: { priceUsd: "0.00006", priceNative: "0.000001", marketCap: 6e4, liquidity: { quote: 100 }, volume: { h24: 9000 } } }); assert.ok(Math.abs(q.sol - 60) < 1e-9); assert.ok(Math.abs(q.pool - 6000) < 1e-6);
  assert.deepEqual(listed({ data: [{ attributes: { block_timestamp: "2026-12-27T09:00:00Z", kind: "buy", volume_in_usd: "11.8" } }, { attributes: { block_timestamp: "2026-12-27T09:00:01Z", kind: "sell", volume_in_usd: "0.006" } }] }), [{ at: Date.UTC(2026, 11, 27, 9) / 1000, in: true, usd: 11.8 }]);
});
test("a piece never waits for a number: it goes out with the last ones, and the new ones are there for the next piece", async () => {
  const real = { fetch: globalThis.fetch, now: Date.now, caches: globalThis.caches }, box = new Map(), key = (r) => new URL(r.url).pathname; let clock = Date.UTC(2027, 5, 1), slow = 0, price = 5e-5;
  const jup = () => [{ id: COIN, usdPrice: price, mcap: 5e4, liquidity: 7800, holderCount: 579, stats24h: {}, stats1h: {} }, { id: SOL, usdPrice: 60 }];
  globalThis.fetch = async (u) => { if (slow) await new Promise((r) => setTimeout(r, slow)); if (String(u).includes("/tokens/v2/search")) return Response.json(jup()); throw new Error("no answer"); };
  globalThis.caches = { default: { match: async (r) => { const h = box.get(key(r)); return h && h.till > clock ? h.r.clone() : undefined; }, put: async (r, v) => { box.set(key(r), { r: v, till: clock + 1000 * Number(/max-age=(\d+)/.exec(v.headers.get("cache-control"))[1]) }); } } };
  Date.now = () => clock; const later = [], ask = async () => { const t = performance.now(), s = await know("https://x.test/live/floor/1.ts", (p) => later.push(p)); return { s, ms: performance.now() - t }; };
  try {
    assert.equal((await ask()).s.price, 5e-5); await Promise.all(later);
    clock += 7000; slow = PATIENCE + 700; price = 6e-5; const late = await ask(); /* six seconds are up, and now everybody's slow */
    assert.equal(late.s.price, 5e-5, "the last ones"); assert.ok(late.ms < PATIENCE + 300, "it waited " + Math.round(late.ms) + " ms");
    await Promise.all(later); const next = await ask(); assert.equal(next.s.price, 6e-5, "they're there for the next piece"); assert.ok(next.ms < 200);
    clock += STALE + 1000; slow = PATIENCE + 700; assert.equal((await ask()).s, null, "ten minutes is too old to show"); await Promise.all(later);
  } finally { globalThis.fetch = real.fetch; Date.now = real.now; globalThis.caches = real.caches; }
});
