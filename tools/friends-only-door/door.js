/* The rules at the door, and nothing else. Who's asking, have they got one, and is it really them.
   Nobody connects a wallet and nobody signs anything. They put a few words in their own objkt profile, which only they can do. */
export const LOOK_FOR = [
  { name: "a Froggo", contract: "KT1QqTVamPvqEHMCKkzvYN8mxsxCCYjQKsdD" },
  { name: "a Tez Dozen", contract: "KT1Xphnv7A1sUgRwZsecmAGFWm7WNxJz76ax" },
];
export const MINUTES = 30;
const A = "damp quiet early spare crooked borrowed polite striped folded rusty gentle upside-down sleepy square loose second heavy tidy lost wooden warm noisy patient cracked floating narrow purple tall dusty slow bent hollow woolly left-handed flat curly empty humble sideways muddy plain soft speckled tangled tiny odd brass chilly checkered lucky painted round shy sour spotted stubborn sunny tired velvet wobbly yellow bashful crisp lopsided".split(" ");
const N = "towel spoon ladder teapot button carrot envelope drawer whistle kite pillow bucket doorbell sandwich lamp pocket shoelace turnip blanket trumpet saucer hinge mitten bell basket comb cushion stapler puddle radish suitcase thimble umbrella walnut window zipper biscuit candle cactus elbow feather garlic hammock jar kettle lemon marble napkin onion pebble quilt ribbon scarf tambourine pretzel violin wagon yardstick acorn broom clock doughnut eraser funnel".split(" ");
if (new Set(A).size !== 64 || new Set(N).size !== 64) throw new Error("64 of each");
export const isAddress = (s) => /^tz[1-4][1-9A-HJ-NP-Za-km-z]{33}$/.test(s);
export const isName = (s) => /^[a-z0-9_-]{1,100}(\.[a-z0-9_-]{1,100})*\.tez$/.test(s);
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""), enc = new TextEncoder();
async function mac(secret, text) { const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(text))); }
/* a new set of words for every visit. if somebody copies yours, the door gives them different ones */
export async function wordsFor(secret, ticket) { const b = await mac(secret, `words ${ticket}`); return `${A[b[0] & 63]} ${N[b[1] & 63]}, ${A[b[2] & 63]} ${N[b[3] & 63]}, ${10 + (((b[4] << 8) | b[5]) % 90)}`; }
export async function newTicket(secret, address, now = Date.now()) { const body = `${address}.${now.toString(36)}.${hex(crypto.getRandomValues(new Uint8Array(12)))}`; return `${body}.${hex(await mac(secret, body)).slice(0, 32)}`; }
export async function readTicket(secret, ticket, now = Date.now()) {
  const p = String(ticket).split("."); if (p.length !== 4 || !isAddress(p[0])) return null; const want = hex(await mac(secret, p.slice(0, 3).join("."))).slice(0, 32); let d = want.length ^ p[3].length; for (let i = 0; i < 32; i++) d |= want.charCodeAt(i) ^ (p[3].charCodeAt(i) || 0); if (d) return null;
  const age = now - parseInt(p[1], 36); return age >= 0 && age < MINUTES * 60e3 ? { address: p[0] } : null;
}
const ask = async (get, url, init) => { const r = await get(url, { ...init, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(`${new URL(url).host} said ${r.status}`); return r.json(); };
/* lucas.tez or tz1…  */
export async function addressOf(text, { get = fetch, tzkt = "https://api.tzkt.io" } = {}) { const s = String(text || "").trim(); if (isAddress(s)) return s; const n = s.toLowerCase(); if (!isName(n)) return null; const d = await ask(get, `${tzkt}/v1/domains?name=${encodeURIComponent(n)}&select=address&limit=1`); return isAddress(d?.[0]?.address || d?.[0] || "") ? d[0].address || d[0] : null; }
/* by the contract, never by the name: there are four other collections calling themselves Tez Dozen */
export async function whatHave(address, { get = fetch, tzkt = "https://api.tzkt.io", lookFor = LOOK_FOR } = {}) { const d = await ask(get, `${tzkt}/v1/tokens/balances?account=${address}&token.contract.in=${lookFor.map((x) => x.contract).join(",")}&token.standard=fa2&balance.gt=0&limit=1&select=token.contract.address`); const c = d?.[0]?.address || d?.[0]; return lookFor.find((x) => x.contract === c)?.name || null; }
const plain = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export async function saidSo(address, words, { get = fetch, objkt = "https://data.objkt.com/v3/graphql" } = {}) { const d = await ask(get, objkt, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: "query($a:String!){holder_by_pk(address:$a){description}}", variables: { a: address } }) }); return ` ${plain(d?.data?.holder_by_pk?.description)} `.includes(` ${plain(words)} `); }
