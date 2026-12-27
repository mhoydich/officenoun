import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, stat } from 'node:fs/promises';
import { FITS, biggest, climbs, deepest, dollars, look, percent, splash, verdict } from '../public/pond/pool.js';
import { width } from '../public/pond/scene.js';
const at = (f) => new URL('../public/pond/' + f, import.meta.url), read = (f) => readFile(at(f), 'utf8'), near = (a, b, by = 1e-9) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);

test('the pond does what an ordinary pool does', () => {
  for (const [frog, deep] of [[50, 8200], [500, 8200], [8200, 8200], [90000, 8200]]) {
    // the long way round: buy, let the pool go back to how it was, sell
    const coins = 1e6, got = coins - coins * deep / (deep + frog); near(splash(frog, deep), ((deep + frog) / (coins - got)) / (deep / coins) - 1, 1e-6); near(climbs(frog, deep), deep - deep * coins / (coins + got), 1e-6);
  }
  near(climbs(biggest(8200), 8200) / biggest(8200), FITS); assert.ok(biggest(82000) / biggest(8200) - 10 < 1e-9);
});
test('the words match the size of the frog', () => {
  const deep = 10000; assert.match(verdict(1, deep)[0], /somewhere/); assert.equal(verdict(biggest(deep), deep)[0], 'fits.'); assert.equal(verdict(biggest(deep) * 1.2, deep)[0], 'a squeeze.'); assert.equal(verdict(2000, deep)[0], 'too big.'); assert.match(verdict(20000, deep)[0], /pond on a frog/);
  assert.equal(dollars(215.9), '$216'); assert.equal(dollars(8203), '$8,200'); assert.equal(dollars(1234567), '$1.23 million'); assert.equal(dollars(3.5), '$3.50'); assert.equal(percent(.053), '5.3%'); assert.equal(percent(1.59), '159%'); assert.equal(percent(49.2), '50 times over');
  assert.ok(width(500, 8200) > width(50, 8200) * 3); assert.ok(width(1, 1e9) >= 3);
});
const pair = (base, quote, usd, more = {}) => ({ baseToken: { address: base, symbol: 'ABC' }, quoteToken: { address: 'Q' }, priceUsd: '2', priceNative: '0.02', liquidity: { quote, usd }, ...more });
test('it measures the deepest pond of the coin that was asked about', () => {
  const d = deepest({ pairs: [pair('X', 5, 1), pair('X', 90, 1), pair('other', 1e9, 1)] }, 'x'); assert.equal(d.deep, 9000); assert.equal(d.sign, '$ABC'); assert.equal(d.shaped, false);
  assert.equal(deepest({ pairs: [pair('X', 90, 1, { labels: ['CLMM'] })] }, 'X').shaped, true); assert.equal(deepest({ pairs: [pair('X', undefined, 700)] }, 'X').deep, 350); assert.equal(deepest({ pairs: null }, 'X').deep, 0); assert.equal(deepest({ pairs: [pair('X', 0, 0, { dexId: 'pumpfun' })] }, 'X').curve, true);
  assert.equal(deepest({ pairs: [pair('X', 1, 1, { baseToken: { address: 'X', symbol: '<b>visit bad.site now' } })] }, 'X').sign, '$bvisitbad.site'.slice(0, 15));
});
test('a busy price service gets asked again and then given up on', async () => {
  let n = 0; const waits = []; await assert.rejects(look('X', async () => { n++; return { ok: false, status: 429 }; }, async (ms) => waits.push(ms)), /busy/); assert.equal(n, 3); assert.equal(waits.length, 2);
  assert.equal((await look('X', async () => ({ ok: true, json: async () => ({ pairs: [pair('X', 90, 1)] }) }), async () => {})).deep, 9000);
});
test('the page says whose coin it is, promises nothing, and has all its pictures', async () => {
  const page = await read('index.html'), code = await read('pond.js'), all = page + code; for (const say of ['we made $OFFICENOUN, we hold some, and it promises nothing', 'this isn’t advice', 'it leaves out trading fees', 'Claude Monet, 1906']) assert.ok(page.includes(say), say);
  assert.doesNotMatch(all.replace(/somebody buys/g, ''), /\bbuy\b|\bmoon\b|guarantee|to the moon/i); assert.doesNotMatch(all, /innerHTML/);
  for (const [, who] of code.matchAll(/^  (?:\['(\w+)', ')/gm)) { await access(at(`s/${who}.jpg`)); assert.ok((await stat(at(`s/${who}.jpg`))).size < 4e5); }
  for (const who of ['gold', 'red', 'orange', 'green', 'turquoise', 'blue', 'violet']) assert.ok((await stat(at(`f/${who}.webp`))).size < 12e4, who); await access(at('card.jpg')); await access(at('pond.webp'));
});
