/* what's true about the coin right now: the price from its own pool, and the last few trades, read off the chain */
export const COIN = "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu", POOL = "Fk56jfsWWSTWuxpbdBC6aWgjdKaSAC4EMhTTPkFoeURu", SOL = "So11111111111111111111111111111111111111112", RPCS = ["https://solana-rpc.publicnode.com", "https://api.mainnet-beta.solana.com", "https://solana.publicnode.com"], TRADES = "https://api.geckoterminal.com/api/v2/networks/solana/pools/" + POOL + "/trades", PRICE = "https://lite-api.jup.ag/tokens/v2/search?query=" + COIN + "," + SOL, PAIR = "https://api.dexscreener.com/latest/dex/pairs/solana/" + POOL;
/* one transaction in the pool. null if it isn't somebody trading */
export function trade(tx) {
  const m = tx?.meta; if (!m || m.err) return null; const moved = new Map(), after = new Map();
  const add = (list, sign, by) => { for (const b of list || []) { const k = b.owner + " " + b.mint; by.set(k, (by.get(k) || 0) + sign * Number(b.uiTokenAmount?.amount || 0) / 10 ** (b.uiTokenAmount?.decimals ?? 0)); } };
  add(m.postTokenBalances, 1, moved); add(m.preTokenBalances, -1, moved); add(m.postTokenBalances, 1, after);
  const coins = moved.get(POOL + " " + COIN) || 0, sol = moved.get(POOL + " " + SOL) || 0; if (!(coins * sol < 0)) return null;
  return { at: tx.blockTime, in: coins < 0, sol: Math.abs(sol), coinsLeft: after.get(POOL + " " + COIN), solLeft: after.get(POOL + " " + SOL) };
}
const soon = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("too slow")), ms))]);
const json = async (r) => { if (!r.ok) throw new Error("said " + r.status); return r.json(); };
/* ways to read the chain, in order. the one that answered last time goes first. some of them don't talk to cloudflare */
let first = 0;
async function rpc(method, params) {
  let why; for (let i = 0; i < RPCS.length; i++) { const k = (first + i) % RPCS.length; try {
    const j = await soon(fetch(RPCS[k], { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }), 1500).then(json); if (j.error) throw new Error(j.error.message); first = k; return j.result;
  } catch (e) { why = e; } } throw why;
}
const known = new Map(); /* trades already read, by signature. it lasts as long as this copy of the program does */
async function chain(sol) {
  const sigs = await rpc("getSignaturesForAddress", [POOL, { limit: 24, commitment: "confirmed" }]), want = sigs.filter((s) => !s.err && !known.has(s.signature)).slice(0, 9);
  for (let i = 0; i < want.length; i += 3) await Promise.all(want.slice(i, i + 3).map((s) => rpc("getTransaction", [s.signature, { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "confirmed" }]).then((t) => known.set(s.signature, trade(t))).catch(() => 0)));
  while (known.size > 60) known.delete(known.keys().next().value);
  return sigs.map((s) => known.get(s.signature)).filter(Boolean).map((t) => ({ at: t.at, in: t.in, usd: t.sol * sol })).filter((t) => t.usd >= 0.5).slice(0, 4); /* a trade of half a cent is a bot clearing its throat */
}
/* the same trades from somebody who reads the chain for a living */
export const listed = (j) => j.data.map((d) => d.attributes).filter((a) => Number(a.volume_in_usd) >= 0.5).slice(0, 4).map((a) => ({ at: Date.parse(a.block_timestamp) / 1000, in: a.kind === "buy", usd: Number(a.volume_in_usd) }));
export function priced(list) {
  const t = list.find((x) => x.id === COIN), d = t.stats24h || {}, h = t.stats1h || {}; if (!(t.usdPrice > 0)) throw new Error("no price");
  return { price: t.usdPrice, change: d.priceChange || 0, cap: t.mcap, pool: t.liquidity, day: (d.buyVolume || 0) + (d.sellVolume || 0), holders: t.holderCount, hour: { in: h.buyVolume || 0, buys: h.numBuys || 0, out: h.sellVolume || 0, sells: h.numSells || 0 }, sol: list.find((x) => x.id === SOL)?.usdPrice };
}
export function paired(j) { const p = j.pair || j.pairs[0], usd = Number(p.priceUsd), sol = usd / Number(p.priceNative); return { price: usd, change: p.priceChange?.h24 || 0, cap: p.marketCap, pool: p.liquidity.quote * sol, day: p.volume?.h24, sol, hour: { in: 0, buys: p.txns?.h1?.buys || 0, out: 0, sells: p.txns?.h1?.sells || 0 } }; }
/* shy is true when nobody would read us the trades a moment ago, so there's no use waiting for them again */
export async function look(shy = false) {
  const s = await soon(fetch(PRICE), 2500).then(json).then(priced).catch(() => soon(fetch(PAIR), 2500).then(json).then(paired));
  const [trades, sell_] = await Promise.all([
    shy ? null : soon(chain(s.sol), 3500).catch(() => soon(fetch(TRADES, { headers: { accept: "application/json" } }), 2000).then(json).then(listed)).catch(() => null),
    sell(s.price, s.pool / s.price * 0.89),
  ]);
  return { ...s, trades: trades || [], sell: sell_, shy: !shy && !trades };
}
/* who answers from here, for the desks: /live/floor/check.json */
export async function check() {
  const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getSignaturesForAddress", params: [POOL, { limit: 1 }] }), post = { method: "POST", headers: { "content-type": "application/json" }, body };
  const ask = async ([url, how]) => { const t = Date.now(); try { const r = await soon(fetch(url, how), 5000), text = await r.text(); return { url, status: r.status, ms: Date.now() - t, says: text.slice(0, 90) }; } catch (e) { return { url, status: 0, ms: Date.now() - t, says: String(e.message).slice(0, 90) }; } };
  /* and the ones that take a lot of accounts at once, for pointcast's hourly record of the trading floor */
  const many = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getMultipleAccounts", params: [[POOL, COIN], { encoding: "base64", dataSlice: { offset: 0, length: 8 }, commitment: "confirmed" }] }) };
  return Promise.all([...RPCS.map((u) => [u, post]), ["https://solana-mainnet.gateway.tatum.io", many], ["https://solana.api.pocket.network", many], [TRADES], [PRICE], [PAIR]].map(ask));
}
/* what you'd really get for $100, $1,000 and $5,000 of it, asked for once a minute. if nobody answers, it's worked out from the pool */
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"; let got = null;
async function sell(price, coins) {
  if (got && Date.now() - got.at < 60000) return got.is;
  const all = price * coins, sum = (d) => { const x = (d / all) * 0.995; return (all * x) / (1 + x); };
  const is = []; for (const d of [100, 1000, 5000]) { const q = await soon(fetch(`https://lite-api.jup.ag/swap/v1/quote?inputMint=${COIN}&outputMint=${USDC}&amount=${Math.floor((d / price) * 1e6)}&slippageBps=300`), 2500).then((r) => (r.ok ? r.json() : null)).catch(() => null); is.push(q?.outAmount ? Number(q.outAmount) / 1e6 : sum(d)); }
  got = { at: Date.now(), is }; return is;
}
