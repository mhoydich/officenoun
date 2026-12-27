import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { rules } from '../scripts/form-book.mjs';
import { facts, far, page } from '../scripts/race-bulletin.mjs';
const w = await rules(), read = async (f) => JSON.parse(await readFile(new URL('../' + f, import.meta.url), 'utf8'));
const numbers = await read('public/track/book/numbers.json'), totals = await read('public/track/book/totals.json'), words = await read('data/bulletins/877.json');

test('the first bulletin says what the public number says', () => {
  const f = facts(w, numbers, totals, 877);
  assert.deepEqual(f.went.map((h) => h.name), ['thousand oaks sun', '東京ゴジラ', 'out of office', 'the other monday', 'reply all', 'fire drill', 'gbabysl1me', 'per my last email']);
  assert.equal(f.went[0].seconds.toFixed(2), '65.77'); assert.equal(f.went[1].lengths, 'a length and a half');
  assert.equal(f.table.length, 12); assert.ok(f.table.every((h, i, a) => !i || a[i - 1].wins >= h.wins));
  assert.ok(f.close.gap > 0 && f.close.gap < .001);
});

test('a bulletin has its result, no coin and nothing to win', async () => {
  const html = page(877, words, facts(w, numbers, totals, 877), totals.last), saved = await readFile(new URL('../public/track/bulletin/index.html', import.meta.url), 'utf8');
  for (const s of [html, saved]) { assert.match(s, /No betting\. Nothing to win/); assert.doesNotMatch(s, /OFFICENOUN|8eR2JE/); assert.doesNotMatch(s, /undefined|NaN|\{\w+\}/); }
  assert.equal(far(.05), 'a nose'); assert.equal(far(20), 'a long way');
});
