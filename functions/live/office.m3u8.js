import reel from "../../live-lib/reel.js";
import { playlist } from "../../live-lib/channel.js";
/* somebody asks for this list every few seconds, day and night. so it knocks on pointcast's record of the trading floor too
   (officenoun.xyz/market/floor): that's written down once an hour by whoever reads it first, and some nights nobody else would.
   once in twenty minutes, and whatever comes of it the list goes out */
async function knock() {
  const key = new Request("https://live.officenoun.pages.dev/live/_knocked"); if (await caches.default.match(key)) return;
  await caches.default.put(key, new Response("1", { headers: { "cache-control": "public, max-age=1200" } })); await fetch("https://pointcast.xyz/api/floor-board", { signal: AbortSignal.timeout(8000) });
}
export function onRequest(context) {
  try { context?.waitUntil?.(knock().catch(() => {})); } catch { /* the list comes first */ }
  return new Response(playlist(Date.now() / 1000, reel), { headers: { "content-type": "application/vnd.apple.mpegurl", "cache-control": "public, max-age=1, s-maxage=1", "access-control-allow-origin": "*" } });
}
