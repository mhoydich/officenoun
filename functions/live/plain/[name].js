import reels from "../../../live-lib/window/reels-youtube.js";
import { piece } from "../../../live-lib/window/serve.js";
export const onRequest = piece(reels, "plain", "wy");
