import reel from "../../../live-lib/reel.js"; /* every reel has the same seg and n */
import reels from "../../../live-lib/reels/index.js";
import schedule from "../../../live-lib/schedule.js";
import { OPEN, onTrip } from "../../../live-lib/programme.js";
import { START, at, plan, shift } from "../../../live-lib/channel.js";
import { LIVE, live } from "../../../live-lib/floor.js";
import { live as office } from "../../../live-lib/open/live.js";
export async function onRequest({ request, env, params, waitUntil }) {
  const m = /^(\d{1,9})\.ts$/.exec(params.name), seq = m && Number(m[1]), now = at(Date.now() / 1000, reel);
  if (!m || seq >= now || seq < now - 200) return new Response("not on air", { status: 404, headers: { "access-control-allow-origin": "*", "cache-control": "no-store" } });
  const p = plan(seq, reel), on = onTrip(Math.floor(seq / reel.n), schedule, reels), v = on.reel.v;
  /* the key carries the counter offsets, so a new schedule never gets an old schedule's copy */
  const cache = caches.default, key = new Request(new URL("/live/s/v" + v + "/" + seq + "-" + Object.values(on.cc).map((n) => n & 15).join(".") + ".ts", request.url)), hit = await cache.match(key); if (hit) return hit;
  let got = null; if (v === OPEN) try { got = await office(env, request.url, START + seq * reel.seg, p.piece, waitUntil); } catch { /* the show can't go on, so it's the art hour */ }
  const src = got ? null : await env.ASSETS.fetch(new URL("/live/r" + (v === OPEN ? 9 : v) + "/" + String(p.piece).padStart(3, "0") + ".ts", request.url));
  if (src && !src.ok) return new Response("missing piece", { status: 502, headers: { "access-control-allow-origin": "*", "cache-control": "no-store" } });
  if (!got) got = { body: new Uint8Array(await src.arrayBuffer()), ok: v !== OPEN }; if (LIVE.includes(v)) got = await live(env, request.url, got.body, String(p.piece).padStart(3, "0"), START + seq * reel.seg, p.piece, v, waitUntil); /* the show with the real price on it */
  const body = shift(got.body, p.ticks, 1, { cc: on.cc }), out = new Response(body, { headers: { "content-type": "video/mp2t", "cache-control": got.ok ? "public, max-age=3600, immutable" : "public, max-age=5", "access-control-allow-origin": "*" } });
  if (got.ok) waitUntil(cache.put(key, out.clone())); return out;
}
