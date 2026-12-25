// CC0. Run with node scripts/form-book.mjs [ISO cutoff]. No build step for readers.
import { readFile, writeFile } from 'node:fs/promises';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';
const root = new URL('../', import.meta.url);
export async function rules() {
  const box = vm.createContext({ window: {} });
  for (const file of ['horses', 'guests', 'race']) vm.runInContext(await readFile(new URL(`public/track/${file}.js`, root), 'utf8'), box);
  return box.window;
}
export function tally(w, numbers, cutoff) {
  const R = w.RACE, end = Math.max(0, Math.floor((cutoff - R.EPOCH) / R.EVERY));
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
async function main() {
  const w = await rules(), cutoff = process.argv[2] ? Date.parse(process.argv[2]) : Date.now();
  if (!Number.isFinite(cutoff) || cutoff > Date.now()) throw Error('Use a valid cutoff in the past');
  const end = Math.max(0, Math.floor((cutoff - w.RACE.EPOCH) / w.RACE.EVERY));
  const numbers = {};
  // Four requests at a time. Fail closed: never publish an incomplete book.
  for (let first = 1; first <= end; first += 4) {
    await Promise.all(Array.from({ length: Math.min(4, end - first + 1) }, async (_, i) => {
      const n = first + i, round = w.RACE.round(n);
      const response = await fetch(`https://api.drand.sh/${w.RACE.CHAIN}/public/${round}`, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw Error(`drand ${response.status}, race ${n}`);
      const data = await response.json();
      if (data.round !== round || !w.RACE.isNumber(data.randomness)) throw Error(`Invalid response for race ${n}`);
      numbers[n] = data.randomness;
    }));
  }
  const book = tally(w, numbers, cutoff);
  await writeFile(new URL('public/track/book/numbers.json', root), JSON.stringify(numbers) + '\n');
  await writeFile(new URL('public/track/book/totals.json', root), JSON.stringify(book) + '\n');
  console.log(`Recorded ${book.last} races through ${book.cutoff}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
