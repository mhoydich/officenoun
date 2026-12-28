import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { extend, guestNumbers, rules, tally } from '../scripts/form-book.mjs';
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

test('a refresh fetches only new complete races and accepts new entrants and copy', async () => {
  const archive = await read('numbers.json'), numbers = { 1: archive[1] };
  const saved = { numbers, book: tally(w, numbers, R.start(2)), guests: {} };
  saved.book.horses = saved.book.horses.filter((h) => !h.guest);
  saved.book.horses.find((h) => h.races).line = 'Earlier copy.';
  const asked = [];
  const result = await extend(w, saved, R.start(10) - 1, async (url) => {
    const n = 2 + asked.length, round = R.round(n);
    asked.push(url);
    assert.equal(url, `https://api.drand.sh/${R.CHAIN}/public/${round}`);
    return { ok: true, json: async () => ({ round, randomness: archive[n] }) };
  });
  assert.equal(asked.length, 7);
  assert.equal(result.book.last, 8);
  assert.deepEqual(result.book, tally(w, archive, R.start(10) - 1));
  assert.equal(Object.keys(numbers).length, 1);
  const repeat = await extend(w, result, Date.parse(result.book.cutoff), () => assert.fail('unexpected request'));
  assert.deepEqual(repeat, result);
});

test('an old cutoff or inconsistent history stops the refresh before a request', async () => {
  const archive = await read('numbers.json'), numbers = Object.fromEntries(Object.entries(archive).filter(([n]) => +n <= 877));
  const book = tally(w, numbers, R.start(878)), guests = guestNumbers(w, numbers, book.last);
  const saved = { book, numbers, guests }, cutoff = Date.parse(book.cutoff), stop = () => assert.fail('unexpected request');
  await assert.rejects(extend(w, saved, Date.parse('2026-12-25T23:20Z'), stop), /already covers/);
  await assert.rejects(extend(w, saved, Date.now() + 86400000, stop), /past/);
  assert.deepEqual(await extend(w, saved, cutoff, stop), saved);
  await assert.rejects(extend(w, { ...saved, book: { ...book, chain: 'other' } }, cutoff, stop), /chain/);
  await assert.rejects(extend(w, { ...saved, numbers: { ...numbers, 1: 'bad' } }, cutoff, stop), /race 1/);
  const changed = structuredClone(guests);
  changed[877].runs.reverse();
  await assert.rejects(extend(w, { ...saved, guests: changed }, cutoff, stop), /guest tickets/);
  book.horses[0].wins++;
  await assert.rejects(extend(w, saved, cutoff, stop), /race records/);
});

test('a missing, malformed or misnumbered new draw leaves the saved edition alone', async () => {
  const numbers = { 1: (await read('numbers.json'))[1] };
  const saved = { book: tally(w, numbers, R.start(2)), numbers, guests: {} }, before = structuredClone(saved);
  for (const response of [
    { ok: false, status: 503 },
    { ok: true, json: async () => ({ round: R.round(2), randomness: 'bad' }) },
    { ok: true, json: async () => ({ round: R.round(1), randomness: numbers[1] }) }
  ]) {
    await assert.rejects(extend(w, saved, R.start(3), async () => response), /race 2/);
    assert.deepEqual(saved, before);
  }
});
