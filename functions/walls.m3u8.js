import { playlist } from "../lib/walls.js";
/* GET /walls.m3u8   the office walls, all day and all night. everything we've bought, and who made it. */
export const onRequestGet = () => new Response(playlist(Date.now() / 1000), { headers: { "content-type": "application/vnd.apple.mpegurl", "cache-control": "public, max-age=5, s-maxage=5", "access-control-allow-origin": "*" } });
