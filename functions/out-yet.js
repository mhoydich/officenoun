/* https://officenoun.pages.dev/out-yet : is our iPhone app in Apple's store yet? it asks Apple's public list, at most once every ten minutes.
   for officenoun.xyz/now-serving. no keys, and we don't keep who asked */
export const ID = 6853755387; const TEN = 600, HEAD = { "access-control-allow-origin": "*", "content-type": "application/json; charset=utf-8" }, ME = { "user-agent": "officenoun.xyz (is our app out yet?)", accept: "application/json, text/html;q=0.8, */*;q=0.5" };
const STORE = /^https:\/\/apps\.apple\.com\/[\w\-/.]+$/;
/* only our own app counts, and only a real store address */
export function tidy(j) { const a = (Array.isArray(j?.results) ? j.results : []).find((r) => r?.trackId === ID), u = String(a?.trackViewUrl || "").split("?")[0]; return STORE.test(u) ? { out: true, url: u, version: String(a.version || "").slice(0, 12) } : { out: false }; }
/* the list first. if it won't talk to us, the app's own page in the store: there isn't one till it's out */
const ASK = [
  ["the list", async (get) => { const r = await get(`https://itunes.apple.com/lookup?id=${ID}&country=us&t=${Math.floor(Date.now() / 1000 / TEN)}`); if (!r.ok) throw new Error(`${r.status}`); const j = JSON.parse(await r.text()); if (!Array.isArray(j?.results)) throw new Error("odd"); return tidy(j); }],
  ["its page", async (get) => { const r = await get(`https://apps.apple.com/us/app/id${ID}`); if (r.status === 404) return { out: false }; const u = String(r.url || "").split("?")[0]; if (!r.ok || !STORE.test(u) || !u.endsWith(`id${ID}`)) throw new Error(`${r.status}`); return { out: true, url: u }; }],
];
export async function look(get = (u) => fetch(u, { headers: ME, signal: AbortSignal.timeout(4000) })) { const tried = []; for (const [who, ask] of ASK) { try { return { ...(await ask(get)), asked: who }; } catch (e) { tried.push(`${who}: ${e.name === "TimeoutError" ? "too slow" : String(e.message).slice(0, 40)}`); } } throw Object.assign(new Error("nobody"), { tried }); }
const say = (body, status) => new Response(`${JSON.stringify(body)}\n`, { status, headers: { ...HEAD, "cache-control": status === 200 ? `public, max-age=${body.out ? TEN * 6 : TEN}` : "no-store" } });
export async function onRequestGet({ request, waitUntil }) {
  const key = new Request(new URL("/out-yet", request.url)), hit = await caches.default.match(key); if (hit) return hit;
  let got; try { got = await look(); } catch (e) { return say({ says: ["Apple’s list didn’t answer. Try again in a minute."], tried: e.tried }, 503); }
  const r = say(got, 200); waitUntil(caches.default.put(key, r.clone())); return r;
}
