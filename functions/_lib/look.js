/* one coin, or everybody using one name, looked up on a server for somebody else's agent. the sums are the trading floor's own.
   everything has a time limit, because whoever's asking is in the middle of a conversation */
import { USDC, SOL, PUMP, OURS, OFFICE, CASH, RUDE, money, held, count, facts, moneyIn, curveHas, vaultsOf, holds, addUp, paintOn, painted, pricedFrom, curveOf, rightsOf, onAWebsite, paid, lastOf, namesakes, standing } from '../../public/market/floor/numbers.js';
const JUP = 'https://lite-api.jup.ag', DEX = 'https://api.dexscreener.com/token-pairs/v1/solana/', RPCS = ['https://solana.api.pocket.network', 'https://solana-rpc.publicnode.com', 'https://solana.publicnode.com'];
const PAGE = 'https://officenoun.xyz/market/floor/';

async function get(url, options, ms = 5000) { const r = await fetch(url, { ...options, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Object.assign(new Error("said " + r.status), { status: r.status }); return r.json(); }
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
/* jupiter counts to sixty a minute, for everybody on our server together. a busy signal's worth another go */
const patiently = async (ask) => { for (let i = 0; ; i++) try { return await ask(); } catch (e) { if (i > 1 || (e.status && e.status !== 429 && e.status < 500)) throw e; await wait(250 + 700 * i); } };
/* what SOL costs. dexscreener knows too */
const solPrice = async () => { try { return (await get(JUP + '/price/v3?ids=' + SOL))[SOL].usdPrice; } catch { try { return Number((await get('https://api.dexscreener.com/tokens/v1/solana/' + SOL))[0].priceUsd) || NaN; } catch { return NaN; } } };
async function rpc(method, params) {
  let why; for (const url of RPCS) try { const j = await get(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }, 3500); if (j.error) throw new Error(j.error.message); return j.result; } catch (e) { why = e; } throw why;
}
const search = (text) => patiently(() => get(JUP + '/tokens/v2/search?query=' + encodeURIComponent(text)));
const read = async (keys, more) => { const out = []; for (let i = 0; i < keys.length; i += 10) out.push(rpc('getMultipleAccounts', [keys.slice(i, i + 10), { encoding: 'base64', commitment: 'confirmed', ...more }])); return (await Promise.all(out)).flatMap((r) => r.value); };

/* the money in a lot of coins, off the chain, from the pools jupiter knows about. { sol, usd }, or null where nobody can say */
async function chain(list) {
  const jobs = (await Promise.all(list.map(async (t) => [...new Set([t.graduatedPool, t.firstPool?.id])].filter((p) => p && p !== t.id).map((a) => ({ id: t.id, a })).concat(t.launchpad === 'pump.fun' && !t.graduatedPool ? [{ id: t.id, a: await curveOf(t.id), curve: true }] : [])))).flat();
  if (!jobs.length) return {};
  const pools = await read(jobs.map((j) => j.a)), sides = jobs.map((j, i) => (!pools[i] ? undefined : j.curve ? curveHas(pools[i].data[0]) : vaultsOf(pools[i].owner, pools[i].data[0])));
  const keys = sides.flatMap((s) => (Array.isArray(s) ? s : [])), got = new Map((await read(keys, { dataSlice: { offset: 0, length: 72 } })).map((a, i) => [keys[i], a && holds(a.data[0])]));
  return Object.fromEntries(list.map((t) => [t.id, addUp(t.id, jobs.flatMap((j, i) => (j.id !== t.id || sides[i] === undefined ? [] : [Array.isArray(sides[i]) ? sides[i].map((k) => got.get(k)) : sides[i]])))]));
}
/* the same for one, from dexscreener's list of its pools, which is longer. then off the chain for whatever that leaves out */
async function insideOne(t, pairs) {
  if (t.id === SOL || t.id === PUMP || CASH.has(t.id)) return null;
  /* dexscreener doesn't always answer our server. then we read the pools jupiter knows about ourselves. there could be others, so it's "at least" */
  const list = pairs || (await get(DEX + t.id).catch(() => null)); if (!list) { const c = (await chain([t]))[t.id]; return c && (c.sol > 0 || c.usd > 0) ? { ...c, least: true } : null; }
  const m = moneyIn(list, t.id); if (m.blind) return null; if (!m.curve) return m.sure ? m : (await chain([t]))[t.id];
  const c = (await chain([{ ...t, graduatedPool: null, firstPool: null, launchpad: 'pump.fun' }]))[t.id]; return { sol: m.sol + (c?.sol || 0), usd: m.usd + (c?.usd || 0) };
}
/* a list of them, in dollars. the few jupiter thinks are biggest are counted properly, one at a time, and the rest together. NaN where nobody can say */
async function dollars(list, sol) {
  const big = [...list].sort((a, b) => (b.liquidity || 0) - (a.liquidity || 0)).slice(0, 3).filter((t) => t.liquidity > 50), rest = list.filter((t) => !big.includes(t));
  const [ones, all] = await Promise.all([Promise.all(big.map((t) => insideOne(t).catch(() => null))), rest.length ? chain(rest).catch(() => ({})) : {}]);
  const usd = (m) => (m && (!m.sol || sol > 0) ? m.sol * (sol || 0) + m.usd : NaN); return new Map([...big.map((t, i) => [t.id, usd(ones[i])]), ...rest.map((t) => [t.id, usd(all[t.id])])]);
}
/* what its price is worked out from, and the part of that which isn't in the pool. null when there's no such pool, or when nobody would tell us */
async function paintedOn(t) {
  for (const at of new Set([t.graduatedPool, t.firstPool?.id])) {
    if (!at || at === t.id) continue; const [a] = await read([at]), p = a && paintOn(a.owner, a.data[0]); if (p?.coin !== t.id) continue;
    const [k] = await read([p.key], { dataSlice: { offset: 0, length: 72 } }), there = k && holds(k.data[0])?.amount; return { paint: painted(p, there), from: pricedFrom(p, there) };
  }
  return null;
}
const many = (n, one, more) => count(n) + ' ' + (n === 1 ? one : more), polite = (t) => !RUDE.test(t.name + ' ' + t.symbol);
const round = (n) => (Number.isFinite(n) ? Math.round(n * 100) / 100 : null);

/* what dexscreener knows about a coin, in jupiter's words, for when jupiter's busy */
export function fromPairs(pairs, id) {
  const p = (Array.isArray(pairs) ? pairs : []).filter((x) => x.baseToken?.address === id).sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0)), best = p[0]; if (!best) return null;
  const sum = (f) => p.reduce((n, x) => n + (f(x) || 0), 0);
  return { id, name: best.baseToken.name, symbol: best.baseToken.symbol, usdPrice: Number(best.priceUsd), mcap: best.marketCap, liquidity: best.liquidity?.usd, createdAt: best.pairCreatedAt ? new Date(best.pairCreatedAt).toISOString() : undefined, stats24h: { priceChange: best.priceChange?.h24, buyVolume: sum((x) => x.volume?.h24), numBuys: sum((x) => x.txns?.h24?.buys), numSells: sum((x) => x.txns?.h24?.sells) }, part: true };
}
/* what you'd get for so many dollars of it. null if there's no way to sell that much, undefined if nobody would say */
async function selling(t, worth) {
  const amount = Math.floor((worth / t.usdPrice) * 10 ** t.decimals); if (!(amount > 0) || !Number.isSafeInteger(amount)) return undefined;
  try { const j = await patiently(() => get(`${JUP}/swap/v1/quote?inputMint=${t.id}&outputMint=${USDC}&amount=${amount}&slippageBps=100`)); return { gets: Math.min(worth, Number(j.outAmount) / 1e6), slot: j.contextSlot }; } catch (e) { return e.status === 400 ? null : undefined; }
}
/* who can still do what to it, off the chain: change its name, take it back out of a wallet, put a fee on moving it. null where nobody would say */
const rights = (id) => rightsOf(rpc, id);
const POWERS = { permanentDelegate: "Somebody can take it out of anybody's wallet.", transferHook: 'A program its maker chose runs every time it moves.', transferFeeConfig: 'It can have a fee on every move.', pausableConfig: 'Somebody can stop it moving altogether.', mintCloseAuthority: 'Its maker can close it down once nobody holds any.', defaultAccountState: 'New wallets start out frozen.' }, BAD = ['permanentDelegate', 'transferHook', 'pausableConfig', 'defaultAccountState'];
/* whether the office's own wallet has some. every answer says so, for every coin, because nobody should have to remember who's telling them */
const weHold = async (id) => (await rpc('getTokenAccountsByOwner', [OFFICE, { mint: id }, { encoding: 'jsonParsed' }])).value.some((x) => Number(x.account.data.parsed.info.tokenAmount.amount) > 0);
/* a blank where somebody's looking for "do they hold it?" reads as a no, so it never goes out by itself. deep seeker on the colony caught that one, on our own coin */
export const whose = (made, hold) => ({ we_made_it: made, we_hold_some: hold ?? (made ? true : null), read_just_now: hold !== null,
  how_we_know: (hold !== null ? "Read off the chain just now, from the wallet our coins were made from." : made ? "Nobody would read us the wallet just now. We've said we hold some of our own coins since we made them." : 'Nobody would read us our wallet just now, so we can’t say.') + ' People who work here could have their own, and we don’t count those.' });
const HOUSE = /^https:\/\/([\w-]+\.)*(officenoun\.xyz|pointcast\.xyz|mhoydich\.workers\.dev)(\/|$)/;
const WHY = "It's true when its maker can still make more of it, when somebody can freeze it, take it back or stop it moving, or when a different coin with the same name is verified or has five times the money.";

export async function coin(id) {
  if (id === SOL || CASH.has(id)) return { status: 200, body: { found: true, says: [(id === SOL ? "That's SOL itself." : "That's a dollar coin.") + " Other coins are paid for with it, so there's no money \"in\" it to count."], coin: { address: id }, whose: whose(false, id === SOL ? true : await weHold(id).catch(() => null)), page: PAGE } };
  const [list, sol, pairs] = await Promise.all([search(id).catch(() => null), solPrice(), get(DEX + id).catch(() => null)]), t = list?.find((x) => x.id === id) || fromPairs(pairs, id);
  if (!t && !list) throw new Error('nobody answered');
  if (!t) return { status: 404, body: { found: false, says: ['Nobody we asked knows a coin at ' + id + '. Check every character: one wrong letter is a different address. It could also be a wallet, or a coin nobody has traded yet.'] } };
  const names = [...new Set([t.symbol, t.name].filter(Boolean))];
  const [m, lists, quotes, can, hold, pool] = await Promise.all([insideOne(t, pairs).catch(() => null), Promise.all(names.map((n) => search(n))).catch(() => null), Promise.all([100, 1000, 4900, 5000].map((d) => selling(t, d))), rights(id).catch(() => null), weHold(id).catch(() => null), paintedOn(t).catch(() => null)]), paint = pool?.paint || null;
  const inside = m && (!m.sol || sol > 0) ? m.sol * (sol || 0) + m.usd : NaN, f = facts(t, inside), same = lists && namesakes(lists.flat(), f), near = (same || []).map((x) => facts(x)).sort((a, b) => b.checked - a.checked || b.guess - a.guess).slice(0, 5);
  const theirs = await dollars((same || []).filter((x) => near.some((n) => n.id === x.id)), sol), others = near.map((n) => ({ ...n, inside: theirs.get(n.id) }));
  const at = standing(f, others), sells = quotes.map((q) => (q === undefined ? undefined : paid(q && q.gets, m?.least ? NaN : inside))), last = lastOf(sells[3], sells[2], sells[0]), slots = quotes.map((q) => q?.slot).filter(Number.isFinite), made = f.maker === OFFICE, powers = can?.extras || [], title = polite(t) ? `${t.name} (${t.symbol})` : 'This coin';
  const because = [...(at.warn === true ? ['A different coin with the same name is verified, or has five times the money.'] : []), ...(f.more === true ? ['Its maker can still make more of it.'] : []), ...(f.freeze === true ? ["Its maker can freeze it in people's wallets."] : []), ...powers.filter((p) => BAD.includes(p)).map((p) => POWERS[p])];
  const which = { same_ours: ' This is the one we made.', same_marked: ` Jupiter has verified a different one: ${at.that?.id}.`, same_big: ` One of them has more money in it: ${at.that?.id}, with ${held(at.that?.inside)}.`, same_first: ' This one has the most money of the ones we could count.' }[at.say] || '';
  const says = [
    Number.isFinite(inside) ? `${title} has ${m.least ? 'at least ' : ''}${held(inside)} in it. ${m.least ? "That's what's in the pools we could read ourselves just now, and there could be more in others." : "That's the most that everybody selling could take out between them."}${f.cap > 0 ? ` On paper it's worth ${money(f.cap)}.` : ''}` : `${title}: we can't say how much money is in it. Either it's mostly traded against some other coin, or nobody would tell us just now.`,
    sells[1] === undefined ? "We couldn't get a selling price just now." : sells[1] === null ? `Nobody could sell $1,000 of it right now.${inside < 1000 ? " There isn't that much in it." : ''}` : `If you sold $1,000 of it right now, you'd get about ${money(sells[1])}.${last === null ? '' : ` The first $100 brings back ${money(sells[0])}, and the last $100 of a $5,000 sale brings back ${money(last)}.`}`,
    ...(paint?.share >= 0.05 ? [`Its price counts ${paint.all}, but only ${paint.there} of that is in the pool.`] : []),
    !same ? "We couldn't check who else is using its name just now." : same.length ? `At least ${same.length === 1 ? 'one other coin uses' : count(same.length) + ' other coins use'} the same name or ticker.${which} Compare the whole address before you do anything.` : 'We found no other coin with its name.',
    ...(f.more ? ['Its maker can still make more of it.'] : []), ...(f.freeze ? ["Its maker can freeze it in people's wallets."] : []), ...powers.map((p) => POWERS[p]), ...(can?.name ? ['Its name and picture can still be changed.'] : can?.name === false && onAWebsite(can.picture) ? [HOUSE.test(can.picture) ? 'Nobody can change its name, us included. Its picture is a file on our own site, so that part we could change.' : 'Nobody can change its name. Its picture is a file on a website, though, so whoever runs that can swap it.'] : []),
    made ? `We made this coin${hold === false ? '.' : ' and we hold some.'}` : hold ? "We didn't make this coin. Our wallet has some." : hold === null ? "We didn't make this coin." : "We didn't make this coin and our wallet has none.",
  ];
  return { status: 200, body: {
    found: true, says, warning: because.length > 0, warning_because: because, warning_rule: WHY,
    whose: whose(made, hold),
    coin: { address: id, name: polite(t) ? t.name : null, ticker: polite(t) ? t.symbol : null, verified_by_jupiter: t.part ? null : f.checked, started: f.born || null },
    money: { inside_usd: round(inside), inside_is_at_least: Boolean(m?.least), on_paper_usd: round(f.cap), price_usd: t.usdPrice ?? null, change_24h_percent: round(f.day), if_you_sold: [[100, 0], [1000, 1], [5000, 3]].map(([d, i]) => ({ worth: d, gets: round(sells[i] ?? NaN) })), last_100_of_5000_gets: round(last ?? NaN),
      last_100_worked_out_from: last === null ? null : { sold_5000_gets: round(sells[3]), sold_4900_gets: round(sells[2]), asked_in_the_same_slot: quotes[2].slot === quotes[3].slot, note: 'The first minus the second, and never more than the first $100 gets.' },
      price_counts: paint && { all: paint.all, in_the_pool: paint.there, not_there: paint.gone, not_there_percent: round(paint.share * 100), why: "Pump.fun's pools work out a price as if this much more money were in them. Nearly every coin that's had a pool of its own since July 21, 2026 has it. In the pool's account it's virtual_quote_reserves plus any fees still waiting there." },
      price_worked_out_from: pool?.from ? { ...pool.from, note: "price_uses is its own pool's vault plus the signed number next to it (virtual_quote_reserves in the pool's account). That number is two things at once: not_there, which is money the pool counts that isn't in it, less fees_waiting (protocol_fees and creator_fees), which sit in the vault until somebody collects them. The price is the same before and after they do." } : null,
      quoted: slots.length ? { by: 'Jupiter', what: 'What it would pay for each size, after fees and what the sale itself does to the price. Each size is its own question, and we leave out any answer bigger than the money in the pools.', first_slot: Math.min(...slots), last_slot: Math.max(...slots) } : null },
    trading_24h: { usd: round(f.traded), buys: f.buys, sells: f.sells, wallets: f.traders || null, share_without_bots: t.part ? null : round(f.realShare) }, holders: f.holders ?? null, ten_biggest_hold_percent: round(f.top),
    maker: { can_make_more: f.more, can_freeze: f.freeze, can_change_its_name: can ? can.name : null, picture_kept_at: can?.picture || null, picture_file_can_be_swapped: can?.picture ? can.name === true || onAWebsite(can.picture) : null, other_powers: can && powers, coins_made: f.made ?? null },
    same_name: same && { at_least: same.length, rule: "Counted from Jupiter's list: the same name or ticker once capitals, spaces and punctuation are gone. A copy with one letter swapped isn't counted.", some: others.map((o) => ({ address: o.id, inside_usd: round(o.inside), verified_by_jupiter: o.checked })) },
    page: PAGE + '#' + id,
  } };
}

export async function named(text) {
  const clean = text.trim().replace(/^\$/, ''), [sol, list] = await Promise.all([solPrice(), search(clean)]), plain = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const same = list.filter((t) => polite(t) && plain(clean) && (plain(t.symbol) === plain(clean) || plain(t.name) === plain(clean))); if (!same.length) return { status: 404, body: { found: false, says: [`Nobody we asked knows a Solana coin called that.`] } };
  const theirs = await dollars(same, sol), rows = same.map((t) => ({ address: t.id, name: t.name, ticker: t.symbol, inside_usd: round(theirs.get(t.id)), on_paper_usd: round(t.mcap ?? t.fdv), holders: t.holderCount ?? null, verified_by_jupiter: t.isVerified === true, we_made_it: t.dev === OFFICE, started: t.createdAt || t.firstPool?.createdAt || null })).sort((a, b) => b.verified_by_jupiter - a.verified_by_jupiter || (b.inside_usd ?? -1) - (a.inside_usd ?? -1));
  const low = rows.filter((r) => r.inside_usd !== null && r.inside_usd < 5).length;
  return { status: 200, body: {
    found: true, says: [`At least ${many(rows.length, 'Solana coin goes', 'Solana coins go')} by that name.${low ? ` ${count(low)} of them ${low === 1 ? 'has' : 'have'} less than $5 in ${low === 1 ? 'it' : 'them'}.` : ''}`, ...(rows.length > 1 ? ["A name can't tell you which one somebody means. Ask your person for the address, and compare all of it."] : [])],
    coins: rows, page: PAGE + '#all/' + encodeURIComponent(clean),
  } };
}
