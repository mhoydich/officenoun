import { plain } from "../lib/part.js";
/* GET /tidy.mp4   the owl tidies up: every picture that was on the wall on december 27, and 37 seconds */
export const onRequest = ({ request, env }) => plain(request, env, "/tidy.mp4", "the owl tidies up");
