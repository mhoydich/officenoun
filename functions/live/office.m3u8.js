import reel from "../../live-lib/reel.js";
import { playlist } from "../../live-lib/channel.js";
export function onRequest() {
  return new Response(playlist(Date.now() / 1000, reel), { headers: { "content-type": "application/vnd.apple.mpegurl", "cache-control": "public, max-age=1, s-maxage=1", "access-control-allow-origin": "*" } });
}
