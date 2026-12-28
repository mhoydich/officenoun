import films from "../lib/films.js";
import show from "../lib/show.js";
import { coming } from "../lib/walls.js";
/* GET /guide.json   every six minutes of the next day: which part's on, and who's in it. officenoun.xyz's television guide is made from this. */
export const onRequestGet = () => new Response(JSON.stringify({ about: "the office walls. each part is six minutes and sixteen pictures.", minutes: 6, guide: coming(Date.now() / 1000, show, films) }) + "\n", { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60", "access-control-allow-origin": "*" } });
