// CC0. Run with node scripts/form-book.mjs [ISO cutoff]. No build step for readers.
import { readFile, writeFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';
const root = new URL('../', import.meta.url);
export async function rules() {
  const box = vm.createContext({ window: {} });
  for (const file of ['horses', 'guests', 'race']) vm.runInContext(await readFile(new URL(`public/track/${file}.js`, root), 'utf8'), box);
  return box.window;
}
const elapsed = (R, cutoff) => Math.max(0, Math.floor((cutoff - R.EPOCH) / R.EVERY));
export function tally(w, numbers, cutoff) {
  const R = w.RACE, end = elapsed(R, cutoff);
  if (!Number.isFinite(cutoff)) throw Error('Invalid cutoff');
  const horses = Array.from(w.HORSES, (h, id) => ({ id, name: h.name, line: h.line, guest: id >= 12, races: 0, wins: 0, places: 0, best: null, worst: null }));
  for (let n = 1; n <= end; n++) {
    const hex = numbers[n];
    if (!R.isNumber(hex)) throw Error(`Missing or invalid number for race ${n}`);
    const x = R.run(n, hex), runs = R.field(n).runs;
    if (R.start(n) + R.after(x).board * 1000 > cutoff) throw Error(`Unfinished race ${n}`);
    x.order.forEach((stall, rank) => {
      const h = horses[runs[stall]], seconds = x.T[stall], run = { race: n, round: R.round(n), seconds, place: rank + 1 };
      h.races++; h.wins += rank === 0 ? 1 : 0; h.places += rank < 3 ? 1 : 0;
      if (!h.best || seconds < h.best.seconds) h.best = run;
      if (!h.worst || seconds > h.worst.seconds) h.worst = run;
    });
  }
  return { cutoff: new Date(cutoff).toISOString(), first: end ? 1 : null, last: end, chain: R.CHAIN, horses };
}
// Keep the ticket independent of the size of the full book. Pin the field as well
// as the number so a changed stall can never be mistaken for an old result.
export function guestNumbers(w, numbers, last) {
  const races = {};
  for (const n of Object.keys(w.GUEST_RACES).map(Number)) {
    if (n > last) continue;
    if (!w.RACE.isNumber(numbers[n])) throw Error(`Missing or invalid number for guest race ${n}`);
    races[n] = { round: w.RACE.round(n), runs: Array.from(w.RACE.field(n).runs), number: numbers[n] };
  }
  return races;
}

// A new horse can join the card and a line of copy can change between editions.
// The horses that already ran must still have the same records.
const records = (book) => book.horses.filter((h) => h.races).map(({ line, ...record }) => record);
export async function extend(w, saved, cutoff, request = fetch) {
  if (!Number.isFinite(cutoff) || cutoff > Date.now()) throw Error('Use a valid cutoff in the past');
  const { last, chain } = saved.book, previous = Date.parse(saved.book.cutoff);
  if (cutoff < previous) throw Error(`The book already covers ${saved.book.cutoff}. Choose a later cutoff.`);
  if (chain !== w.RACE.CHAIN || last !== elapsed(w.RACE, previous) || Object.keys(saved.numbers).length !== last) {
    throw Error('Check the saved chain, cutoff and race count before refreshing');
  }
  const replay = tally(w, saved.numbers, previous);
  if (!isDeepStrictEqual(records(replay), records(saved.book))) throw Error('Saved race records do not match the replay');
  if (!isDeepStrictEqual(guestNumbers(w, saved.numbers, last), saved.guests)) throw Error('Saved guest tickets do not match the replay');

  const end = elapsed(w.RACE, cutoff), numbers = { ...saved.numbers };
  // Four requests at a time. Fail closed: never publish an incomplete book.
  for (let first = last + 1; first <= end; first += 4) {
    await Promise.all(Array.from({ length: Math.min(4, end - first + 1) }, async (_, i) => {
      const n = first + i, round = w.RACE.round(n);
      const response = await request(`https://api.drand.sh/${w.RACE.CHAIN}/public/${round}`, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw Error(`drand ${response.status}, race ${n}`);
      const data = await response.json();
      if (data.round !== round || !w.RACE.isNumber(data.randomness)) throw Error(`Invalid response for race ${n}`);
      numbers[n] = data.randomness;
    }));
  }
  const book = cutoff === previous ? replay : tally(w, numbers, cutoff);
  return { numbers, book, guests: guestNumbers(w, numbers, book.last) };
}
async function main() {
  const w = await rules(), cutoff = process.argv[2] ? Date.parse(process.argv[2]) : Date.now();
  const files = {
    numbers: new URL('public/track/book/numbers.json', root),
    book: new URL('public/track/book/totals.json', root),
    guests: new URL('public/track/ticket/numbers.json', root)
  };
  const saved = {};
  for (const [key, file] of Object.entries(files)) saved[key] = JSON.parse(await readFile(file, 'utf8'));
  const next = await extend(w, saved, cutoff);
  for (const [key, file] of Object.entries(files)) {
    if (!isDeepStrictEqual(saved[key], next[key])) await writeFile(file, JSON.stringify(next[key]) + '\n');
  }
  console.log(`Recorded ${next.book.last} races through ${next.book.cutoff}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
