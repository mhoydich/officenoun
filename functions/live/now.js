import reels from "../../live-lib/reels/index.js";
import schedule from "../../live-lib/schedule.js";
import { nowPlaying } from "../../live-lib/programme.js";
export function onRequest() { return Response.json(nowPlaying(Date.now() / 1000, schedule, reels), { headers: { "cache-control": "public, max-age=5", "access-control-allow-origin": "*" } }); }
