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

test('the bulletin links each guest to its own finish and leaves availability to the entry desk', async () => {
  const f = facts(w, numbers, totals, 877);
  const html = page(877, words, f, totals.last);
  const paths = (s) => [...s.matchAll(/href="(\/track\/ticket\/#\d+-\d+)"/g)].map((m) => m[1]);
  assert.deepEqual(paths(html), ['/track/ticket/#877-12', '/track/ticket/#877-13', '/track/ticket/#877-14']);
  assert.match(html, /href="\/track\/bring\/#when"/);
  assert.doesNotMatch(html, /four more stalls/);
  const desk = await readFile(new URL('../public/track/bring/index.html', import.meta.url), 'utf8');
  assert.match(desk, /id="when"/);
  const saved = await readFile(new URL('../public/track/bulletin/index.html', import.meta.url), 'utf8');
  if (saved.includes('/bulletin/877.jpg')) assert.deepEqual(paths(saved), paths(html));

  // An uncredited guest still gets a ticket. Keep the name literal in the text and accessible label.
  f.went[0] = { ...f.went[0], name: 'A "B" & <C>', from: '' };
  const other = page(999, words, f, totals.last);
  assert.equal(paths(other)[0], '/track/ticket/#999-12');
  assert.ok(other.includes('aria-label="A &quot;B&quot; &amp; &lt;C>, race 999 ticket">A &quot;B&quot; &amp; &lt;C></a>'));
  assert.match(other, /class="by">guest horse</);
});
