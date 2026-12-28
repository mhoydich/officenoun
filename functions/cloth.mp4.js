import { plain } from "../lib/part.js";
/* GET /cloth.mp4   the owl tidies up, with a cloth over every picture. it's for places we only show a picture when the person who made it has said yes */
export const onRequest = ({ request, env }) => plain(request, env, "/cloth.mp4", "the owl tidies up, under cloth");
