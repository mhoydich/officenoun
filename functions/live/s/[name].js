import reel from "../../../live-lib/reel.js";
import { at, plan, shift } from "../../../live-lib/channel.js";
export async function onRequest({ request, env, params, waitUntil }) {
  const m = /^(\d{1,9})\.ts$/.exec(params.name), seq = m && Number(m[1]), now = at(Date.now() / 1000, reel);
  if (!m || seq >= now || seq < now - 200) return new Response("not on air", { status: 404, headers: { "access-control-allow-origin": "*", "cache-control": "no-store" } });
  const cache = caches.default, key = new Request(new URL("/live/s/v" + reel.v + "/" + seq + ".ts", request.url)), hit = await cache.match(key); if (hit) return hit;
  const p = plan(seq, reel), src = await env.ASSETS.fetch(new URL("/live/r" + reel.v + "/" + String(p.piece).padStart(3, "0") + ".ts", request.url));
  if (!src.ok) return new Response("missing piece", { status: 502, headers: { "access-control-allow-origin": "*", "cache-control": "no-store" } });
  const body = shift(new Uint8Array(await src.arrayBuffer()), p.ticks, p.trip, reel), out = new Response(body, { headers: { "content-type": "video/mp2t", "cache-control": "public, max-age=3600, immutable", "access-control-allow-origin": "*" } });
  waitUntil(cache.put(key, out.clone())); return out;
}
