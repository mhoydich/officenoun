import { serveFilm } from "../../_lib/film-range.js";
import { FILMS } from "../../_lib/films.js";
/* an iphone won't play a film unless it can ask for a piece at a time, and plain files here only come whole */
export const onRequestGet = (context) => { const size = Object.hasOwn(FILMS, context.params.name) && FILMS[context.params.name]; return size ? serveFilm(context, size) : context.next(); };
