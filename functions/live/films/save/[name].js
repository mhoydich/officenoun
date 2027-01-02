import { FILMS } from "../../../_lib/films.js";
/* the same film, to keep. the button on the films page goes here */
export async function onRequestGet({ request, env, params, next }) {
  if (!Object.hasOwn(FILMS, params.name)) return next();
  const r = await env.ASSETS.fetch(new Request(new URL(`/live/films/${params.name}`, request.url), { headers: { "accept-encoding": "identity" } })), h = new Headers(r.headers);
  h.set("Content-Disposition", `attachment; filename="office-noun-${params.name}"`); return new Response(r.body, { status: r.status, headers: h });
}
