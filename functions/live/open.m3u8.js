import reel from "../../live-lib/reel.js"; /* every reel has the same seg and n */
import { playlist } from "../../live-lib/channel.js";
/* the morning show by itself, at any hour, for trying it out. it reads the same room and runs the same races, and it's never on the timetable */
export const onRequest = () => new Response(playlist(Date.now() / 1000, reel).replaceAll("\ns/", "\nopen/"), { headers: { "content-type": "application/vnd.apple.mpegurl", "cache-control": "public, max-age=1, s-maxage=1", "access-control-allow-origin": "*" } });
