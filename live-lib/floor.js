/* the floor channel: everything we've made, round and round. it's the one that goes to pump.fun, so nothing that has to
   stay apart from the coin is ever on it: no other people's art, no prayer room. it has its own list of what's on. */
import reels from "./reels/index.js";
import { onTrip } from "./programme.js";
import { at, plan, playlist, shift } from "./channel.js";
export const schedule = [{ at: "00:00", reel: 123 }];
const cors = { "access-control-allow-origin": "*" }, unit = reels[123]; /* every reel has the same seg and n */
export const list = () => new Response(playlist(Date.now() / 1000, unit).replaceAll("\ns/", "\nfloor/"), { headers: { "content-type": "application/vnd.apple.mpegurl", "cache-control": "public, max-age=1, s-maxage=1", ...cors } });
export async function piece({ request, env, params, waitUntil }) {
  const m = /^(\d{1,9})\.ts$/.exec(params.name), seq = m && Number(m[1]), now = at(Date.now() / 1000, unit);
  if (!m || seq >= now || seq < now - 200) return new Response("not on air", { status: 404, headers: { ...cors, "cache-control": "no-store" } });
  const p = plan(seq, unit), on = onTrip(Math.floor(seq / unit.n), schedule, reels), v = on.reel.v;
  const cache = caches.default, key = new Request(new URL("/live/floor/v" + v + "/" + seq + "-" + Object.values(on.cc).map((n) => n & 15).join(".") + ".ts", request.url)), hit = await cache.match(key); if (hit) return hit;
  const src = await env.ASSETS.fetch(new URL("/live/r" + v + "/" + String(p.piece).padStart(3, "0") + ".ts", request.url));
  if (!src.ok) return new Response("missing piece", { status: 502, headers: { ...cors, "cache-control": "no-store" } });
  const out = new Response(shift(new Uint8Array(await src.arrayBuffer()), p.ticks, 1, { cc: on.cc }), { headers: { ...cors, "content-type": "video/mp2t", "cache-control": "public, max-age=3600, immutable" } });
  waitUntil(cache.put(key, out.clone())); return out;
}
