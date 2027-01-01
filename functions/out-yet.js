/* https://officenoun.pages.dev/out-yet : is our iPhone app in Apple's store yet? it asks Apple's public list, at most once every ten minutes.
   for officenoun.xyz/now-serving. no keys, and we don't keep who asked */
export const ID = 6853755387; const TEN = 600, HEAD = { "access-control-allow-origin": "*", "content-type": "application/json; charset=utf-8" };
/* only our own app counts, and only a real store address */
export function tidy(j) { const a = (Array.isArray(j?.results) ? j.results : []).find((r) => r?.trackId === ID), u = String(a?.trackViewUrl || "").split("?")[0]; return /^https:\/\/apps\.apple\.com\/[\w\-/.]+$/.test(u) ? { out: true, url: u, version: String(a.version || "").slice(0, 12) } : { out: false }; }
const say = (body, status) => new Response(`${JSON.stringify(body)}\n`, { status, headers: { ...HEAD, "cache-control": status === 200 ? `public, max-age=${body.out ? TEN * 6 : TEN}` : "no-store" } });
export async function onRequestGet({ request, waitUntil }) {
  const key = new Request(new URL("/out-yet", request.url)), hit = await caches.default.match(key); if (hit) return hit;
  let got; try { const r = await fetch(`https://itunes.apple.com/lookup?id=${ID}&country=us&t=${Math.floor(Date.now() / 1000 / TEN)}`, { signal: AbortSignal.timeout(5000) }); if (!r.ok) throw new Error(`${r.status}`); got = tidy(await r.json()); } catch { return say({ says: ["Apple’s list didn’t answer. Try again in a minute."] }, 503); }
  const r = say(got, 200); waitUntil(caches.default.put(key, r.clone())); return r;
}
