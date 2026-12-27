import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { money, price, brief, percent, change, facts, trade, note, since, noteWords, downWords, tidy, fault, pack, unpack, quilt, isKey, ends, OURS, POOL } from '../public/market/floor/numbers.js';
const T = JSON.parse(readFileSync(new URL('./floor-trades.json', import.meta.url), 'utf8')), at = (p) => new URL('../public/market/floor/' + p, import.meta.url);

test('dollars read the way a trader reads them', () => {
  assert.deepEqual([66216294, 2108909, 7446.2, 42.1, 0.5, 1.5e9, 0].map(money), ['$66.2M', '$2.11M', '$7,446', '$42.10', '$0.50', '$1.50B', '$0.00']);
  assert.deepEqual([1.239, 0.0662894, 0.0000538912, 0].map(price), ['$1.24', '$0.0663', '$0.0000539', '$0.00']);
  assert.deepEqual([1049000, 940077, 47150, 7446].map(brief), ['$1.05M', '$940K', '$47.1K', '$7,446']);
  assert.deepEqual([0, 0.0006, 0.0061, 0.091, 0.468, 1].map(percent), ['0%', 'under 0.1%', '0.6%', '9.1%', '47%', '100%']);
  assert.deepEqual([2.33, -7.32, 0, 1550.1].map(change), ['+2.33%', '−7.32%', '0.00%', '+1550%']);
  for (const f of [money, price, brief, percent, change]) assert.equal(f(undefined), '—');
});
test('a trade is read off the pool the right way round', () => {
  const buy = trade(T.buy), sell = trade(T.sell);
  assert.equal(buy.in, true); assert.ok(buy.moved > 0 && buy.sol > 0 && buy.coins > 0); assert.notEqual(buy.who, POOL);
  assert.equal(sell.in, false); assert.ok(sell.moved < 0 && sell.sol > 0); assert.notEqual(sell.who, POOL);
  assert.equal(trade(T.neither), null); assert.equal(trade(null), null); assert.equal(trade({ ...T.buy, meta: { ...T.buy.meta, err: { failed: true } } }), null);
});
test('what we don’t know stays unknown', () => {
  const f = facts({ id: 'x', name: 'A', symbol: 'A', stats24h: {}, audit: {} });
  assert.equal(f.more, null); assert.equal(f.freeze, null); assert.ok(Number.isNaN(f.realShare)); assert.ok(Number.isNaN(f.part));
  const g = facts({ id: 'x', name: 'A', symbol: 'A', mcap: 1000, liquidity: 50, audit: { mintAuthorityDisabled: false, freezeAuthorityDisabled: true }, stats24h: { buyVolume: 60, sellVolume: 40, buyOrganicVolume: 5, sellOrganicVolume: 4 } });
  assert.equal(g.more, true); assert.equal(g.freeze, false); assert.equal(g.part, 0.05); assert.equal(g.realShare, 0.09); assert.equal(g.times, 2);
});
test('a coin on your list remembers what it was like the day you put it there', () => {
  const f = facts({ id: OURS, name: 'A', symbol: 'A', usdPrice: 0.0002, mcap: 1000, liquidity: 80, audit: {}, stats24h: {} }), m = note({ ...f, price: 0.0001, inside: 100, realShare: 0.2 }, 1798000000);
  assert.deepEqual(m, { id: OURS, symbol: 'A', at: 1798000000, price: 0.0001, inside: 100, realShare: 0.2 });
  const d = since(m, f); assert.equal(Math.round(d.price), 100); assert.equal(Math.round(d.inside), -20);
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
test('the quilt: every square its own size, none over another, all of them inside', () => {
  const caps = [66.6, 45.5, 34.5, 28.5, 23.9, 23.3, 23, 22.2, 20.6, 17.6, 13, 10.3, 10, 9.3, 9, 7.9, 7.1, 7.1, 6.8, 6.7, 6.2, 6.2, 5.8, 4.7, 4.6, 4.5, 3.7, 3.6, 3.5, 3.4, 3.3, 3.1, 3.1, 3, 2.9, 2.8, 2.8, 2.7, 2.7, 2.6, 2.5, 2.2, 2.1, 1.9, 1.9, 1.8, 1.7, 1.7, 1.5];
  for (const W of [354, 760, 1216]) {
    const sides = caps.map((c) => Math.sqrt(c) * W / 34), { at, tall } = quilt(sides, W), area = sides.reduce((n, s) => n + s * s, 0); assert.equal(at.length, caps.length);
    at.forEach((a, i) => { assert.ok(Math.abs(a.s - sides[i]) < 1e-9 && a.x >= -1e-6 && a.x + a.s <= W + 1e-4 && a.y >= 0 && a.y + a.s <= tall + 1e-6, W + ' ' + i); for (const b of at.slice(0, i)) assert.ok(a.x >= b.x + b.s - 1e-4 || b.x >= a.x + a.s - 1e-4 || a.y >= b.y + b.s - 1e-4 || b.y >= a.y + a.s - 1e-4, W + ': ' + i); });
    assert.ok(area / (W * tall) > 0.85, W + ' leaves gaps');
  }
  assert.deepEqual(quilt([5], 3).at, [{ x: 0, y: 0, s: 3 }]); assert.deepEqual(quilt([], 100), { at: [], tall: 0 });
});
