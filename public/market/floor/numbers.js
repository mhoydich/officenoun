/* the trading floor: the sums. no page in here, so the tests and the live stream can use the same ones. */
export const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', SOL = 'So11111111111111111111111111111111111111112', PUMP = 'pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn';
export const OURS = '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu', POOL = 'Fk56jfsWWSTWuxpbdBC6aWgjdKaSAC4EMhTTPkFoeURu', OFFICE = '4MwBgQYUL6sc1ke9mUUq3xPKcMhQjheufYbHo954vReh';
export const isKey = (s) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
const LETTERS = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function base58(b) { let n = 0n, s = ''; for (const x of b) n = n * 256n + BigInt(x); for (; n > 0n; n /= 58n) s = LETTERS[Number(n % 58n)] + s; for (const x of b) { if (x) break; s = '1' + s; } return s; }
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
/* money that's in something, to the cent. under half a cent is nothing */
export const held = (n) => (n >= 0 && n < 1 ? (n < 0.005 ? '$0' : '$' + n.toFixed(2)) : money(n));
export const count = (n) => (Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '—');
export function percent(x) { if (!Number.isFinite(x)) return '—'; const p = x * 100; return p === 0 ? '0%' : p < 0.1 ? '<0.1%' : p < 10 ? p.toFixed(1).replace(/\.0$/, '') + '%' : Math.round(p) + '%'; }
export function change(p) { if (!Number.isFinite(p)) return '—'; const a = Math.abs(p); return (p > 0.004 ? '+' : p < -0.004 ? '−' : '') + (a >= 100 ? a.toFixed(0) : a >= 10 ? a.toFixed(1) : a.toFixed(2)) + '%'; }

/* the money in a coin's pools: the SOL, the dollars, and PUMP, which a few are paired with. nothing else counts. what jupiter calls
   liquidity is more than that. it
   counts a coin's own tokens wherever other coins are paired with it, and the thirty SOL that pump.fun pretends every new coin
   starts with. dexscreener lists the pools one by one with what's in each, so we add them up. a coin that's still on
   pump.fun's curve comes back with the curve's address, because only the chain knows what's in there */
export const CASH = new Set([USDC, 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB', '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo', 'USDSwr9ApdHk5bvJKMjzff41FfuX8bSxdKcR81vTwcA', '2u1tszSeqZ3qBWF3uNGPFc8TzMk2tdiwknnRMWGWjGWH', 'CASHx9KJUStyftLFWGvEVf59SGeG9sh5FfcnZMVPCASH']);
const isMoney = (m) => m === SOL || m === PUMP || CASH.has(m);
export function moneyIn(pairs, coin) {
  let sol = 0, usd = 0, curve = null, sure = false, blind = false;
  for (const p of Array.isArray(pairs) ? pairs : []) {
    const base = p.baseToken?.address === coin; if (!base && p.quoteToken?.address !== coin) continue;
    const other = base ? p.quoteToken?.address : p.baseToken?.address, n = base ? p.liquidity?.quote : p.liquidity?.base, rate = other === PUMP ? (base ? p.priceUsd / p.priceNative : Number(p.priceUsd)) : 1;
    if (p.dexId === 'pumpfun' && (other === SOL || CASH.has(other))) { curve = p.pairAddress; continue; }
    if (!isMoney(other)) continue; /* if another coin's all it's traded against, we can't say what's in it, and it stays not sure */
    /* a pool with money in it that nobody's counted. if people are trading there, we can't say what the coin has */
    if (!Number.isFinite(n) || !(rate > 0)) { if ((p.txns?.h24?.buys || 0) + (p.txns?.h24?.sells || 0) > 0) blind = true; continue; }
    sure = true; if (other === SOL) sol += n; else usd += n * rate;
  }
  return { sol, usd, curve, blind, sure: sure && !blind };
}
/* the same for the coins on the big board, straight off the chain: board.json has the accounts their pools keep the money in,
   and this adds up what's in them. `held` is raw amounts by account. a coin with an account nobody answered for is left out */
export const accountsOf = (c) => [...(c.sol || []), ...(c.usd || []), ...(c.pump || [])];
export function poolsOf(coins, held) {
  const out = {}; for (const c of coins) { const all = accountsOf(c); if (!all.length || all.some((k) => !Number.isFinite(held[k]))) continue; const sum = (l, d) => (l || []).reduce((n, k) => n + held[k], 0) / d; out[c.mint] = [sum(c.sol, 1e9), sum(c.usd, 1e6), sum(c.pump, 1e6)]; }
  return out;
}
/* somebody selling can't take out more than there is. pump.fun's curve starts out pretending to have thirty SOL, and jupiter will quote you a
   price against that. so a quote for more than what's in there means nobody can pay it */
export const paid = (quote, inside) => (quote === null || (Number.isFinite(inside) && quote > inside) ? null : quote);
/* what the last hundred of a big sale brings: the whole sale, less everything but that hundred. an average hides where the money runs out,
   and this shows it, which was FairVenue's idea. the two quotes are a moment apart, so in a deep pool it can come out a cent over what the
   first hundred brings, and it never really is. null if there's no way out for all of it */
export const lastOf = (whole, less, first) => ([whole, less, first].every((n) => typeof n === 'number' && Number.isFinite(n)) ? Math.min(first, Math.max(0, whole - less)) : null);
/* what that comes to in dollars. if there's SOL in there and nobody's told us what SOL costs, we don't know */
export const worthOf = (c, rate) => (!c || (c[0] && !(rate.sol > 0)) || (c[2] && !(rate.pump > 0)) ? NaN : (c[0] && c[0] * rate.sol) + c[1] + (c[2] ? c[2] * rate.pump : 0));
/* the amount in a token account: eight bytes, the small end first */
export const amountIn = (data) => Number(new DataView(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer).getBigUint64(0, true));
const bytes = (data) => { try { return Uint8Array.from(atob(data), (c) => c.charCodeAt(0)); } catch { return new Uint8Array(0); } };
/* what people have really put into a pump.fun curve, out of the curve's own account. most are paid into in SOL, and some in dollars: the curve
   says which. null if that isn't what this is */
export function curveHas(data) {
  const b = bytes(data); if (b.length < 49 || [23, 183, 248, 55, 96, 216, 172, 96].some((x, i) => b[i] !== x)) return null;
  const paid = b.length >= 115 && b.subarray(83, 115).some(Boolean) ? base58(b.subarray(83, 115)) : SOL;
  return { mint: paid, amount: b[48] ? 0 : Number(new DataView(b.buffer).getBigUint64(32, true)) };
}

/* a pool nobody lists, because there's next to nothing in it, can still say what it has. this gives the two accounts it keeps its coins in,
   out of the pool's own account, or null for a kind we can't read. where they are is written down by whoever made the pool program: pump.fun,
   meteora (three kinds), raydium (three) and orca. the accounts say themselves which coin they hold, so a wrong guess can't turn into a number */
const SPOTS = { pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA: [139, 171], cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG: [232, 264], dbcij3LWUppWqq96dh6gJWwBifmcGfLSB5D4DuSMaqN: [168, 200], LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo: [152, 184], '675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8': [336, 368], CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C: [72, 104], CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK: [137, 169], whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc: [133, 213] };
export function vaultsOf(owner, data) { const at = SPOTS[owner], b = bytes(data); return at && b.length >= at[1] + 32 ? at.map((i) => base58(b.subarray(i, i + 32))) : null; }
/* the first 72 bytes of a token account: which coin it's for, whose it is, and how much is in it */
export function holds(data) { const b = bytes(data); return b.length < 72 ? null : { mint: base58(b.subarray(0, 32)), amount: Number(new DataView(b.buffer).getBigUint64(64, true)) }; }
/* a pump.fun pool can count money that isn't in it when it works out a price. since july 21, 2026, about 17.6 SOL ($2,516 in a pool of dollars) goes on
   buying nearly every coin back in the first five minutes of its own pool, and the pool counts it from then on as if it had never been spent. it's a signed
   number in the pool's own account, and pump.fun writes about it as "virtual_quote_reserves". this gives that number, the coin, what it's paid with, and the
   account that has the real money. wait is the fees that sit in there until somebody collects them (protocol_fees and creator_fees): they're nobody's to
   sell into, and the signed number already has them taken off. null for any other kind of pool */
export function paintOn(owner, data) {
  const b = bytes(data); if (owner !== 'pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA' || b.length < 203) return null;
  const v = new DataView(b.buffer), key = (at) => base58(b.subarray(at, at + 32)); return { coin: key(43), mint: key(75), key: key(171), n: b.length < 261 ? 0 : Number((v.getBigInt64(253, true) << 64n) + v.getBigUint64(245, true)), wait: b.length < 287 ? 0 : Number(v.getBigUint64(271, true) + v.getBigUint64(279, true)) }; /* an older, shorter account never had them */
}
/* the three amounts, the way you'd say them. null when it's none, or less than half a percent, or some other coin's what it's paid with */
export function painted(p, there) {
  const sol = p?.mint === SOL, wait = p?.wait || 0, gone = (p?.n ?? NaN) + wait, real = there - wait; if (!(gone > 0) || !(real >= 0) || !(sol || CASH.has(p.mint))) return null; const share = gone / (gone + real); if (share < 0.005) return null;
  const one = (n) => (sol ? (n >= 99.95 ? count(n) : n.toFixed(1).replace(/\.0$/, '')) + ' SOL' : money(n)), by = sol ? 1e9 : 1e6; return { share, all: one((gone + real) / by), there: one(real / by), gone: one(gone / by) };
}
/* what a pool's price is worked out from: what's in the vault plus that signed number, whichever way it goes. FairVenue on thecolony.ai asked for it: fees that
   are waiting to be collected sit in the vault with a minus next to them, so the two add up to the same before and after somebody collects them. the same number
   can hold a plus and a minus at once, and come out at nothing, so both go next to it: the money that's counted and isn't there, and the fees */
export function pricedFrom(p, there) {
  const by = p?.mint === SOL ? 1e9 : p && CASH.has(p.mint) ? 1e6 : 0; if (!by || !(there >= 0) || !Number.isFinite(p.n)) return null;
  const wait = p.wait || 0; return { counted_in: by === 1e9 ? 'SOL' : 'dollars', in_the_vault: there / by, adjustment: p.n / by, price_uses: (there + p.n) / by, not_there: (p.n + wait) / by, fees_waiting: wait / by };
}
/* the money in one coin's pools, once all of that's been read: two accounts for a pool, or one amount for a curve. null if there's one in
   there we couldn't read, or one that's paid into with some other coin, or nothing at all */
export function addUp(coin, pools) {
  let sol = 0, usd = 0; if (!pools.length) return null;
  for (const p of pools) {
    const two = Array.isArray(p) ? p : [p]; if (two.some((x) => !x || x.mint === PUMP) || (two.length === 2 && !two.some((x) => x.mint === coin)) || !two.some((x) => isMoney(x.mint))) return null;
    for (const x of two) { if (x.mint === SOL) sol += x.amount / 1e9; else if (CASH.has(x.mint)) usd += x.amount / 1e6; }
  }
  return { sol, usd };
}
/* where pump.fun keeps a coin's curve. nobody has to tell us: solana works the address out from the coin's own, and so can we. it's a
   fingerprint of the two of them, and the first one that couldn't be somebody's key */
const PRIME = 2n ** 255n - 19n, TWIST = 37095705934669439343138083508754565189542113879843219016388785533085940283555n;
const small = (n) => ((n % PRIME) + PRIME) % PRIME; function raise(n, by) { let out = 1n; for (n = small(n); by; by >>= 1n) { if (by & 1n) out = small(out * n); n = small(n * n); } return out; }
const couldBeAKey = (b) => { let y = 0n; for (let i = 31; i >= 0; i--) y = y * 256n + BigInt(i === 31 ? b[i] & 127 : b[i]); const yy = small(y * y); return raise((yy - 1n) * (TWIST * yy + 1n), (PRIME - 1n) / 2n) <= 1n; };
const unbase58 = (s) => { let n = 0n; for (const c of s) n = n * 58n + BigInt(LETTERS.indexOf(c)); return Uint8Array.from({ length: 32 }, (_, i) => Number((n >> BigInt(8 * (31 - i))) & 255n)); };
const word = (t) => [...new TextEncoder().encode(t)];
async function fingerprint(program, ...parts) {
  for (let bump = 255; bump >= 0; bump--) { const b = new Uint8Array(await crypto.subtle.digest('SHA-256', Uint8Array.from([...parts.flatMap((p) => [...p]), bump, ...unbase58(program), ...word('ProgramDerivedAddress')]))); if (!couldBeAKey(b)) return base58(b); }
  return null;
}
export const curveOf = (coin) => fingerprint('6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P', word('bonding-curve'), unbase58(coin));
/* where a wallet keeps one coin, worked out the same way. `kind` is the program the coin was made with */
export const keepsAt = (owner, kind, coin) => fingerprint('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL', unbase58(owner), unbase58(kind), unbase58(coin));
/* where an older coin's name and picture are written down, and whether that can still be written over. a newer coin carries its own */
const CARDS = 'metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s';
export const cardOf = (coin) => fingerprint(CARDS, word('metadata'), unbase58(CARDS), unbase58(coin));
export function cardSays(data) {
  const b = bytes(data), v = new DataView(b.buffer); let o = 65; if (b.length < 80 || b[0] !== 4) return null;
  const read = () => { const n = v.getUint32(o, true), t = new TextDecoder().decode(b.subarray(o + 4, o + 4 + n)).replace(/\0+$/, ''); o += 4 + n; return t; };
  try { const name = read(), symbol = read(), uri = read(); o += 2; o += b[o] ? 5 + 34 * v.getUint32(o + 1, true) : 1; return { name, symbol, uri, open: b[o + 1] === 1 }; } catch { return null; }
}
/* the same, out of what a node says about the coin itself. { open, uri, extras }: open is whether its name can still change, null if this coin
   doesn't carry its own. extras are the powers a newer coin can have that an older one can't */
const POWERS = { permanentDelegate: 'delegate', transferHook: 'authority', transferFeeConfig: 'transferFeeConfigAuthority', pausableConfig: 'authority', mintCloseAuthority: 'closeAuthority' };
export function coinSays(account) {
  const e = account?.data?.parsed?.info?.extensions; if (!account?.data?.parsed) return null; const by = Object.fromEntries((e || []).map((x) => [x.extension, x.state || {}])), m = by.tokenMetadata;
  const extras = Object.keys(POWERS).filter((k) => by[k] && (by[k][POWERS[k]] || (k === 'transferFeeConfig' && by[k].newerTransferFee?.transferFeeBasisPoints > 0) || (k === 'transferHook' && by[k].programId))); if (by.defaultAccountState?.accountState === 'frozen') extras.push('defaultAccountState');
  return { open: m ? Boolean(m.updateAuthority) : null, uri: m?.uri || null, extras };
}

/* the same two questions, asked of the chain: can its name still change, and where's the file with its picture in it. ask is whatever talks to solana */
export async function rightsOf(ask, id) {
  const [a, c] = await Promise.all([ask('getAccountInfo', [id, { encoding: 'jsonParsed' }]), cardOf(id).then((at) => ask('getAccountInfo', [at, { encoding: 'base64' }])).catch(() => null)]), own = coinSays(a?.value); if (!own) return null;
  const m = own.open === null ? c?.value && cardSays(c.value.data[0]) : own; return { name: m ? m.open : null, picture: m?.uri || null, extras: own.extras };
}
/* a coin's picture is in a small file it points at. on a website, whoever runs that can put another file in its place, even when nobody can
   change the coin. on ipfs or arweave an address only ever means the one file. gigawatt on the colony noticed this one, on our own coin */
export const onAWebsite = (uri) => /^https?:\/\//i.test(uri || '') && !/\/ipfs\/|\.ipfs\.|\barweave\.net|\birys\.xyz/i.test(uri);

/* what jupiter says about one coin, boiled down to what a trader would ask. the money in it comes from moneyIn, and until somebody's counted it we don't know */
export function facts(t, inside = NaN) {
  const d = t.stats24h || {}, a = t.audit || {}, sum = (x, y) => (x || 0) + (y || 0), traded = sum(d.buyVolume, d.sellVolume), real = sum(d.buyOrganicVolume, d.sellOrganicVolume), cap = t.mcap ?? t.fdv;
  return {
    id: t.id, name: t.name, symbol: t.symbol, icon: t.icon, decimals: t.decimals, price: t.usdPrice, cap, inside, part: cap > 0 && inside >= 0 ? inside / cap : NaN, guess: t.liquidity || 0,
    traded, real, realShare: traded > 0 ? Math.min(1, real / traded) : NaN, times: inside > 0 ? traded / inside : NaN, buys: d.numBuys || 0, sells: d.numSells || 0, traders: d.numTraders || 0,
    day: d.priceChange, holders: t.holderCount, more: a.mintAuthorityDisabled === true ? false : a.mintAuthorityDisabled === undefined ? null : true, freeze: a.freezeAuthorityDisabled === true ? false : a.freezeAuthorityDisabled === undefined ? null : true,
    top: a.topHoldersPercentage, made: a.devMints, crossed: a.devMigrations, born: t.createdAt || t.firstPool?.createdAt, checked: t.isVerified === true, maker: t.dev,
  };
}

/* everybody else on the list with the same name or the same ticker, however it's written */
const plainly = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
export function namesakes(list, f) {
  const name = plainly(f.name), symbol = plainly(f.symbol), seen = new Set([f.id]);
  return list.filter((t) => !seen.has(t.id) && seen.add(t.id) && ((symbol && plainly(t.symbol) === symbol) || (name && plainly(t.name) === name)));
}
/* where a coin stands among them. others: { id, checked, inside }. it's a warning when jupiter has verified another one, or another one has five times the money */
export function standing(f, others) {
  if (f.id === OURS) return { say: 'same_ours' };
  if (f.id === SOL || CASH.has(f.id)) return {};
  const marked = !f.checked && others.find((o) => o.checked); if (marked) return { say: 'same_marked', that: marked, warn: true };
  const most = others.filter((o) => o.inside >= 100).sort((a, b) => b.inside - a.inside)[0];
  if (most && !(f.inside >= most.inside)) { /* nobody can count some coins. jupiter's guess is never too low, so if even that is next to nothing, it's still a warning */
    const here = Number.isFinite(f.inside) ? f.inside : f.guess;
    return { say: 'same_big', that: most, warn: !f.checked && most.inside >= 1000 && here * 5 <= most.inside };
  }
  return f.inside >= 100 ? { say: 'same_first' } : {};
}

/* a coin on somebody's list: what it was like when they put it there, and what's happened to it since. until about 4 am on december 27
   we took jupiter's word for the money in it, so what a list says from before that isn't compared with anything */
const COUNTED = 1798374000; export const insideThen = (m) => (m.at >= COUNTED && Number.isFinite(m.inside) ? m.inside : NaN);
export const note = (f, at) => ({ id: f.id, symbol: f.symbol, at, price: f.price, inside: f.inside, realShare: Number.isFinite(f.realShare) ? f.realShare : null });
export function since(m, f) { const by = (a, b) => (a > 0 && b >= 0 ? (b / a - 1) * 100 : NaN); return { price: by(m.price, f?.price), inside: by(insideThen(m), f?.inside) }; }

/* exactly what a wallet shows and signs to put a note up, or to take its own down. pointcast.xyz/api/floor-notes writes the same words out and checks the signature against them */
const HEAD = 'officenoun.xyz, the trading floor';
export const noteWords = ({ coin, note, wallet, time }) => `${HEAD}\n\nI'm signing a note. This costs nothing and moves nothing.\n\nNote: ${note}\nCoin: ${coin}\nWallet: ${wallet}\nTime: ${time}`;
export const downWords = ({ id, wallet, time }) => `${HEAD}\n\nI'm taking my note down. This costs nothing and moves nothing.\n\nNote: ${id}\nWallet: ${wallet}\nTime: ${time}`;
/* one line, single spaces, nothing you can't see. the joiners inside an emoji stay, and so do the ones Arabic, Hindi and
   Bengali are written with. from here down to fault() it's the same as the server's, in functions/_lib/floor-notes.mjs of
   mhoydich/pointcast, so nobody signs something that won't go up */
const UNSEEN = /(\p{Extended_Pictographic}[\ufe0e\ufe0f\u{1f3fb}-\u{1f3ff}]*(?:\u200d\p{Extended_Pictographic}[\ufe0f\u{1f3fb}-\u{1f3ff}]*)*|[0-9#*]\ufe0f\u20e3|(?=[\p{L}\p{M}])[\p{Script_Extensions=Arabic}\p{Script_Extensions=Devanagari}\p{Script_Extensions=Bengali}][\u200c\u200d](?=(?=[\p{L}\p{M}])[\p{Script_Extensions=Arabic}\p{Script_Extensions=Devanagari}\p{Script_Extensions=Bengali}]))|(?!\s)[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Default_Ignorable_Code_Point}\u2800]/gu;
export const tidy = (s) => String(s ?? '').replace(UNSEEN, (_, keep) => keep ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
/* looked for in the plain form of the words, so full-width letters and dots count too */
const LINK = [/https?:|www\.|@[\p{L}\p{N}_.]/iu, /[\p{L}\p{N}][.。](?:com|xyz|fun|io|net|org|app|gg|me|co|site|live|trade|finance|link|ai|dev|lol|wtf|bio|page|shop|top|vip|pro|info|cc|ly|sol|eth|online|store|cash|money|club|world|pw|ru|cn)(?![\p{L}\p{N}])/iu, /[\p{L}\p{N}]\.(?![A-Z][a-z]+(?![\p{L}\p{N}]))[A-Za-z]{2,}(?![\p{L}\p{N}])|\b[a-z0-9-]+。[a-z]{2,}(?![\p{L}\p{N}])/u];
const LONG_KEY = /[1-9A-HJ-NP-Za-km-z]{30,}/, PILED = /\p{M}{5,}/u;
const PROMISE = /\b\d[\d,.]*\s*x\b|guarant|risk[- ]?free|can'?t lose|to the moon|moonshot|稳赚|包赚|保证赚|必涨|百倍|千倍|万倍/i;
export const RUDE = /n[i1!]gg|f[a@]gg?[o0]t|k[i1]ke|\bch[i1]nks?\b|\bsp[i1]cs?\b|tr[a@]nn[iy]|h[i1]tler|\br[a@]p(?:e[ds]?|ist|ing)\b|\bcunt|\bped[o0]s?\b|pedoph/i;
/* null when it can go up. otherwise a word for why not */
export function fault(note) {
  if (typeof note !== 'string' || !note || note !== tidy(note)) return 'words';
  if ([...note].length > 200) return 'long';
  const plain = note.normalize('NFKC');
  if ([...LINK, LONG_KEY, PILED, PROMISE, RUDE].some((r) => r.test(plain))) return 'words';
  return /\p{L}/u.test(note) ? null : 'words';
}

/* a list that fits in a link, so it can go to another device without going through us */
export const pack = (mine) => btoa(JSON.stringify(mine.map((m) => [m.id, m.symbol, m.at, m.price, m.inside ?? null, m.realShare ?? null, m.wallet ? 1 : 0])).replace(/[\u0080-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function unpack(text) {
  try { return JSON.parse(atob(text.replace(/-/g, '+').replace(/_/g, '/'))).filter((r) => Array.isArray(r) && isKey(r[0]) && r[2] > 0).slice(0, 40).map(([id, symbol, at, price, inside, realShare, wallet]) => ({ id, symbol: String(symbol ?? '').slice(0, 24), at: Number(at), price: Number(price) || 0, inside: Number(inside) || 0, realShare: Number.isFinite(realShare) ? realShare : null, ...(wallet ? { wallet: true } : {}) })); } catch { return []; }
}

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

/* squares into a quilt: always fill the highest gap, with the biggest one left that fits it. gives back where each one goes, and how tall it all comes to */
export function quilt(sides, width) {
  const left = sides.map((s, i) => ({ s: Math.min(s, width), i })).sort((a, b) => b.s - a.s), at = []; let sky = [{ x: 0, y: 0, w: width }], tall = 0;
  while (left.length) {
    const k = sky.reduce((m, g, i) => (g.y < sky[m].y - 1e-6 ? i : m), 0), g = sky[k], n = left.findIndex((q) => q.s <= g.w + 1e-6);
    if (n < 0) { /* nothing's small enough. it stays a gap */ g.y = Math.min(sky[k - 1]?.y ?? Infinity, sky[k + 1]?.y ?? Infinity); }
    else { const [{ s, i }] = left.splice(n, 1); at[i] = { x: g.x, y: g.y, s }; tall = Math.max(tall, g.y + s); sky.splice(k, 1, { x: g.x, y: g.y + s, w: s }, ...(g.w - s > 1e-6 ? [{ x: g.x + s, y: g.y, w: g.w - s }] : [])); }
    sky = sky.reduce((a, q) => { const l = a[a.length - 1]; if (l && Math.abs(l.y - q.y) < 1e-6) l.w += q.w; else a.push({ ...q }); return a; }, []);
  }
  return { at, tall };
}

/* how many dollars came into a coin's pools since the board was last like that, or went out of them. it's counted in SOL, dollars and
   PUMP, so SOL getting dearer doesn't look like money coming in, and only if the same pools were counted both times. null when we can't say */
export function came(id, now, then) { const a = now?.coins?.[id], b = then?.coins?.[id]; const n = a && b && now.pools === then.pools ? worthOf(a.map((x, i) => x - (b[i] || 0)), now) : NaN; return Number.isFinite(n) ? n : null; }
/* +$31.2K, −$420K, $0 */
export const signed = (n) => (Math.abs(n) < 0.5 ? '$0' : (n > 0 ? '+' : '−') + (Math.abs(n) < 1000 ? '$' + Math.round(Math.abs(n)) : brief(Math.abs(n))));
