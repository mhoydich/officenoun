import films from "../../lib/films.js";
import show from "../../lib/show.js";
import { when } from "../../lib/walls.js";
/* GET /when/<slug>   when the owl gets to this one next. unix seconds. */
export function onRequestGet({ params }) {
  const w = when(params.slug, Date.now() / 1000, show, films), head = { "content-type": "application/json", "access-control-allow-origin": "*" };
  return w ? new Response(JSON.stringify(w) + "\n", { headers: { ...head, "cache-control": "public, max-age=20" } }) : new Response('{"why":"we don\'t have that one"}\n', { status: 404, headers: head });
}
