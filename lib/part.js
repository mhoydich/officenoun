/* handing over a film · CC0
   an iphone asks for a film a bit at a time, and it won't play one from anybody who can only send the whole thing at once. cloudflare's plain files can only
   be sent whole, so every film that isn't a stream goes out through here. */
export const cors = { "access-control-allow-origin": "*", "access-control-expose-headers": "content-length, content-range" };
export const asking = (request) => (request.method === "OPTIONS" ? new Response(null, { status: 204, headers: { ...cors, "access-control-allow-headers": "range" } })
  : request.method !== "GET" && request.method !== "HEAD" ? new Response("just looking, please\n", { status: 405, headers: cors }) : null);
export function send(request, b, more = {}) {
  const headers = { ...cors, "content-type": "video/mp4", "accept-ranges": "bytes", "cache-control": "public, max-age=86400", ...more };
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? ""); let from = 0, to = b.byteLength - 1;
  if (m && (m[1] || m[2])) { if (m[1]) { from = Number(m[1]); if (m[2]) to = Math.min(to, Number(m[2])); } else from = Math.max(0, b.byteLength - Number(m[2])); if (from > to) return new Response(null, { status: 416, headers: { ...headers, "content-range": "bytes */" + b.byteLength } }); headers["content-range"] = "bytes " + from + "-" + to + "/" + b.byteLength; }
  headers["content-length"] = String(to - from + 1);
  return new Response(request.method === "HEAD" ? null : b.slice(from, to + 1), { status: headers["content-range"] ? 206 : 200, headers });
}
/* a film that's one of our own plain files. ?save makes the browser keep it, under that name */
export async function plain(request, env, path, name) {
  const no = asking(request); if (no) return no; const s = await env.ASSETS.fetch(new URL(path, request.url)), keep = new URL(request.url).searchParams.has("save");
  return s.ok && /^video\//.test(s.headers.get("content-type") ?? "video/mp4") ? send(request, await s.arrayBuffer(), keep ? { "content-disposition": `attachment; filename="${name}.mp4"` } : {}) : new Response("we don't have that one\n", { status: 404, headers: { ...cors, "cache-control": "no-store" } });
}
