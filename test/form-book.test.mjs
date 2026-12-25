import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { rules, tally } from '../scripts/form-book.mjs';
const w = await rules(), R = w.RACE;
const read = async (file) => JSON.parse(await readFile(new URL('../public/track/book/' + file, import.meta.url), 'utf8'));
test('saved book replays every public number, with eight starts, one win and three places per race', async () => {
  const saved = await read('totals.json'), numbers = await read('numbers.json');
  assert.deepEqual(tally(w, numbers, Date.parse(saved.cutoff)), saved);
  assert.equal(Object.keys(numbers).length, saved.last);
  for (const [key, count] of [['races', 8], ['wins', 1], ['places', 3]]) assert.equal(saved.horses.reduce((sum, h) => sum + h[key], 0), saved.last * count);
  for (const h of saved.horses) {
    assert.ok(h.wins <= h.places && h.places <= h.races);
    if (h.races) assert.ok(h.best.seconds <= h.worst.seconds);
    else assert.equal(h.best, null);
  }
});
test('one race uses the exact track field, finish order, times and round', () => {
  const hex = '1'.repeat(64), book = tally(w, { 1: hex }, R.start(2));
  const race = R.run(1, hex), field = R.field(1).runs;
  for (let rank = 0; rank < 8; rank++) {
    const stall = race.order[rank], h = book.horses[field[stall]];
    assert.equal(h.races, 1); assert.equal(h.wins, Number(rank === 0)); assert.equal(h.places, Number(rank < 3));
    assert.deepEqual(h.best, { race: 1, round: R.round(1), seconds: race.T[stall], place: rank + 1 });
    assert.deepEqual(h.best, h.worst);
  }
});
test('partial slots, missing numbers, invalid cutoff and invited guests are handled honestly', () => {
  assert.equal(tally(w, {}, R.start(2) - 1).last, 0);
  assert.throws(() => tally(w, {}, R.start(2)), /Missing/);
  assert.throws(() => tally(w, { 1: 'bad' }, R.start(2)), /invalid/);
  assert.throws(() => tally(w, {}, NaN), /Invalid cutoff/);
  // Small controlled clock exercises the real guest field without replaying 877 synthetic races.
  const guestRules = { ...R, EPOCH: 0, EVERY: 1, start: () => 0, after: () => ({ board: 0 }), field: () => R.field(877), run: (_, hex) => R.run(877, hex) };
  const book = tally({ ...w, RACE: guestRules }, { 1: '2'.repeat(64) }, 1);
  for (const id of [12, 13, 14]) assert.equal(book.horses[id].races, 1);
  for (const id of R.field(877).rests) assert.equal(book.horses[id].races, 0);
});
