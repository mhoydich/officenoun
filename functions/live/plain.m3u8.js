import reels from "../../live-lib/window/reels-youtube.js";
import { list } from "../../live-lib/window/serve.js";
/* the holiday window with a link where the coin's address was. for anywhere that isn't ours: twitch, youtube, wherever takes a stream */
export const onRequest = list(reels, "plain");
