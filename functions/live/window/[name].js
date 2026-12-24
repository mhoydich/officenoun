import reels from "../../../live-lib/window/reels.js";
import schedule from "../../../live-lib/window/schedule.js";
import { onTrip } from "../../../live-lib/programme.js";
import { at, plan, shift } from "../../../live-lib/channel.js";
const unit = Object.values(reels)[0], cors = { "access-control-allow-origin": "*" };
export async function onRequest({ request, env, params, waitUntil }) {
  const now = Date.now() / 1000, m = /^(\d{1,9})\.ts$/.exec(params.name), seq = m && Number(m[1]), last = at(now + 120, unit);
  if (!m || seq >= last || seq < last - 60) return new Response("not on air", { status: 404, headers: { ...cors, "cache-control": "no-store" } });
  const p = plan(seq, unit), on = onTrip(Math.floor(seq / unit.n), schedule, reels), v = on.reel.v;
  const cache = caches.default, key = new Request(new URL("/live/window/v/" + v + "/" + seq + "-" + Object.values(on.cc).map((n) => n & 15).join(".") + ".ts", request.url)), hit = await cache.match(key); if (hit) return hit;
  const src = await env.ASSETS.fetch(new URL("/live/w/" + v + "/" + String(p.piece).padStart(3, "0") + ".ts", request.url));
  if (!src.ok) return new Response("missing piece", { status: 502, headers: { ...cors, "cache-control": "no-store" } });
  const out = new Response(shift(new Uint8Array(await src.arrayBuffer()), p.ticks, 1, { cc: on.cc }), { headers: { ...cors, "content-type": "video/mp2t", "cache-control": "public, max-age=3600, immutable" } });
  waitUntil(cache.put(key, out.clone())); return out;
}
