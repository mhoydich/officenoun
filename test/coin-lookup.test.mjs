// officenoun.pages.dev/coin: one coin, looked up for somebody else's agent. everybody it asks is made up here
import test from "node:test";
import assert from "node:assert/strict";
import { coin, named, whose } from "../functions/_lib/look.js";
import { answer } from "../functions/coin.js";
import { OFFICE, OURS, USDC, cardOf, cardSays, coinSays, onAWebsite, vaultsOf } from "../public/market/floor/numbers.js";

const THEIRS = "9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump", POOL = "Fk56jfsWWSTWuxpbdBC6aWgjdKaSAC4EMhTTPkFoeURu", WSOL = "So11111111111111111111111111111111111111112";
const token = (id, more = {}) => ({ id, name: "Tea", symbol: "TEA", decimals: 6, usdPrice: 0.01, mcap: 10000, liquidity: 8000, holderCount: 5, audit: { mintAuthorityDisabled: true, freezeAuthorityDisabled: true }, ...more });
const world = ({ t, others = [], pays = (usd) => usd * 0.98, extensions = [], has = 0, inside = 4000, dex = true, pools = {} }) => async (url, o) => {
  const json = (x, status = 200) => new Response(JSON.stringify(x), { status }), u = String(url), ask = o?.body && JSON.parse(o.body);
  if (u.includes("/tokens/v2/search")) return json([t, ...others]);
  if (u.includes("/price/v3")) return json({ [WSOL]: { usdPrice: 100 } });
  if (u.includes("dexscreener") && !dex) return json({ error: "slow down" }, 429);
  if (u.includes("dexscreener")) return json([{ dexId: "pumpswap", pairAddress: POOL, baseToken: { address: t.id, symbol: "TEA", name: "Tea" }, quoteToken: { address: WSOL }, priceUsd: "0.01", liquidity: { quote: inside / 100, base: 1, usd: inside * 2 }, txns: { h24: { buys: 1, sells: 1 } } }]);
  if (u.includes("/swap/v1/quote")) { const usd = (Number(new URL(u).searchParams.get("amount")) / 1e6) * 0.01, got = pays(usd); return got === null ? json({ error: "no route" }, 400) : json({ outAmount: String(Math.round(got * 1e6)), contextSlot: 1000 + Math.round(usd / 1000) }); }
  if (ask?.method === "getTokenAccountsByOwner") { assert.equal(ask.params[0], OFFICE); return json({ result: { value: has ? [{ account: { data: { parsed: { info: { tokenAmount: { amount: String(has) } } } } } }] : [] } }); }
  if (ask?.method === "getAccountInfo") return json({ result: { value: ask.params[0] === t.id ? { data: { parsed: { info: { extensions } } } } : null } });
  if (ask?.method === "getMultipleAccounts") return json({ result: { value: ask.params[0].map((k) => pools[k] ?? null) } });
  return json({ result: { value: [] } });
};
const looking = async (w, id) => { const was = globalThis.fetch; globalThis.fetch = world(w); try { return (await coin(id)).body; } finally { globalThis.fetch = was; } };

test("every answer says whether the coin's ours, and whether we hold some", async () => {
  const ours = await looking({ t: token(OURS, { dev: OFFICE }), has: 5 }, OURS); assert.equal(ours.whose.we_made_it, true); assert.equal(ours.whose.we_hold_some, true); assert.ok(ours.says.includes("We made this coin and we hold some."));
  const held = await looking({ t: token(THEIRS), has: 5 }, THEIRS); assert.equal(held.whose.we_made_it, false); assert.equal(held.whose.we_hold_some, true); assert.ok(held.says.some((s) => /We didn't make this coin\. Our wallet has some/.test(s)));
  const none = await looking({ t: token(THEIRS) }, THEIRS); assert.equal(none.whose.we_hold_some, false);
});

test("a blank never stands in for an answer about who holds it, and a warning says why", async () => {
  // a stranger reads an empty field as a no, so there's always a sentence next to it
  const ours = whose(true, null); assert.equal(ours.we_hold_some, true); assert.equal(ours.read_just_now, false); assert.match(ours.how_we_know, /said we hold some of our own coins/);
  const theirs = whose(false, null); assert.equal(theirs.we_hold_some, null); assert.equal(theirs.read_just_now, false); assert.match(theirs.how_we_know, /can’t say/);
  const dollar = await looking({ t: token(THEIRS) }, USDC); assert.deepEqual([dollar.whose.we_made_it, dollar.whose.we_hold_some, dollar.whose.read_just_now], [false, false, true]);
  const fine = await looking({ t: token(THEIRS) }, THEIRS); assert.equal(fine.warning, false); assert.deepEqual(fine.warning_because, []); assert.match(fine.warning_rule, /It's true when/);
  const bad = await looking({ t: token(THEIRS, { audit: { mintAuthorityDisabled: false, freezeAuthorityDisabled: false } }) }, THEIRS); assert.equal(bad.warning, true); assert.equal(bad.warning_because.length, 2);
});

test("the last hundred of a big sale, and when we asked", async () => {
  const b = await looking({ t: token(THEIRS), pays: (usd) => (usd > 4950 ? 3000 : usd > 4000 ? 2960 : usd * 0.98) }, THEIRS);
  assert.equal(b.money.last_100_of_5000_gets, 40); assert.deepEqual([b.money.quoted.first_slot, b.money.quoted.last_slot], [1000, 1005]); assert.ok(b.says.some((s) => /last \$100 of a \$5,000 sale brings back \$40\.00/.test(s)));
  // a price for more money than there is in the pools is a price nobody can pay
  const thin = await looking({ t: token(THEIRS), inside: 50 }, THEIRS); assert.equal(thin.money.if_you_sold[1].gets, null); assert.equal(thin.money.last_100_of_5000_gets, null); assert.ok(thin.says.some((s) => /Nobody could sell \$1,000 of it/.test(s)));
});

test("who can still do what to it", async () => {
  const b = await looking({ t: token(THEIRS), extensions: [{ extension: "permanentDelegate", state: { delegate: OFFICE } }, { extension: "transferHook", state: { authority: null, programId: null } }, { extension: "tokenMetadata", state: { updateAuthority: OFFICE, uri: "https://example.com/a.json" } }] }, THEIRS);
  assert.deepEqual(b.maker.other_powers, ["permanentDelegate"]); assert.equal(b.maker.can_change_its_name, true); assert.equal(b.warning, true); assert.ok(b.says.includes("Somebody can take it out of anybody's wallet."));
  const plain = coinSays({ data: { parsed: { info: { extensions: [{ extension: "tokenMetadata", state: { updateAuthority: null, uri: "ipfs://x" } }] } } } }); assert.deepEqual(plain, { open: false, uri: "ipfs://x", extras: [] });
  // an older coin's name is written down somewhere else: this is where Fartcoin's is
  assert.equal(await cardOf(THEIRS), "9XQ1xyaxP4ALeRbzj9Rm9KByCuwcLjf5yJ4nbyKLxG5u");
  const put = (t) => { const w = new TextEncoder().encode(t), n = new Uint8Array(4 + w.length); new DataView(n.buffer).setUint32(0, w.length, true); n.set(w, 4); return [...n]; }, card = (open) => btoa(String.fromCharCode(4, ...new Array(64).fill(7), ...put("Tea"), ...put("TEA"), ...put("ipfs://tea"), 0, 0, 0, 1, open ? 1 : 0, 0, 0, 0, 0, 0));
  assert.deepEqual(cardSays(card(true)), { name: "Tea", symbol: "TEA", uri: "ipfs://tea", open: true }); assert.equal(cardSays(card(false)).open, false); assert.equal(cardSays("AAAA"), null);
});

test("a picture that's a file on somebody's website can be swapped, even when nobody can change the coin", async () => {
  for (const u of ["https://officenoun-pump-meta.mhoydich.workers.dev", "https://example.com/a.json", "http://x.example/ipns/k51"]) assert.equal(onAWebsite(u), true, u);
  for (const u of ["ipfs://QmX", "https://ipfs.io/ipfs/QmX", "https://bafybeif.ipfs.w3s.link/a.json", "https://arweave.net/x", "ar://x", "", null, undefined]) assert.equal(onAWebsite(u), false, String(u));
  const says = async (uri, updateAuthority = null, id = THEIRS) => { const b = await looking({ t: token(id), extensions: [{ extension: "tokenMetadata", state: { updateAuthority, uri } }] }, id); return [b.says.join(" "), b.maker.picture_file_can_be_swapped]; };
  const site = await says("https://example.com/a.json"); assert.match(site[0], /Nobody can change its name\. Its picture is a file on a website, though, so whoever runs that can swap it\./); assert.equal(site[1], true);
  const fixed = await says("https://ipfs.io/ipfs/QmX"); assert.doesNotMatch(fixed[0], /swap|change its name/); assert.equal(fixed[1], false);
  const open = await says("https://ipfs.io/ipfs/QmX", OFFICE); assert.match(open[0], /Its name and picture can still be changed\./); assert.equal(open[1], true);
  // on our own coin it says so about us
  const ours = await says("https://officenoun-pump-meta.mhoydich.workers.dev", null, OURS); assert.match(ours[0], /Nobody can change its name, us included\. Its picture is a file on our own site, so that part we could change\./);
});

test("when dexscreener won't answer, it reads the pool itself and says at least", async () => {
  const SWAP = "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA", b64 = (b) => Buffer.from(b).toString("base64"), pool = new Uint8Array(301).fill(3); pool.fill(4, 139, 171); pool.fill(5, 171, 203); const [mine, theirs] = vaultsOf(SWAP, b64(pool));
  const key = (t) => { let n = 0n; for (const c of t) n = n * 58n + BigInt("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz".indexOf(c)); return Uint8Array.from(n.toString(16).padStart(64, "0").match(/../g), (h) => parseInt(h, 16)); };
  const till = (mint, n) => { const b = new Uint8Array(72); b.set(key(mint)); new DataView(b.buffer).setBigUint64(64, BigInt(n), true); return { data: [b64(b), "base64"] }; };
  const pools = { [POOL]: { owner: SWAP, data: [b64(pool), "base64"] }, [mine]: till(THEIRS, 9e11), [theirs]: till(WSOL, 40e9) };
  const b = await looking({ t: token(THEIRS, { graduatedPool: POOL }), dex: false, pools }, THEIRS); assert.equal(b.money.inside_usd, 4000); assert.equal(b.money.inside_is_at_least, true);
  assert.match(b.says[0], /has at least \$4,000 in it\. That's what's in the pools we could read ourselves just now, and there could be more in others\./); assert.doesNotMatch(b.says[0], /the most that everybody selling/);
  // there could be more money in a pool we didn't see, so a price isn't struck out for being more than we counted
  const more = await looking({ t: token(THEIRS, { graduatedPool: POOL }), dex: false, pools: { ...pools, [theirs]: till(WSOL, 1e9) } }, THEIRS); assert.equal(more.money.if_you_sold[1].gets, 980);
  // and if nobody will tell us anything, it says that
  const blind = await looking({ t: token(THEIRS, { graduatedPool: POOL }), dex: false }, THEIRS); assert.equal(blind.money.inside_usd, null); assert.match(blind.says[0], /we can't say how much money is in it/);
  const usual = await looking({ t: token(THEIRS) }, THEIRS); assert.equal(usual.money.inside_is_at_least, false); assert.match(usual.says[0], /That's the most that everybody selling could take out between them\./);
});

test("a name comes back as addresses, and the rule for counting is written next to the count", async () => {
  const other = token("DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", { name: "t.e.a", symbol: "tea" }), far = token(USDC, { name: "Coffee", symbol: "CUP" }), was = globalThis.fetch;
  const b = await looking({ t: token(THEIRS), others: [other, far] }, THEIRS); assert.equal(b.same_name.at_least, 1); assert.match(b.same_name.rule, /one letter swapped isn't counted/);
  globalThis.fetch = world({ t: token(THEIRS), others: [other, far] }); try { const n = await named("$tea"); assert.equal(n.body.coins.length, 2); assert.ok(n.body.says.some((s) => /Ask your person for the address/.test(s))); } finally { globalThis.fetch = was; }
});

test("plain lines for whoever wants them, and nothing gets kept when nobody answers", async () => {
  const r = answer({ says: ["One.", "Two."], page: "https://officenoun.xyz/market/floor/" }, 200, true), t = await r.text(); assert.match(t, /^One\.\nTwo\.\nSee it: https/); assert.match(t, /not advice/); assert.match(r.headers.get("content-type"), /text\/plain/); assert.equal(r.headers.get("access-control-allow-origin"), "*");
  const busy = answer({ found: null, says: ["Try again in a minute."] }, 503, false); assert.equal(busy.headers.get("cache-control"), "no-store"); assert.equal(busy.headers.get("retry-after"), "30");
});
