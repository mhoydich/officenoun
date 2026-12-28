import real from "../../lib/real.js";
/* GET /real/<slug>/   the picture itself, running, for the ones that do something when you touch them. officenoun.xyz/piece/<slug>/ puts it where the film was.
   It's the artist's own files, fetched off ipfs through whichever door's open and kept close by, so it's quick and it's still there when a door shuts. Only what's in lib/real.js can be asked for. */
export const DOORS = ["https://ipfs.filebase.io/ipfs/", "https://ipfs.fileship.xyz/", "https://ipfs.io/ipfs/", "https://gateway.pinata.cloud/ipfs/"];
const TYPE = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", mjs: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", json: "application/json", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", ico: "image/x-icon", glb: "model/gltf-binary", gltf: "model/gltf+json", mp3: "audio/mpeg", ogg: "audio/ogg", wav: "audio/wav", m4a: "audio/mp4", mp4: "video/mp4", webm: "video/webm", woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", otf: "font/otf", wasm: "application/wasm", txt: "text/plain; charset=utf-8" };
/* it's somebody else's program, so it runs sealed off: it can draw and listen for a finger, and it can't read anything of ours, or of yours */
const SAFE = { "content-security-policy": "sandbox allow-scripts allow-pointer-lock", "access-control-allow-origin": "*", "access-control-expose-headers": "content-length, content-range", "cross-origin-resource-policy": "cross-origin", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "x-robots-tag": "noindex" };
const no = (status, words) => new Response(words + "\n", { status, headers: { ...SAFE, "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });

/** What's being asked for, or null. A path can't climb out of the folder it's in. */
export function asked(pathname) {
  const m = /^\/real\/([a-z0-9-]{2,60})\/(.*)$/.exec(pathname), one = m && Object.hasOwn(real, m[1]) ? real[m[1]] : null; if (!one) return null;
  if (one.one) return m[2] ? null : { path: one.at, type: one.one };
  const path = one.at + "/" + (m[2] || "index.html"), base = "https://x.test/ipfs/"; let there; try { there = new URL(base + path); } catch { return null; }
  if (there.href !== base + path || !there.pathname.startsWith("/ipfs/" + one.at + "/") || /%2e|%2f|%5c|\/\//i.test("/" + m[2]) || path.length > 400) return null;
  const type = TYPE[/\.([a-z0-9]{1,5})$/i.exec(m[2] || "index.html")?.[1].toLowerCase()]; return type ? { path, type } : null;
}

export async function onRequest({ request, waitUntil }) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...SAFE, "access-control-allow-headers": "range" } });
  if (request.method !== "GET" && request.method !== "HEAD") return no(405, "just looking, please");
  const url = new URL(request.url); if (/^\/real\/[a-z0-9-]{2,60}$/.test(url.pathname) && Object.hasOwn(real, url.pathname.slice(6))) return Response.redirect(url.origin + url.pathname + "/", 301);
  const want = asked(url.pathname); if (!want) return no(404, "there's nothing here");
  const cache = caches.default, key = new Request(url.origin + url.pathname); let b = await cache.match(key).then((h) => h?.arrayBuffer());
  for (let i = 0; !b && i < DOORS.length; i++) try {
    const r = await fetch(DOORS[i] + want.path, { headers: { accept: "*/*" }, signal: AbortSignal.timeout(20000) }); if (r.status === 404 && i === 0) continue; if (!r.ok) continue;
    /* a door that's shut sometimes says so with a page and a 200 */
    if (/^text\/html/.test(r.headers.get("content-type") ?? "") && !want.type.startsWith("text/html")) continue;
    b = await r.arrayBuffer(); if (!b.byteLength) { b = null; continue; }
    waitUntil(cache.put(key, new Response(b, { headers: { "content-type": want.type, "cache-control": "public, max-age=31536000" } })));
  } catch {}
  if (!b) return no(502, "it isn't answering just now. the film's still where it was.");
  const headers = { ...SAFE, "content-type": want.type, "accept-ranges": "bytes", "cache-control": "public, max-age=604800" }, m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? ""); let from = 0, to = b.byteLength - 1;
  if (m && (m[1] || m[2])) { if (m[1]) { from = Number(m[1]); if (m[2]) to = Math.min(to, Number(m[2])); } else from = Math.max(0, b.byteLength - Number(m[2])); if (from > to) return new Response(null, { status: 416, headers: { ...headers, "content-range": "bytes */" + b.byteLength } }); headers["content-range"] = `bytes ${from}-${to}/${b.byteLength}`; }
  headers["content-length"] = String(to - from + 1);
  return new Response(request.method === "HEAD" ? null : b.slice(from, to + 1), { status: headers["content-range"] ? 206 : 200, headers });
}
