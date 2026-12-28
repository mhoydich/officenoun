import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { money, price, brief, percent, change, facts, trade, note, since, noteWords, downWords, tidy, fault, pack, unpack, quilt, isKey, ends, OURS, POOL, came, signed, insideThen, moneyIn, curveHas, held, accountsOf, poolsOf, worthOf, amountIn, base58, SOL, USDC, PUMP, namesakes, standing, vaultsOf, holds, addUp, curveOf, paid, lastOf, paintOn, painted, pricedFrom } from '../public/market/floor/numbers.js';
const T = JSON.parse(readFileSync(new URL('./floor-trades.json', import.meta.url), 'utf8')), at = (p) => new URL('../public/market/floor/' + p, import.meta.url);

test('dollars read the way a trader reads them', () => {
  assert.deepEqual([66216294, 2108909, 7446.2, 42.1, 0.5, 1.5e9, 0].map(money), ['$66.2M', '$2.11M', '$7,446', '$42.10', '$0.50', '$1.50B', '$0.00']);
  assert.deepEqual([1.239, 0.0662894, 0.0000538912, 0].map(price), ['$1.24', '$0.0663', '$0.0000539', '$0.00']);
  assert.deepEqual([1049000, 940077, 47150, 7446].map(brief), ['$1.05M', '$940K', '$47.1K', '$7,446']);
  assert.deepEqual([0, 0.0006, 0.0061, 0.091, 0.468, 1].map(percent), ['0%', '<0.1%', '0.6%', '9.1%', '47%', '100%']);
  assert.deepEqual([2.33, -7.32, 0, 1550.1].map(change), ['+2.33%', '−7.32%', '0.00%', '+1550%']);
  for (const f of [money, price, brief, percent, change]) assert.equal(f(undefined), '—');
});
test('a trade is read off the pool the right way round', () => {
  const buy = trade(T.buy), sell = trade(T.sell);
  assert.equal(buy.in, true); assert.ok(buy.moved > 0 && buy.sol > 0 && buy.coins > 0); assert.notEqual(buy.who, POOL);
  assert.equal(sell.in, false); assert.ok(sell.moved < 0 && sell.sol > 0); assert.notEqual(sell.who, POOL);
  const newer = trade(T.newer); assert.equal(T.newer.version, 1); assert.equal(newer.in, false); assert.ok(newer.sol > 1 && newer.moved < 0); /* the kind that came in during 2026. the chain only shows it to those who say they can read it */
  assert.ok([...readFileSync(at('floor.js'), 'utf8').matchAll(/maxSupportedTransactionVersion: (\d+)/g)].every(([, v]) => Number(v) >= 1));
  assert.equal(trade(T.neither), null); assert.equal(trade(null), null); assert.equal(trade({ ...T.buy, meta: { ...T.buy.meta, err: { failed: true } } }), null);
});
test('what we don’t know stays unknown', () => {
  const f = facts({ id: 'x', name: 'A', symbol: 'A', stats24h: {}, audit: {} });
  assert.equal(f.more, null); assert.equal(f.freeze, null); assert.ok(Number.isNaN(f.realShare)); assert.ok(Number.isNaN(f.part));
  const g = facts({ id: 'x', name: 'A', symbol: 'A', mcap: 1000, liquidity: 400, audit: { mintAuthorityDisabled: false, freezeAuthorityDisabled: true }, stats24h: { buyVolume: 60, sellVolume: 40, buyOrganicVolume: 5, sellOrganicVolume: 4 } }, 50);
  assert.equal(g.inside, 50); assert.ok(Number.isNaN(facts({ id: 'x', mcap: 1000, liquidity: 400 }).inside)); /* jupiter's word isn't taken for it */
  assert.equal(g.more, true); assert.equal(g.freeze, false); assert.equal(g.part, 0.05); assert.equal(g.realShare, 0.09); assert.equal(g.times, 2);
});
test('a coin on your list remembers what it was like the day you put it there', () => {
  const f = facts({ id: OURS, name: 'A', symbol: 'A', usdPrice: 0.0002, mcap: 1000, audit: {}, stats24h: {} }, 80), m = note({ ...f, price: 0.0001, inside: 100, realShare: 0.2 }, 1798400000);
  assert.deepEqual(m, { id: OURS, symbol: 'A', at: 1798400000, price: 0.0001, inside: 100, realShare: 0.2 });
  const d = since(m, f); assert.equal(Math.round(d.price), 100); assert.equal(Math.round(d.inside), -20);
  assert.equal(insideThen({ at: 1798360000, inside: 100 }) >= 0, false); assert.ok(Number.isNaN(since({ ...m, at: 1798360000 }, f).inside)); /* from when we counted it wrong */
  assert.equal(note(f, 1).realShare, null); assert.ok(Number.isNaN(since(m, undefined).price)); assert.ok(Number.isNaN(since({ price: 0 }, f).price));
  const code = readFileSync(at('floor.js'), 'utf8'); assert.match(code, /localStorage/); assert.doesNotMatch(code, /sendBeacon|method: 'PUT'/);
});
test('a note is words, the same ones the server checks, and nothing on the page can ask for a trade', () => {
  assert.equal(noteWords({ coin: OURS, note: 'Hello.', wallet: POOL, time: '2026-12-27T10:00:00.000Z' }), `officenoun.xyz, the trading floor\n\nI'm signing a note. This costs nothing and moves nothing.\n\nNote: Hello.\nCoin: ${OURS}\nWallet: ${POOL}\nTime: 2026-12-27T10:00:00.000Z`);
  assert.equal(downWords({ id: 'abc', wallet: POOL, time: 't' }), `officenoun.xyz, the trading floor\n\nI'm taking my note down. This costs nothing and moves nothing.\n\nNote: abc\nWallet: ${POOL}\nTime: t`);
  for (const t of ['It’s been quiet all week.', '이번 주는 조용했어요.근데 괜찮아요', '币价没动，池子变大了。OFFICENOUN 还在。', 'The price went from 0.5 to 0.7.', 'e.g. the U.S. holders…and me', 'It grew.Anyway, still here', '很好。pump 了一下', 'Grape season. A torpedo, a scraped knee.', 'It promises nothing.', 'Still here ❤️', 'Same family 👨‍👩‍👧 👍🏽', 'می‌خواهم نگه دارم', 'क्‍ष अभी भी है']) { assert.equal(tidy(t), t); assert.equal(fault(t), null, t); }
  for (const t of ['', ' x', 'see pump.fun', 'visit 123.com', 'visit example.click', 'example.cLiCk', 'example。click', 'ｅｘａｍｐｌｅ．ｃｏｍ', 'ask @somebody', 'ask @用户', '100x soon', 'Guaranteed.', '稳赚不赔', 'read ' + OURS, '🙂']) assert.equal(fault(t), 'words', t);
  for (const t of ['hel\u200blo', 'a\u034fb', 'a\u3164b', 'nice\u202e', 'hello \u061c\u200dب']) { assert.equal(fault(t), 'words'); assert.equal(fault(tidy(t)), null); }
  assert.equal(fault('a'.repeat(201)), 'long'); assert.equal(tidy('  a \n b\t'), 'a b');
  const code = readFileSync(at('floor.js'), 'utf8'); assert.doesNotMatch(code, /signTransaction|sendTransaction|signAndSend|signAll|VersionedTransaction|secretKey|privateKey/); assert.doesNotMatch(code, /floor-notes\?coin/);
});
test('your list fits in a link and comes out the same', () => {
  const mine = [{ id: OURS, symbol: '办公室', at: 1798000000, price: 0.00006, inside: 8060, realShare: null }, { id: POOL, symbol: 'Fk56…oeRu', at: 1798000001, price: 12.5, inside: 0, realShare: null, wallet: true }];
  assert.deepEqual(unpack(pack(mine)), mine); assert.match(pack(mine), /^[\w-]+$/); assert.deepEqual(unpack('not a list'), []); assert.deepEqual(unpack(pack([{ id: 'nope', symbol: 'x', at: 1, price: 1 }])), []);
});
test('the board is real addresses, once each, and ours isn’t slipped in', () => {
  const ids = JSON.parse(readFileSync(at('board.json'), 'utf8')).coins.map((c) => c.mint);
  assert.ok(ids.length >= 30 && ids.length <= 98); assert.equal(new Set(ids).size, ids.length); assert.ok(ids.every(isKey)); assert.ok(!ids.includes(OURS)); assert.equal(ends(OURS), '8eR2…8UKu');
});
test('the page says whose coin it is, and never builds a page out of somebody else’s words', () => {
  const page = readFileSync(at('index.html'), 'utf8'), code = readFileSync(at('floor.js'), 'utf8');
  assert.match(page, /We made this coin and we hold some, and some of these trades are ours/); assert.match(page, /Nothing here is advice/);
  assert.doesNotMatch(code, /innerHTML|insertAdjacentHTML|document\.write/); assert.doesNotMatch(page, /paper dollars/);
});
test('the money in a coin is SOL, dollars and PUMP, and never its own coins', () => {
  const A = 'A'.repeat(43), pair = (dexId, base, quote, b, q, more = {}) => ({ dexId, pairAddress: dexId, baseToken: { address: base }, quoteToken: { address: quote }, liquidity: { base: b, quote: q }, priceUsd: '0.03', priceNative: '0.0005', ...more });
  const pairs = [pair('raydium', A, SOL, 41e6, 19496), pair('meteora', A, USDC, 846582, 956.2), pair('orca', 'B'.repeat(43), A, 6e6, 350e6), pair('orca', SOL, A, 2, 4000), pair('pumpswap', A, PUMP, 45e6, 1000, { priceUsd: '0.0036', priceNative: '1.2' })];
  const m = moneyIn(pairs, A); assert.equal(m.sol, 19498); assert.equal(m.usd, 956.2 + 3); assert.equal(m.curve, null); assert.equal(m.sure, true); /* 350 million of its own, sitting in somebody else's pool, isn't money */
  assert.deepEqual(moneyIn([pair('pumpfun', A, SOL, 0, 0, { liquidity: undefined, pairAddress: 'curve' })], A), { sol: 0, usd: 0, curve: 'curve', blind: false, sure: false });
  const gone = { ...pair('raydium', A, SOL, 0, 0, { liquidity: undefined }), txns: { h24: { buys: 3, sells: 1 } } }; assert.equal(moneyIn([...pairs, gone], A).sure, false); /* people trade there and nobody's counted it, so the sum's missing something */
  assert.equal(moneyIn([...pairs, { ...gone, txns: { h24: { buys: 0, sells: 0 } } }], A).sure, true); assert.equal(moneyIn([...pairs, { ...gone, quoteToken: { address: 'B'.repeat(43) } }], A).sure, true);
  assert.equal(moneyIn([{ ...pair('pumpswap', A, PUMP, 1, 1000, { priceUsd: undefined }), txns: gone.txns }], A).sure, false); /* no price for PUMP isn't the same as worth nothing */
  for (const none of [[], null, undefined, [pair('launchlab', A, SOL, 0, 0, { liquidity: undefined })]]) { const x = moneyIn(none, A); assert.equal(x.sure || Boolean(x.curve), false); } /* nobody's said, so we don't say either */
  assert.equal(moneyIn([pair('pumpfun', A, USDC, 0, 0, { liquidity: undefined, pairAddress: 'curve' })], A).curve, 'curve', 'some start against dollars');
});
test('a new coin has in it what people put in, not the thirty SOL pump.fun pretends it starts with', () => {
  const real = curveHas('F7f4N2DYrGCxvsYy9ccDAHPoyQoHAAAAsSa05mPJAgBzPKYOAAAAAACAxqR+jQMAADHv8XI5dveLb6HUhKmdnHWJPnyqC/gTWeWtWp25ijDiAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACbewQAAAAAAAAAAAAAAAAAAACsI/wGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='); assert.equal(real.mint, SOL); assert.ok(real.amount > 2e8 && real.amount < 3e8, String(real.amount)); /* team moo, december 27 */
  assert.deepEqual(curveHas('F7f4N2DYrGDzfv8zitoDAGXCfCcAAAAA8+bs5/jbAgABAAAAAAAAAACAxqR+jQMAAGAi7CcPjsg7WiHi9LzdTbr80+JCsqFUxII3CKPR+YlnAQDG+nrzvtutOj1l82qryXQxsbvkwtL24OR8pgIDRS9dYQAAAAAAAAAAAADIHAIAAAAAAHKwBgAAAAAAAAC50v8AAAAAAAAAAAAAAAAAAAAAAAAAAB3gAR0AAAAAYCLsJw+OyDtaIeL0vN1NuvzT4kKyoVTEgjcIo9H5iWc='), { mint: USDC, amount: 1 }, 'this one started against dollars, and it says so itself');
  assert.equal(curveHas(''), null); assert.equal(curveHas(undefined), null); assert.equal(curveHas(btoa('x'.repeat(60))), null);
});
test('the board adds up what’s in its pools’ own accounts', () => {
  const { coins, pools } = JSON.parse(readFileSync(at('board.json'), 'utf8')), all = coins.flatMap(accountsOf); assert.equal(pools.slice(10), '-' + createHash('sha256').update(coins.map((c) => [c.mint, ...accountsOf(c)].join()).join('|')).digest('hex').slice(0, 8), 'the list changed without its name changing. run scripts/board-pools.mjs');
  assert.ok(coins.every((c) => accountsOf(c).length)); assert.ok(all.every(isKey)); assert.equal(new Set(all).size, all.length); assert.ok(all.length <= 150, 'more than fifteen questions for everybody who visits');
  const two = [{ mint: 'A', sol: ['a', 'b'], usd: ['c'] }, { mint: 'B', pump: ['d'] }, { mint: 'C', sol: ['nobody answered'] }], now = poolsOf(two, { a: 2e9, b: 1e9, c: 5e6, d: 1000e6 });
  assert.deepEqual(now, { A: [3, 5, 0], B: [0, 0, 1000] }); assert.equal(worthOf(now.A, { sol: 60, pump: 0.003 }), 185); assert.equal(worthOf(now.B, { sol: 60, pump: 0.003 }), 3); assert.ok(Number.isNaN(worthOf(now.C, { sol: 60, pump: 0.003 }))); assert.ok(Number.isNaN(worthOf(now.A, { sol: 0, pump: 0.003 }))); assert.ok(Number.isNaN(worthOf(now.B, { sol: 60 }))); assert.equal(worthOf([0, 5, 0], {}), 5);
  assert.equal(amountIn(btoa(String.fromCharCode(0, 202, 154, 59, 0, 0, 0, 0))), 1e9); assert.equal(base58(new Uint8Array(32)), '1'.repeat(32));
});
test('the money that came in, or went out, since yesterday', () => {
  const now = { sol: 60, pump: 0.003, pools: 'v1', coins: { A: [110, 50, 0], B: [90, 0, 0], C: [5, 5, 0], P: [0, 0, 2000] } }, then = { sol: 40, pools: 'v1', coins: { A: [100, 0, 0], B: [100, 0], P: [0, 0, 1000] } };
  assert.equal(came('A', now, then), 650); assert.equal(came('B', now, then), -600); assert.equal(came('P', now, then), 3); /* SOL went from $40 to $60 and that isn't anybody putting money in */
  for (const [id, was] of [['C', then], ['D', then], ['A', null], ['A', { ...then, pools: 'v0' }], ['A', { ...then, coins: { A: null } }]]) assert.equal(came(id, now, was), null); assert.equal(came('A', { ...now, sol: 0 }, then), null); /* a gap is a gap, not money leaving */
  assert.equal(signed(31200), '+$31.2K'); assert.equal(signed(-420000), '−$420K'); assert.equal(signed(0.2), '$0'); assert.equal(signed(-85.4), '−$85');
});
test('the quilt: every square its own size, none over another, all of them inside', () => {
  const caps = [66.6, 45.5, 34.5, 28.5, 23.9, 23.3, 23, 22.2, 20.6, 17.6, 13, 10.3, 10, 9.3, 9, 7.9, 7.1, 7.1, 6.8, 6.7, 6.2, 6.2, 5.8, 4.7, 4.6, 4.5, 3.7, 3.6, 3.5, 3.4, 3.3, 3.1, 3.1, 3, 2.9, 2.8, 2.8, 2.7, 2.7, 2.6, 2.5, 2.2, 2.1, 1.9, 1.9, 1.8, 1.7, 1.7, 1.5];
  for (const W of [354, 760, 1216]) {
    const sides = caps.map((c) => Math.sqrt(c) * W / 34), { at, tall } = quilt(sides, W), area = sides.reduce((n, s) => n + s * s, 0); assert.equal(at.length, caps.length);
    at.forEach((a, i) => { assert.ok(Math.abs(a.s - sides[i]) < 1e-9 && a.x >= -1e-6 && a.x + a.s <= W + 1e-4 && a.y >= 0 && a.y + a.s <= tall + 1e-6, W + ' ' + i); for (const b of at.slice(0, i)) assert.ok(a.x >= b.x + b.s - 1e-4 || b.x >= a.x + a.s - 1e-4 || a.y >= b.y + b.s - 1e-4 || b.y >= a.y + a.s - 1e-4, W + ': ' + i); });
    assert.ok(area / (W * tall) > 0.85, W + ' leaves gaps');
  }
  assert.deepEqual(quilt([5], 3).at, [{ x: 0, y: 0, s: 3 }]); assert.deepEqual(quilt([], 100), { at: [], tall: 0 });
});

test('a coin\'s page finds the others with its name, however they write it', () => {
  const f = { id: 'a', name: 'Office Noun', symbol: 'OFFICENOUN' };
  const list = [{ id: 'a', name: 'Office Noun', symbol: 'OFFICENOUN' }, { id: 'b', name: 'office  noun', symbol: 'X' }, { id: 'c', name: 'Something', symbol: '$OfficeNoun' }, { id: 'd', name: 'Noun Office', symbol: 'NOUN' }, { id: 'b', name: 'office noun', symbol: 'X' }];
  assert.deepEqual(namesakes(list, f).map((t) => t.id), ['b', 'c'], 'not itself, not twice, not a different name');
  assert.deepEqual(namesakes([{ id: 'b', name: '', symbol: '' }, { id: 'c', name: '🐸', symbol: '🐸' }], { id: 'a', name: '🐸', symbol: '!!' }), [], 'nothing but signs is nobody\'s name');
  assert.deepEqual(namesakes([{ id: 'b', name: '你先睡', symbol: '你先睡' }], { id: 'a', name: '你先睡', symbol: '你先睡' }).length, 1);
});

test('a coin with a borrowed name is told apart by its money, and by jupiter\'s mark', () => {
  const f = (inside, more = {}) => ({ id: 'a', inside, checked: false, ...more }), o = (id, inside, checked = false) => ({ id, inside, checked });
  assert.deepEqual(standing({ id: OURS, inside: 7000 }, [o('b', 9e6, true)]), { say: 'same_ours' });
  assert.deepEqual(standing(f(7000), [o('b', 4), o('c', NaN)]), { say: 'same_first' });
  assert.deepEqual(standing(f(4), [o('b', 2), o('c', 7000)]), { say: 'same_big', that: o('c', 7000), warn: true });
  assert.equal(standing(f(3000), [o('c', 7000)]).warn, false, 'bigger, but not by much');
  assert.equal(standing(f(4), [o('c', 7000, true)]).say, 'same_marked');
  assert.equal(standing(f(4, { checked: true }), [o('c', 7000)]).warn, false, 'jupiter has checked this one');
  assert.deepEqual(standing(f(4), [o('b', 2)]), {}, 'four dollars isn\'t a reason to trust it');
  const unknown = standing(f(NaN, { guess: 5000 }), [o('c', 7000)]); assert.equal(unknown.say, 'same_big'); assert.equal(unknown.warn, false, 'we couldn\'t count this one, so we don\'t scare anybody');
  assert.equal(standing(f(NaN, { guess: 1 }), [o('c', 7000)]).warn, true, 'nobody can count it, and even jupiter\'s guess is a dollar');
  assert.deepEqual(standing({ id: USDC, inside: NaN }, [o('c', 7000)]), {}, 'the money itself');
});

test('a pool nobody lists says itself which accounts it keeps its coins in', () => {
  const key = (n) => Uint8Array.from({ length: 32 }, (_, i) => (i ? n + i : n)), [coin, one, two] = [11, 60, 120].map(key), METEORA = 'cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG';
  const data = (at, size = 400) => { const b = new Uint8Array(size); for (const [o, v] of at) b.set(v, o); return Buffer.from(b).toString('base64'); }, eight = (n) => new Uint8Array(new BigUint64Array([BigInt(n)]).buffer);
  assert.deepEqual(vaultsOf(METEORA, data([[232, one], [264, two]])), [base58(one), base58(two)]);
  for (const [who, what] of [['somebody else', data([])], [METEORA, ''], [METEORA, '!!'], [METEORA, data([], 270)]]) assert.equal(vaultsOf(who, what), null);
  assert.deepEqual(holds(data([[0, coin], [64, eight(5e9)]], 72)), { mint: base58(coin), amount: 5e9 }); assert.equal(holds(data([], 40)), null);
  const c = base58(coin), has = (mint, amount) => ({ mint, amount });
  assert.deepEqual(addUp(c, [[has(c, 9e15), has(SOL, 2e9)], [has(USDC, 3e6), has(c, 1)], has(SOL, 5e8)]), { sol: 2.5, usd: 3 }, 'two pools and what is on the curve');
  assert.deepEqual(addUp(c, [has(USDC, 7e6)]), { sol: 0, usd: 7 }, 'a curve in dollars'); assert.equal(addUp(c, [has(PUMP, 7e6)]), null, 'no price for it here'); assert.equal(addUp(c, [has(base58(one), 7e6)]), null);
  assert.equal(addUp(c, []), null, 'no pool, no number'); assert.equal(addUp(c, [[has(c, 5), has(base58(one), 9e9)]]), null, 'traded against another coin, so we can\'t say'); assert.equal(addUp(c, [[has(c, 1), null]]), null); assert.equal(addUp(c, [null]), null);
  assert.equal(addUp(c, [[has(SOL, 9e9), has(USDC, 9e6)]]), null, 'a pool for something else is not this coin\'s money');
});

const CURVES = [['9BUtN55wAwNxeEWKV8YB8wAjhTdkHXy1vhWqcn6Upump', 'nB55te3QyVqYAzT8pTNU9GuyvtaCVe6SboW12SLaNLY'], ['Byimmr4upigTmBz23QRAonvro6CMXvYVPe1eRzbPy56W', '5DwTMXPRyayg58jjvzasWDGmmJHbBJbDuDLYpbYYR2T2'], ['ozDxn1XpZhi9iUDqWsAQGYzbncuDwVGFfU2aH2kNSoq', 'BQDC117aJ4s9eeM1F51VU7m1qMipvokC4X291UG9iYxG'], ['8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu', 'BLaCdSYcy2K5kbsqGxCJLmXxecyeZLkBJdmgLMbPdnof'], ['359GDgbQYRAPi9jHxfPes1VaZkirrKTq33qo8tbMuRen', 'J6ksziCArSR8JB5Cn7DGRGFwzm3prJdHWpLqHaUfzvXs'], ['11111111111111111111111111111112', '6a4LFmuhp8nomd5ut4WGSLcGuDSJrKKxtT76fiKhKNs1'], ['ED5nyyWEzpPPiWimP8vYm7sD7TD3LAt3Q3gRTWHzPJBY', 'Ak4Cu8ZTTbaLvAubaCSpzdrEKbpwMpkF4RArSoRLRvMF'], ['9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump', 'TBHe5tJnuT4CQbHorJ1uVdfUoaYGPKgfCpiv2jgesVN']];
test('pump.fun\'s curve is where solana says it is', async () => {
  /* worked out with solana's own library, so ours can be held against it. each took a different number of tries */
  for (const [coin, curve] of CURVES) assert.equal(await curveOf(coin), curve);
});

test('under half a cent is nothing, and not knowing isn\'t nothing', () => {
  assert.deepEqual([0, 0.00182, 6.08e-8, 0.0071, 0.25, 1.7, 7250, NaN].map(held), ['$0', '$0', '$0', '$0.01', '$0.25', '$1.70', '$7,250', '—']);
});

test('nobody can be paid more than what is in there', () => {
  assert.equal(paid(47.71, 0), null, 'a new coin with nothing in it, and a quote against pump.fun\'s pretend money'); assert.equal(paid(95.66, 7195), 95.66);
  assert.equal(paid(95.66, NaN), 95.66, 'nobody has counted it, so the quote is all there is'); assert.equal(paid(null, 7195), null);
  const pair = (quote, n) => ({ dexId: 'pumpswap', baseToken: { address: 'A' }, quoteToken: { address: quote }, liquidity: { base: 1, quote: n }, priceUsd: '1', priceNative: '1' });
  assert.equal(moneyIn([pair('another coin', 81867)], 'A').sure, false, 'traded against another coin, and nothing else'); assert.equal(moneyIn([pair('another coin', 81867), pair(SOL, 3)], 'A').sure, true);
});

test('what the last hundred of a big sale brings', () => {
  // FairVenue's own example, from thecolony.ai: selling 100 brings 99, selling 4,900 brings 4,500, and selling 5,000 brings 4,572
  assert.equal(lastOf(4572, 4500, 99), 72);
  // two quotes are a moment apart. in a deep pool that can put the last hundred a cent over the first, or a sale of more under a sale of less
  assert.equal(lastOf(4980.2, 4880.1, 99.9), 99.9); assert.equal(lastOf(10, 12, 5), 0);
  // no way out for all of it, or nobody would say
  for (const x of [[null, 4500, 99], [4572, null, 99], [4572, 4500, undefined], [NaN, 1, 1]]) assert.equal(lastOf(...x), null);
});

test('the part of a price that is not in the pool', () => {
  const PUMPS = 'pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA', key = (n) => new Uint8Array(32).fill(n), pool = (extra, long = 301, fees = [0, 0]) => { const b = new Uint8Array(long); b.set(key(3), 43); b.set(key(4), 75); b.set(key(5), 171); if (long >= 261) { const v = new DataView(b.buffer), n = BigInt(extra); v.setBigUint64(245, BigInt.asUintN(64, n), true); v.setBigInt64(253, n >> 64n, true); if (long >= 287) { v.setBigUint64(271, BigInt(fees[0]), true); v.setBigUint64(279, BigInt(fees[1]), true); } } return btoa(String.fromCharCode(...b)); };
  assert.deepEqual(paintOn(PUMPS, pool(17584506026)), { coin: base58(key(3)), mint: base58(key(4)), key: base58(key(5)), n: 17584506026, wait: 0 });
  /* it can be less than nothing too: fees somebody's owed, that the price leaves out */
  assert.equal(paintOn(PUMPS, pool(-5000000)).n, -5000000);
  /* an older pool that never had the number, and somebody else's kind of pool */
  assert.equal(paintOn(PUMPS, pool(0, 243)).n, 0); assert.equal(paintOn(PUMPS, btoa('short')), null); assert.equal(paintOn('675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8', pool(17584506026)), null);
  const p = (n, mint = SOL) => ({ mint, n }); const ours = painted(p(17584506026), 111233000000); assert.deepEqual([ours.all, ours.there, ours.gone], ['129 SOL', '111 SOL', '17.6 SOL']); assert.ok(Math.abs(ours.share - 0.1365) < 0.0002);
  assert.deepEqual(Object.values(painted(p(2516198000, USDC), 105557890000)).slice(1), ['$108,074', '$105,558', '$2,516']);
  assert.equal(painted(p(17584506026), 40e9).all, '57.6 SOL'); assert.equal(painted(p(2e9), 10e9).gone, '2 SOL');
  /* FairVenue's two snapshots, from thecolony.ai: 110 SOL in the vault with 0.03 of fees waiting, and the same pool once they've been collected */
  assert.deepEqual(pricedFrom(p(-0.03e9), 110e9), { counted_in: 'SOL', in_the_vault: 110, adjustment: -0.03, price_uses: 109.97, not_there: -0.03, fees_waiting: 0 }); assert.equal(pricedFrom(p(0), 109.97e9).price_uses, 109.97);
  /* and the test FairVenue wrote after that: 0.03 that isn't there and 0.03 waiting cancel out in the one number, and both still have to show */
  const both = paintOn(PUMPS, pool(0, 301, [20000000, 10000000])); assert.equal(both.wait, 30000000); assert.deepEqual(pricedFrom({ ...both, mint: SOL }, 5.03e9), { counted_in: 'SOL', in_the_vault: 5.03, adjustment: 0, price_uses: 5.03, not_there: 0.03, fees_waiting: 0.03 });
  assert.deepEqual([painted({ ...both, mint: SOL }, 5.03e9).there, painted({ ...both, mint: SOL }, 5.03e9).gone], ['5 SOL', '0 SOL']);
  assert.equal(painted({ mint: SOL, n: -30000000, wait: 30000000 }, 110e9), null); assert.equal(paintOn(PUMPS, pool(5, 270)).wait, 0);
  assert.equal(pricedFrom(p(17584506026), 104.1e9).price_uses, 121.684506026); assert.equal(pricedFrom(p(5e9, PUMP), 1e9), null); assert.equal(pricedFrom(p(5e9), undefined), null); assert.equal(pricedFrom(null, 1e9), null);
  /* none, less than none, hardly any, no pool to compare it with, or paid with some other coin */
  for (const x of [[p(0), 1e9], [p(-5), 1e9], [p(1e6), 1e12], [p(5e9), undefined], [p(5e9, PUMP), 1e9], [null, 1e9]]) assert.equal(painted(...x), null);
});
