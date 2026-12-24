import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import reels from "../live-lib/window/reels-youtube.js";
import { END } from "../live-lib/window/schedule.js";
import { list, piece } from "../live-lib/window/serve.js";
const fs = (p) => new URL("../" + p, import.meta.url), wait = [], T = Date.UTC(2026, 11, 25, 1, 30);
const at = async (ms, f) => { const real = Date.now; Date.now = () => ms; try { return await f(); } finally { Date.now = real; } };
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const env = { ASSETS: { fetch: async (u) => new Response(readFileSync(fs("public" + new URL(u).pathname))) } }, get = piece(reels, "plain", "wy"), ask = (name) => get({ request: { url: "https://live.officenoun.pages.dev/live/plain/" + name }, env, params: { name }, waitUntil: (p) => wait.push(p) });
test("the plain window: ten pieces on the list, every one of them there, and it's the set with no coin address", async () => {
  const text = await at(T, async () => (await list(reels, "plain")()).text()), names = [...text.matchAll(/^plain\/(\d+\.ts)$/gm)].map((m) => m[1]); assert.equal(names.length, 10); assert.doesNotMatch(text, /ENDLIST/);
  for (const n of [names[0], names[9]]) { const r = await at(T, () => ask(n)); assert.equal(r.status, 200); const b = new Uint8Array(await r.arrayBuffer()); assert.equal(b[0], 0x47); assert.equal(b.length % 188, 0); assert.ok(b.length > 200_000); }
  assert.match(readFileSync(fs("functions/live/plain/[name].js"), "utf8"), /reels-youtube\.js/); assert.match(readFileSync(fs("functions/live/plain/[name].js"), "utf8"), /"wy"/); assert.match(readFileSync(fs("functions/live/plain.m3u8.js"), "utf8"), /reels-youtube\.js/);
});
test("nothing that isn't on air, and it finishes when friday does", async () => {
  for (const n of ["1.ts", "999999999.ts", "x.ts", "../a.ts"]) assert.equal((await at(T, () => ask(n))).status, 404, n);
  assert.match(await at((END + 61) * 1000, async () => (await list(reels, "plain")()).text()), /#EXT-X-ENDLIST/);
});
