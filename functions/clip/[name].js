import films from "../../lib/films.js";
import show from "../../lib/show.js";
import extra, { own } from "../../lib/extra.js";
import { clip, needs } from "../../lib/mp4.js";
import { file } from "../../lib/walls.js";
/* GET /clip/<slug>.mp4   twenty seconds with one picture: the lamp's just come on, and the owl says his two lines.
   it's cut out of the film when somebody asks, so it's never stored twice. ?save makes the browser keep it as a file. */
const cors = { "access-control-allow-origin": "*", "access-control-expose-headers": "content-length, content-range" };
const TIDY = (s) => s.normalize("NFKD").replace(/[^\x20-\x7e]/g, "").replace(/[^\w .-]/g, "").replace(/\s+/g, " ").trim();
export async function onRequest({ request, env, params, waitUntil }) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...cors, "access-control-allow-headers": "range" } });
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("just looking, please\n", { status: 405, headers: cors });
  const slug = /^([a-z0-9-]{2,60})\.mp4$/.exec(params.name)?.[1], r = show.findIndex((row) => row.some((p) => p.slug === slug)), late = extra.find((p) => p.slug === slug); if (!slug || (r < 0 && !late)) return new Response("we don't have that one\n", { status: 404, headers: cors });
  let one = late ?? show[r].find((p) => p.slug === slug), b = null;
  if (r < 0 || own.includes(slug)) { const s = await env.ASSETS.fetch(new URL("/film/x/" + slug + ".mp4", request.url)); if (!s.ok) throw new Error("missing film"); b = await s.arrayBuffer(); }
  else {
    const k = show[r].findIndex((p) => p.slug === slug), v = films.at(-1).reels[r], cache = caches.default, key = new Request(new URL("/clip/done/" + slug + "-" + Object.values(v.cc).join(".") + ".mp4", request.url));
    b = await cache.match(key).then((h) => h?.arrayBuffer());
    if (!b) {
    const pieces = await Promise.all(needs(k).map(async (piece) => { const s = await env.ASSETS.fetch(new URL(file(v, piece), request.url)); if (!s.ok) throw new Error("missing piece"); return { piece, b: new Uint8Array(await s.arrayBuffer()) }; }));
    b = clip(k, pieces).buffer; waitUntil(cache.put(key, new Response(b, { headers: { "content-type": "video/mp4", "cache-control": "public, max-age=2592000" } })));
    }
  }
  const headers = { ...cors, "content-type": "video/mp4", "accept-ranges": "bytes", "cache-control": "public, max-age=86400" };
  if (new URL(request.url).searchParams.has("save")) headers["content-disposition"] = 'attachment; filename="' + (TIDY(one.name) || slug) + ", by " + (TIDY(one.by) || "somebody") + '.mp4"';
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? ""); let from = 0, to = b.byteLength - 1;
  if (m && (m[1] || m[2])) { if (m[1]) { from = Number(m[1]); if (m[2]) to = Math.min(to, Number(m[2])); } else from = Math.max(0, b.byteLength - Number(m[2])); if (from > to) return new Response(null, { status: 416, headers: { ...headers, "content-range": "bytes */" + b.byteLength } }); headers["content-range"] = "bytes " + from + "-" + to + "/" + b.byteLength; }
  headers["content-length"] = String(to - from + 1);
  return new Response(request.method === "HEAD" ? null : b.slice(from, to + 1), { status: headers["content-range"] ? 206 : 200, headers });
}
