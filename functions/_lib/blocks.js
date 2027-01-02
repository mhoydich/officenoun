/* reading the newest block off eight blockchains, or one we've been told about. no keys, nobody signs in, and we only ever read */
const WAIT = 4000, NEXT = 700, NUM = (h) => Number.parseInt(h, 16);
async function ask(u, body) { const r = await fetch(u, { ...(body ? { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } } : {}), signal: AbortSignal.timeout(WAIT) }); if (!r.ok) throw new Error(`${r.status}`); return r.json(); }
async function rpc(u, method, params) { const r = await ask(u, { jsonrpc: "2.0", id: 1, method, params }); if (r.error || r.result === undefined || r.result === null) throw new Error("nothing"); return r.result; }
const evm = (...urls) => ({ urls, read: async (u, n) => { const b = await rpc(u, "eth_getBlockByNumber", [n ? `0x${n.toString(16)}` : "latest", false]); return { n: NUM(b.number), t: NUM(b.timestamp), tx: b.transactions.length }; } });
const UTC = (s) => Math.floor(Date.parse(s) / 1000);
export const CHAINS = {
  base: evm("https://base-rpc.publicnode.com", "https://base.drpc.org", "https://base-mainnet.public.blastapi.io", "https://base.meowrpc.com", "https://base-public.nodies.app", "https://mainnet.base.org"),
  solana: { urls: ["https://solana-rpc.publicnode.com", "https://api.mainnet-beta.solana.com", "https://solana-mainnet.gateway.tatum.io"], read: async (u, n) => { if (!n) return { n: await rpc(u, "getSlot", [{ commitment: "confirmed" }]), t: Math.floor(Date.now() / 1000) }; const b = await rpc(u, "getBlock", [n, { transactionDetails: "signatures", rewards: false, maxSupportedTransactionVersion: 0, commitment: "confirmed" }]); return { n, t: b.blockTime, tx: b.signatures.length }; } },
  bnb: evm("https://bsc-rpc.publicnode.com", "https://bsc-dataseed1.defibit.io", "https://bsc.drpc.org", "https://bsc-dataseed.binance.org"),
  etherlink: evm("https://node.mainnet.etherlink.com"),
  polygon: evm("https://polygon-bor-rpc.publicnode.com"),
  tezos: { urls: ["https://api.tzkt.io"], read: async (u, n) => { const b = n ? await ask(`${u}/v1/blocks/${n}`) : (await ask(`${u}/v1/blocks?sort.desc=level&limit=1`))[0]; let tx; try { tx = await ask(`${u}/v1/operations/transactions/count?level=${b.level}`); } catch {} const who = b.producer || b.proposer || {}; return { n: b.level, t: UTC(b.timestamp), ...(Number.isInteger(tx) ? { tx } : {}), by: String(who.alias || "").replace(/[^\p{L}\p{N} .&'’-]/gu, "").trim().slice(0, 28) || null }; } },
  ethereum: evm("https://ethereum-rpc.publicnode.com", "https://eth.drpc.org"),
  bitcoin: { urls: ["https://mempool.space/api"], read: async (u, n) => { const b = (await ask(`${u}/v1/blocks${n ? `/${n}` : ""}`))[0]; if (n && b.height !== n) throw new Error("nothing"); return { n: b.height, t: b.timestamp, tx: b.tx_count, by: String(b.extras?.pool?.name || "").replace(/[^\p{L}\p{N} .&'’-]/gu, "").trim().slice(0, 28) || null }; } },
};
/* ask the first place. if it says no, or it's still thinking after a bit, ask the next one as well. whoever's first wins */
export function read(id, n) {
  const k = CHAINS[id], tried = []; let i = 0, live = 0, done = false, wait;
  return new Promise((ok, no) => {
    const go = () => {
      clearTimeout(wait); if (done || i >= k.urls.length) return; const u = k.urls[i++]; live++; wait = setTimeout(go, NEXT);
      k.read(u, n).then((b) => { if (!Number.isSafeInteger(b.n) || !(b.t > 0)) throw new Error("odd"); if (!done) { done = true; clearTimeout(wait); ok(b); } }).catch((e) => { live--; tried.push(`${new URL(u).host}: ${e.name === "TimeoutError" ? "too slow" : String(e.message).slice(0, 40)}`); if (done) return; if (i < k.urls.length) go(); else if (!live) { done = true; clearTimeout(wait); no(Object.assign(new Error("nobody"), { tried })); } });
    };
    go();
  });
}
const TZ = "https://api.tzkt.io/v1", OURS = "KT1JmXsLWnLFWc2quAL3ju5wPup8yZxMMem5";
export const bakers = async () => ({ bakers: await ask(`${TZ}/delegates/count?active=true`) });
/* whether anybody's got a name. not who */
export async function named(q) { const d = (await ask(`${TZ}/domains?name=${q}.tez`))[0]; if (!d) return { name: q, taken: false }; const until = UTC(d.expiration); return until > Date.now() / 1000 ? { name: q, taken: true } : { name: q, taken: false, until }; }
/* whether somebody's got one of our free pieces. they type a name ending in .tez, or an address */
export async function ours(q) { let a = q; if (!/^(tz[1-4]|KT1)[1-9A-HJ-NP-Za-km-z]{33}$/.test(q)) { const d = (await ask(`${TZ}/domains?name=${q}.tez`))[0]; if (!d?.address?.address) return { found: false }; a = d.address.address; } const n = await ask(`${TZ}/tokens/balances/count?account=${a}&token.contract=${OURS}&balance.gt=0`); return { found: true, has: n }; }
