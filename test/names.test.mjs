import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { page } from '../scripts/names.mjs';
import { OURS, RUDE, isKey } from '../public/market/floor/numbers.js';
const at = (f) => new URL('../public/market/floor/names/' + f, import.meta.url), d = JSON.parse(readFileSync(at('names.json'), 'utf8'));

test('the page about shared names says what the numbers say', () => {
  assert.equal(readFileSync(at('index.html'), 'utf8'), page(d), 'run node scripts/names.mjs');
  assert.equal(d.windows.length, d.counted_money_in); assert.equal(d.windows.filter((w) => w[2] < 5).length, d.under_5); assert.ok(d.nothing <= d.under_5 && d.under_5 <= d.counted_money_in && d.counted_money_in <= d.others);
  assert.equal(d.coins.length, d.big); assert.equal(d.coins.filter((c) => c.before).length, d.names_used_before);
  for (const c of d.coins) assert.ok(isKey(c.id) && c.others_under_5 <= c.others_counted && c.others_counted <= c.others && c.before <= c.others, c.symbol);
  /* a coin can share its name with two of the big ones, so the rows can add up to a little more than the total */
  assert.ok(d.coins.reduce((n, c) => n + c.others, 0) >= d.others);
});
test('no coin is in the building twice, none is one of the big ones or ours, and nobody rude is named', () => {
  const ids = d.windows.map((w) => w[0]); assert.equal(new Set(ids).size, ids.length); assert.ok(ids.every(isKey)); assert.ok(!ids.includes(OURS)); for (const c of d.coins) assert.ok(!ids.includes(c.id), c.symbol);
  for (const [, symbol, n] of d.windows) { assert.ok(!RUDE.test(symbol), symbol); assert.ok(n >= 0); }
});
test('its pictures were taken after its numbers were counted, and they are not too heavy', () => {
  /* tower.jpg and card.jpg are the page itself, at ?draw=tower and ?draw=card. pictures.json says which count they show */
  const shown = JSON.parse(readFileSync(at('pictures.json'), 'utf8')); assert.equal(shown.counted, d.counted, 'take the two pictures again'); for (const f of ['tower.jpg', 'card.jpg']) assert.ok(statSync(at(f)).size < 700000, f);
});
