import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { FACES, LETTERS, MONTHS, mood, nextEmpty, readYear, words, writeYear } from '../public/year/moods.js';
import { H, W, fit, place } from '../public/year/card.js';
const at = (f) => new URL('../public/year/' + f, import.meta.url), read = (f) => readFile(at(f), 'utf8');

test('a year is twelve letters, there and back', () => {
  assert.equal(LETTERS.length, 16); assert.equal(MONTHS.length, 12); const y = 'eogcmbkdapnj'; assert.equal(writeYear(readYear(y)), y);
  for (const bad of ['', null, 'eogcmbkdapn', 'eogcmbkdapnjj', 'eogcmbkdapnq', 'EOGCMBKDAPNJ', '<script>aaaa']) assert.equal(readYear(bad), null); assert.equal(writeYear(['a']), ''); assert.equal(writeYear(Array(12).fill('z')), '');
  assert.equal(nextEmpty(['a', '', 'b']), 1); assert.equal(nextEmpty(readYear(y)), -1); assert.equal(new Set(LETTERS.map(mood)).size, 16);
  const w = words(readYear(y), 'https://officenoun.xyz/year/?y=' + y); assert.match(w, /^my 2026, by rembrandt\n\njan  cold\n/); assert.ok(w.replace(/https:\S+/, 'x'.repeat(23)).length <= 280, 'fits in a post');
});
test('the longest year still fits in a post', () => { const long = [...LETTERS].sort((a, b) => mood(b).length - mood(a).length)[0]; assert.ok(words(Array(12).fill(long)).length + 25 <= 360); });
test('every print is there, small enough, described, and has a place on the sheet', async () => {
  let small = 0; for (const l of LETTERS) { small += (await stat(at(`t/${l}.webp`))).size; assert.ok((await stat(at(`f/${l}.webp`))).size < 9e4, l); assert.ok(FACES[l][1].length > 10); assert.match(FACES[l][2], /^\d+$/); } assert.ok(small < 3e5);
  for (let i = 0; i < 12; i++) { const p = place(i); assert.ok(p.x >= 0 && p.x + p.w <= W && p.base + 70 < H); } assert.deepEqual(fit(400, 200, 200, 200), [200, 100]);
});
test('the page says who they are, sells nothing and works without the counter', async () => {
  const page = await read('index.html'), code = await read('year.js'); assert.match(page, /National Gallery of Art/); assert.match(page, /public domain/); assert.doesNotMatch(page + code, /OFFICENOUN|innerHTML|\bcoin\b/); assert.match(code, /the page works without it/);
  for (const [, id] of code.matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(page.includes(`id="${id}"`), id); assert.ok((await stat(at('card.jpg'))).size < 3e5);
});
