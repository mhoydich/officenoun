/* the trading floor: the sums. no page in here, so the tests and the live stream can use the same ones. */
export const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', SOL = 'So11111111111111111111111111111111111111112';
export const OURS = '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu', POOL = 'Fk56jfsWWSTWuxpbdBC6aWgjdKaSAC4EMhTTPkFoeURu', OFFICE = '4MwBgQYUL6sc1ke9mUUq3xPKcMhQjheufYbHo954vReh';
export const isKey = (s) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
export const ends = (s) => s.slice(0, 4) + '…' + s.slice(-4);

/* $66.2M, $2.11M, $7,446, $42.10, $0.0000538 */
export function money(n) {
  if (!Number.isFinite(n)) return '—';
  const a = Math.abs(n), s = n < 0 ? '−' : '';
  if (a >= 1e9) return s + '$' + trim(a / 1e9) + 'B';
  if (a >= 1e6) return s + '$' + trim(a / 1e6) + 'M';
  if (a >= 1000) return s + '$' + Math.round(a).toLocaleString('en-US');
  if (a >= 1 || a === 0) return s + '$' + a.toFixed(2);
  if (a >= 0.01) return s + '$' + a.toFixed(2);
  if (a >= 0.0001) return s + '$' + a.toFixed(5);
  const lead = Math.floor(-Math.log10(a)); return s + '$' + a.toFixed(lead + 3);
}
/* a price needs its small digits: $0.0663, $1.24, $0.0000539 */
export const price = (n) => (!Number.isFinite(n) ? '—' : n >= 1 || n === 0 ? money(n) : '$' + n.toFixed(Math.min(16, Math.floor(-Math.log10(n)) + 3)));
/* for a column of them: $1.05M, $940K, $47.1K, $7,446 */
export const brief = (n) => (Number.isFinite(n) && n >= 1e4 && n < 999500 ? '$' + (n >= 1e5 ? Math.round(n / 1000) : (n / 1000).toFixed(1)) + 'K' : money(n));
const trim = (x) => (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2));
export const count = (n) => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '—');
export function percent(x) { if (!Number.isFinite(x)) return '—'; const p = x * 100; return p === 0 ? '0%' : p < 0.1 ? 'under 0.1%' : p < 10 ? p.toFixed(1).replace(/\.0$/, '') + '%' : Math.round(p) + '%'; }
export function change(p) { if (!Number.isFinite(p)) return '—'; const a = Math.abs(p); return (p > 0.004 ? '+' : p < -0.004 ? '−' : '') + (a >= 100 ? a.toFixed(0) : a >= 10 ? a.toFixed(1) : a.toFixed(2)) + '%'; }

/* what jupiter says about one coin, boiled down to what a trader would ask */
export function facts(t) {
  const d = t.stats24h || {}, a = t.audit || {}, sum = (x, y) => (x || 0) + (y || 0), traded = sum(d.buyVolume, d.sellVolume), real = sum(d.buyOrganicVolume, d.sellOrganicVolume), cap = t.mcap ?? t.fdv;
  return {
    id: t.id, name: t.name, symbol: t.symbol, icon: t.icon, decimals: t.decimals, price: t.usdPrice, cap, inside: t.liquidity, part: cap > 0 && t.liquidity >= 0 ? t.liquidity / cap : NaN,
    traded, real, realShare: traded > 0 ? Math.min(1, real / traded) : NaN, times: t.liquidity > 0 ? traded / t.liquidity : NaN, buys: d.numBuys || 0, sells: d.numSells || 0, traders: d.numTraders || 0,
    day: d.priceChange, holders: t.holderCount, more: a.mintAuthorityDisabled === true ? false : a.mintAuthorityDisabled === undefined ? null : true, freeze: a.freezeAuthorityDisabled === true ? false : a.freezeAuthorityDisabled === undefined ? null : true,
    top: a.topHoldersPercentage, made: a.devMints, crossed: a.devMigrations, born: t.createdAt || t.firstPool?.createdAt, checked: t.isVerified === true, maker: t.dev,
  };
}

/* a coin on somebody's list: what it was like when they put it there, and what's happened to it since */
export const note = (f, at) => ({ id: f.id, symbol: f.symbol, at, price: f.price, inside: f.inside, realShare: Number.isFinite(f.realShare) ? f.realShare : null });
export function since(m, f) { const by = (a, b) => (a > 0 && b >= 0 ? (b / a - 1) * 100 : NaN); return { price: by(m.price, f?.price), inside: by(m.inside, f?.inside) }; }

/* one transaction in our pool, read off the chain. null if it isn't somebody trading */
export function trade(tx, pool = POOL, coin = OURS) {
  const m = tx?.meta; if (!m || m.err) return null;
  const add = (list, sign, by) => { for (const b of list || []) { const k = b.owner + ' ' + b.mint; by.set(k, (by.get(k) || 0) + sign * Number(b.uiTokenAmount?.amount || 0) / 10 ** (b.uiTokenAmount?.decimals ?? 0)); } return by; };
  const moved = add(m.postTokenBalances, 1, add(m.preTokenBalances, -1, new Map())), after = add(m.postTokenBalances, 1, new Map());
  const coins = moved.get(pool + ' ' + coin) || 0, sol = moved.get(pool + ' ' + SOL) || 0; if (!(coins * sol < 0)) return null;
  const c1 = after.get(pool + ' ' + coin), s1 = after.get(pool + ' ' + SOL), was = (s1 - sol) / (c1 - coins), now = s1 / c1;
  /* whoever the coins went to, or came from. if they only passed through, it's whoever paid for the transaction */
  let who = null, most = 0; for (const [k, v] of moved) { const [o, mint] = k.split(' '); if (mint === coin && o !== pool && v * coins < 0 && Math.abs(v) > most) { most = Math.abs(v); who = o; } }
  const keys = tx.transaction?.message?.accountKeys || [], first = keys[0]?.pubkey || keys[0] || null;
  return { id: tx.transaction?.signatures?.[0], at: tx.blockTime, in: coins < 0, sol: Math.abs(sol), coins: Math.abs(coins), who: who || first, moved: (now / was - 1) * 100, price: now, inside: s1 };
}

/* selling so many coins into a two-sided pool, after its fee */
export const sell = (coins, haveCoins, haveSol, fee = 0.0125) => { const x = coins * (1 - fee); return (haveSol * x) / (haveCoins + x); };
