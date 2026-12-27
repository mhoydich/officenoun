import reels from "../../lib/reels.js";
import { at, plan, shift } from "../../lib/walls.js";
/* GET /walls/<n>.ts   one numbered thirty seconds */
const cors = { "access-control-allow-origin": "*" };
export async function onRequestGet({ request, env, params, waitUntil }) {
  const m = /^(\d{1,9})\.ts$/.exec(params.name), seq = m && Number(m[1]), last = at(Date.now() / 1000 + 180);
  if (!m || seq > last || seq < last - 60) return new Response("not on air", { status: 404, headers: { ...cors, "cache-control": "no-store" } });
  const p = plan(seq, reels), key = new Request(new URL("/walls/done/" + p.reel.v + "/" + seq + "-" + Object.values(p.cc).join(".") + ".ts", request.url)), cache = caches.default, hit = await cache.match(key); if (hit) return hit;
  const src = await env.ASSETS.fetch(new URL("/film/" + p.reel.v + "/" + String(p.piece).padStart(3, "0") + ".ts", request.url));
  if (!src.ok) return new Response("missing piece", { status: 502, headers: { ...cors, "cache-control": "no-store" } });
  const out = new Response(shift(new Uint8Array(await src.arrayBuffer()), p.ticks, p.cc), { headers: { ...cors, "content-type": "video/mp2t", "cache-control": "public, max-age=3600, immutable" } });
  waitUntil(cache.put(key, out.clone())); return out;
}
