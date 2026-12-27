/* what's true about the coin right now: the price from its own pool, and the last few trades, read off the chain */
export const COIN = "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu", POOL = "Fk56jfsWWSTWuxpbdBC6aWgjdKaSAC4EMhTTPkFoeURu", SOL = "So11111111111111111111111111111111111111112", RPC = "https://solana-rpc.publicnode.com";
/* one transaction in the pool. null if it isn't somebody trading */
export function trade(tx) {
  const m = tx?.meta; if (!m || m.err) return null; const moved = new Map(), after = new Map();
  const add = (list, sign, by) => { for (const b of list || []) { const k = b.owner + " " + b.mint; by.set(k, (by.get(k) || 0) + sign * Number(b.uiTokenAmount?.amount || 0) / 10 ** (b.uiTokenAmount?.decimals ?? 0)); } };
  add(m.postTokenBalances, 1, moved); add(m.preTokenBalances, -1, moved); add(m.postTokenBalances, 1, after);
  const coins = moved.get(POOL + " " + COIN) || 0, sol = moved.get(POOL + " " + SOL) || 0; if (!(coins * sol < 0)) return null;
  return { at: tx.blockTime, in: coins < 0, sol: Math.abs(sol), coinsLeft: after.get(POOL + " " + COIN), solLeft: after.get(POOL + " " + SOL) };
}
const soon = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("too slow")), ms))]);
async function rpc(method, params) {
  for (let i = 0; ; i++) try {
    const r = await soon(fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }), 4000), j = await r.json(); if (j.error || !r.ok) throw new Error(method + " " + (j.error?.message || r.status)); return j.result;
  } catch (e) { if (i > 1) throw e; }
}
const known = new Map(); /* trades already read, by signature. it lasts as long as this copy of the program does */
export async function look() {
  const [pair, sigs] = await Promise.all([soon(fetch("https://api.dexscreener.com/latest/dex/pairs/solana/" + POOL), 4000).then((r) => r.json()).then((j) => j.pair || j.pairs?.[0]), rpc("getSignaturesForAddress", [POOL, { limit: 14, commitment: "confirmed" }]).catch(() => [])]);
  const want = sigs.filter((s) => !s.err && !known.has(s.signature)).slice(0, 8);
  for (let i = 0; i < want.length; i += 3) await Promise.all(want.slice(i, i + 3).map((s) => rpc("getTransaction", [s.signature, { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "confirmed" }]).then((t) => known.set(s.signature, trade(t))).catch(() => 0)));
  while (known.size > 60) known.delete(known.keys().next().value);
  const price = Number(pair.priceUsd), usd = price / Number(pair.priceNative), trades = sigs.map((s) => known.get(s.signature)).filter(Boolean).slice(0, 4);
  return { price, change: pair.priceChange?.h24 ?? 0, cap: pair.marketCap, pool: pair.liquidity.quote * usd, day: pair.volume?.h24, trades: trades.map((t) => ({ at: t.at, in: t.in, usd: t.sol * usd })), sell: await sell(price, pair.liquidity.base) };
}
/* what you'd really get for $100, $1,000 and $5,000 of it, asked for once a minute. if nobody answers, it's worked out from the pool */
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"; let got = null;
async function sell(price, coins) {
  if (got && Date.now() - got.at < 60000) return got.is;
  const all = price * coins, sum = (d) => { const x = (d / all) * 0.995; return (all * x) / (1 + x); };
  const is = []; for (const d of [100, 1000, 5000]) { const q = await soon(fetch(`https://lite-api.jup.ag/swap/v1/quote?inputMint=${COIN}&outputMint=${USDC}&amount=${Math.floor((d / price) * 1e6)}&slippageBps=300`), 2500).then((r) => (r.ok ? r.json() : null)).catch(() => null); is.push(q?.outAmount ? Number(q.outAmount) / 1e6 : sum(d)); }
  got = { at: Date.now(), is }; return is;
}
