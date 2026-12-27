import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { money, price, brief, percent, change, facts, trade, note, since, isKey, ends, OURS, POOL } from '../public/market/floor/numbers.js';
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
test('the board is real addresses, once each, and ours isn’t slipped in', () => {
  const ids = JSON.parse(readFileSync(at('board.json'), 'utf8')).coins.map((c) => c.mint);
  assert.ok(ids.length >= 30 && ids.length <= 98); assert.equal(new Set(ids).size, ids.length); assert.ok(ids.every(isKey)); assert.ok(!ids.includes(OURS)); assert.equal(ends(OURS), '8eR2…8UKu');
});
test('the page says whose coin it is, and never builds a page out of somebody else’s words', () => {
  const page = readFileSync(at('index.html'), 'utf8'), code = readFileSync(at('floor.js'), 'utf8');
  assert.match(page, /We made this coin and we hold some, and some of these trades are ours/); assert.match(page, /Nothing here is advice/);
  assert.doesNotMatch(code, /innerHTML|insertAdjacentHTML|document\.write/); assert.doesNotMatch(page, /paper dollars/);
});
