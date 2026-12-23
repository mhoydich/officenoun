/* /live/desk/12345.png?n=ana : somebody at their desk. the same number always draws the same person. */
import { plain, png, room } from "../../../live-lib/desk.js";
export async function onRequestGet({ request, params }) {
  const m = /^(\d{1,10})\.png$/.exec(params.seed); if (!m || Number(m[1]) > 4294967295) return new Response("nobody at that desk.", { status: 404 });
  return new Response(await png(room(Number(m[1]), plain(new URL(request.url).searchParams.get("n")))), { headers: { "content-type": "image/png", "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*" } });
}
