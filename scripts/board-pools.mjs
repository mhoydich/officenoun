/* the big board's pools. for every coin in public/market/floor/board.json this finds the accounts on solana that hold the SOL,
   the dollars and the PUMP in its pools, and writes them in next to the coin. then anybody's browser can read what's really in there with
   one question to the chain, and nobody has to take a website's word for it. run it when the list changes, or once in a while,
   because people open new pools:   node scripts/board-pools.mjs
   dexscreener says which pools there are. each kind of pool keeps the addresses of its two accounts in its own spot. */
import { createHash } from 'node:crypto'; import { readFileSync, writeFileSync } from 'node:fs';
import { SOL, PUMP, CASH, accountsOf, base58 } from '../public/market/floor/numbers.js';
const FILE = new URL('../public/market/floor/board.json', import.meta.url), RPC = process.env.RPC || 'https://api.mainnet-beta.solana.com';
const SPOTS = { /* whose pool, and where in it the two accounts are written down */
  '675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8': [336, 368], /* raydium */
  'CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C': [72, 104], /* raydium's newer one */
  'CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK': [137, 169], /* raydium, concentrated */
  'pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA': [139, 171], /* pumpswap */
  'whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc': [133, 213], /* orca */
  'LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo': [152, 184], /* meteora, in bins */
  'cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG': [232, 264], /* meteora, the second */
};
const fingerprint = (coins) => createHash('sha256').update(coins.map((c) => [c.mint, ...accountsOf(c)].join()).join('|')).digest('hex').slice(0, 8);
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function ask(url, how) { for (let i = 0; ; i++) { try { const r = await fetch(url, { signal: AbortSignal.timeout(20000), ...how }); if (!r.ok) throw new Error('said ' + r.status); const j = await r.json(); if (j.error) throw new Error(j.error.message); return j; } catch (e) { if (i > 7) throw e; await wait(1500 * (i + 1)); } } }
async function accounts(keys, slice) {
  const out = []; for (let i = 0; i < keys.length; i += 100) out.push(...(await ask(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getMultipleAccounts', params: [keys.slice(i, i + 100), { encoding: 'base64', ...(slice ? { dataSlice: slice } : {}) }] }) })).result.value);
  return out.map((a) => a && { by: a.owner, data: Buffer.from(a.data[0], 'base64') });
}
const kindOf = (mint) => (mint === SOL ? 'sol' : mint === PUMP ? 'pump' : CASH.has(mint) ? 'usd' : null);
const board = JSON.parse(readFileSync(FILE, 'utf8')), found = [], told = {};
for (const c of board.coins) {
  const pairs = await ask('https://api.dexscreener.com/token-pairs/v1/solana/' + c.mint); await wait(220); told[c.mint] = { sol: 0, usd: 0, pump: 0 };
  for (const p of pairs) {
    const base = p.baseToken.address === c.mint, other = base ? p.quoteToken.address : p.baseToken.address, n = base ? p.liquidity?.quote : p.liquidity?.base; const kind = kindOf(other); if (!(n > 0) || !kind) continue;
    told[c.mint][kind] += n; found.push({ mint: c.mint, pool: p.pairAddress, kind, n, dex: p.dexId + ' ' + (p.labels || []) });
  }
}
const pools = await accounts(found.map((f) => f.pool)), odd = {};
found.forEach((f, i) => { const s = pools[i] && SPOTS[pools[i].by]; if (!s) { odd[f.dex] = (odd[f.dex] || 0) + 1; return; } f.two = s.map((at) => base58(pools[i].data.subarray(at, at + 32))); });
const both = found.flatMap((f) => (f.two || []).map((key) => ({ f, key }))), held = await accounts(both.map((x) => x.key));
both.forEach(({ f, key }, i) => { const a = held[i]; if (!a || a.data.length < 72) return; const mint = base58(a.data.subarray(0, 32)); if (kindOf(mint) === f.kind) { f.key = key; f.has = Number(a.data.readBigUInt64LE(64)) / (mint === SOL ? 1e9 : 1e6); } });
const px = await ask('https://lite-api.jup.ag/price/v3?ids=' + SOL + ',' + PUMP), rate = { sol: px[SOL].usdPrice, usd: 1, pump: px[PUMP].usdPrice }; let all = 0, kept = 0;
for (const c of board.coins) {
  const mine = found.filter((f) => f.mint === c.mint), worth = (f) => (f.has ?? 0) * rate[f.kind], t = told[c.mint], total = t.sol * rate.sol + t.usd + t.pump * rate.pump, seen = new Set();
  const good = mine.filter((f) => f.key && !seen.has(f.key) && seen.add(f.key)).sort((a, b) => worth(b) - worth(a)), keep = good.filter((f, i) => i === 0 || worth(f) > Math.max(300, total * 0.004));
  delete c.sol; delete c.usd; delete c.pump; for (const k of ['sol', 'usd', 'pump']) { const v = keep.filter((f) => f.kind === k).map((f) => f.key); if (v.length) c[k] = v; }
  const has = keep.reduce((n, f) => n + worth(f), 0); all += total; kept += has; if (Math.abs(has / total - 1) > 0.05) console.log(c.symbol || c.mint, 'dexscreener', Math.round(total), 'the chain', Math.round(has), 'left out:', mine.filter((f) => !f.key).sort((a, b) => b.n - a.n).slice(0, 3).map((f) => f.dex + ' ' + Math.round(f.n * rate[f.kind])).join(', '));
}
console.log('kinds of pool we can’t read:', odd); console.log(board.coins.length, 'coins,', board.coins.reduce((n, c) => n + (c.sol?.length || 0) + (c.usd?.length || 0) + (c.pump?.length || 0), 0), 'accounts, $' + Math.round(kept).toLocaleString('en-US'), 'on the chain, $' + Math.round(all).toLocaleString('en-US'), 'by dexscreener');
if (process.argv[2] !== '--look') {
  const { coins, ...head } = board; head.pools = new Date().toISOString().slice(0, 10) + '-' + fingerprint(coins); /* which list this is. two hours only compare if they counted the same one */
  writeFileSync(FILE, '{\n' + Object.entries(head).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join('') + ' "coins": [\n' + coins.map((c) => '  ' + JSON.stringify(c)).join(',\n') + '\n ]\n}\n');
}
