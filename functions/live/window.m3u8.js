import reels from "../../live-lib/window/reels.js";
import { END } from "../../live-lib/window/schedule.js";
import { playlist } from "../../live-lib/channel.js";
/* players start three pieces back from the end, so the list runs 105 seconds ahead and what they see is the real time.
   after friday midnight it says it's finished, and whatever's passing it on stops by itself. */
export function onRequest() {
  const now = Date.now() / 1000 + 105, over = now >= END + 60, text = playlist(Math.min(now, END), Object.values(reels)[0]).replaceAll("\ns/", "\nwindow/");
  return new Response(text + (over ? "#EXT-X-ENDLIST\n" : ""), { headers: { "content-type": "application/vnd.apple.mpegurl", "cache-control": "public, max-age=5, s-maxage=5", "access-control-allow-origin": "*" } });
}
