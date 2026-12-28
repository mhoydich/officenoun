import films from "../lib/films.js";
import show from "../lib/show.js";
import { onNow } from "../lib/walls.js";
/* GET /now?at=<unix seconds>   what's on the wall, who made it and where to find them. leave "at" out for this minute;
   a player that knows its own clock (PROGRAM-DATE-TIME) can ask for exactly the moment it's showing. */
export function onRequestGet({ request }) {
  const q = Number(new URL(request.url).searchParams.get("at")), now = q > 1.7e9 && q < 4e9 ? q : Date.now() / 1000;
  return new Response(JSON.stringify(onNow(now, show, films)) + "\n", { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=2", "access-control-allow-origin": "*" } });
}
