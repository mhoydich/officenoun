import { plain } from "../../lib/part.js";
/* GET /by/<name>.mp4   everything we have by one person, twenty seconds a piece. tools/people.mjs makes them. */
const MOVED = { froggos: "lucas" };
export function onRequest({ request, env, params }) {
  const who = /^([a-z0-9-]{1,60})\.mp4$/.exec(params.name)?.[1]; if (!who) return new Response("we don't have that one\n", { status: 404 });
  return Object.hasOwn(MOVED, who) ? Response.redirect(new URL("/by/" + MOVED[who] + ".mp4", request.url).href, 302) : plain(request, env, "/by/" + who + ".mp4", who + ", on the wall");
}
