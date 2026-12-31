import reel from "../../../live-lib/reel.js";
import { START, at, plan, shift } from "../../../live-lib/channel.js";
import { live } from "../../../live-lib/open/live.js";
const cors = { "access-control-allow-origin": "*" };
export async function onRequest({ request, env, params, waitUntil }) {
  const m = /^(\d{1,9})\.ts$/.exec(params.name), seq = m && Number(m[1]), now = at(Date.now() / 1000, reel);
  if (!m || seq >= now || seq < now - 200) return new Response("not on air", { status: 404, headers: { ...cors, "cache-control": "no-store" } });
  const cache = caches.default, key = new Request(new URL("/live/open/v1/" + seq + ".ts", request.url)), hit = await cache.match(key); if (hit) return hit;
  const p = plan(seq, reel), got = await live(env, request.url, START + seq * reel.seg, p.piece, waitUntil);
  const out = new Response(shift(got.body, p.ticks, 1, { cc: {} }), { headers: { ...cors, "content-type": "video/mp2t", "cache-control": got.ok ? "public, max-age=3600, immutable" : "public, max-age=5", "x-show": got.ok ? "live" : got.why.replace(/[^ -~]/g, " ") } });
  if (got.ok) waitUntil(cache.put(key, out.clone())); return out;
}
