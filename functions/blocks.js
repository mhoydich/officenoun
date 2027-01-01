/* https://officenoun.pages.dev/blocks?chain=tezos : the newest block, right now. add &n=16498859 to read one back.
   for officenoun.xyz/rabbit, and anybody else who wants it. nothing to sign up for, and we don't keep who asked */
import { CHAINS, bakers, named, ours, read } from "./_lib/blocks.js";
const HEAD = { "access-control-allow-origin": "*", "content-type": "application/json; charset=utf-8" };
export const say = (body, status, keep) => new Response(`${JSON.stringify(body)}\n`, { status, headers: { ...HEAD, "cache-control": status === 200 ? `public, max-age=${keep}` : "no-store" } });
const HOW = { says: ["Ask with ?chain= and one of these. Add &n= to read one block back.", "Or ?ask=bakers, ?ask=name&q=alice, ?ask=ours&q=alice."], chains: Object.keys(CHAINS) };
/* what they want, how long an answer's good for, and how to get it */
export function wanted(q) {
  const id = q.get("chain"), n = q.get("n"), a = q.get("ask"), w = (q.get("q") || "").trim();
  if (id) { if (!Object.hasOwn(CHAINS, id) || (n !== null && !/^[1-9]\d{0,11}$/.test(n))) return null; return { key: `chain=${id}${n ? `&n=${n}` : ""}`, keep: n ? 86400 : id === "bitcoin" ? 10 : id === "ethereum" || id === "tezos" ? 2 : 1, get: () => read(id, n ? Number(n) : 0) }; }
  if (a === "bakers") return { key: "ask=bakers", keep: 600, get: bakers };
  if (a === "name" && /^[a-z0-9][a-z0-9-]{0,23}$/.test(w)) return { key: `ask=name&q=${w}`, keep: 30, get: () => named(w) };
  if (a === "ours" && (/^[a-z0-9][a-z0-9-]{0,40}$/.test(w) || /^(tz[1-4]|KT1)[1-9A-HJ-NP-Za-km-z]{33}$/.test(w))) return { key: `ask=ours&q=${w}`, keep: 5, get: () => ours(w) };
  return null;
}
export async function onRequestGet({ request, waitUntil }) {
  const u = new URL(request.url), w = wanted(u.searchParams); if (!w) return say(HOW, 400);
  const key = new Request(new URL(`/blocks?${w.key}`, u.origin)), hit = await caches.default.match(key); if (hit) return hit;
  let got; try { got = await w.get(); } catch (e) { return say({ says: ["Nobody down there answered. Try again in a minute."], ...(e?.tried ? { tried: e.tried } : {}) }, 503); }
  const r = say(got, 200, w.keep); waitUntil(caches.default.put(key, r.clone())); return r;
}
export const onRequestOptions = () => new Response(null, { status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, OPTIONS", "access-control-max-age": "86400" } });
