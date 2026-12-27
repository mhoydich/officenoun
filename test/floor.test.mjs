import assert from "node:assert/strict"; import { test } from "node:test"; import { readFile } from "node:fs/promises";
import * as paint from "../live-lib/floor/paint.js"; import { schedule, written, piece, LIVE } from "../live-lib/floor.js"; import reels from "../live-lib/reels/index.js"; import { trade, POOL, COIN, SOL } from "../live-lib/floor/state.js";
const dir = new URL("../public/live/r" + LIVE[0] + "/", import.meta.url), raw = async (f) => { const b = await readFile(new URL(f, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const state = { price: 0.0000531, change: -4.7, cap: 53054, pool: 7460, day: 10230, sell: [98.57, 891.83, 3133], trades: [{ at: 1000, in: true, usd: 42.1 }, { at: 900, in: false, usd: 6.81 }] };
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
