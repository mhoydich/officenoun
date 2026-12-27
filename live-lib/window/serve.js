import schedule, { END } from "./schedule.js";
import { onTrip } from "../programme.js";
import { at, plan, playlist, shift } from "../channel.js";
const cors = { "access-control-allow-origin": "*" };
/* the holiday window again, from another set of the same reels. the list and the pieces work the way /live/window.m3u8 does. */
export const list = (reels, name) => () => {
  const now = Date.now() / 1000 + 105, over = now >= END + 60, text = playlist(Math.min(now, END), Object.values(reels)[0]).replaceAll("\ns/", "\n" + name + "/");
  return new Response(text + (over ? "#EXT-X-ENDLIST\n" : ""), { headers: { "content-type": "application/vnd.apple.mpegurl", "cache-control": "public, max-age=5, s-maxage=5", ...cors } });
};
export const piece = (reels, name, dir) => async ({ request, env, params, waitUntil }) => {
  const unit = Object.values(reels)[0], now = Date.now() / 1000, m = /^(\d{1,9})\.ts$/.exec(params.name), seq = m && Number(m[1]), last = at(now + 120, unit);
  if (!m || seq >= last || seq < last - 60) return new Response("not on air", { status: 404, headers: { ...cors, "cache-control": "no-store" } });
  const p = plan(seq, unit), on = onTrip(Math.floor(seq / unit.n), schedule, reels), v = on.reel.v;
  const cache = caches.default, key = new Request(new URL("/live/" + name + "/v/" + v + "/" + seq + "-" + Object.values(on.cc).map((n) => n & 15).join(".") + ".ts", request.url)), hit = await cache.match(key); if (hit) return hit;
  const src = await env.ASSETS.fetch(new URL("/live/" + dir + "/" + v + "/" + String(p.piece).padStart(3, "0") + ".ts", request.url));
  if (!src.ok) return new Response("missing piece", { status: 502, headers: { ...cors, "cache-control": "no-store" } });
  const out = new Response(shift(new Uint8Array(await src.arrayBuffer()), p.ticks, 1, { cc: on.cc }), { headers: { ...cors, "content-type": "video/mp2t", "cache-control": "public, max-age=3600, immutable" } });
  waitUntil(cache.put(key, out.clone())); return out;
};
