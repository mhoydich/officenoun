import reel from "../../live-lib/reel.js";
import { onNow } from "../../live-lib/channel.js";
export function onRequest() { return Response.json({ v: reel.v, T: reel.T, chapters: reel.chapters, ...onNow(Date.now() / 1000, reel) }, { headers: { "cache-control": "public, max-age=5", "access-control-allow-origin": "*" } }); }
