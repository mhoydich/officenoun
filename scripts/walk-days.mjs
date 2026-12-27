// The office coin's days, one line each, for public/walk/days.json. Finished days only: a day that's still going would be wrong by dinner.
// Reads prices only. Run after midnight, Pacific: node scripts/walk-days.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { OURS, fromPrices, resample, slots } from '../public/walk/day.js';
const file = new URL('../public/walk/days.json', import.meta.url), POOL = 'Fk56jfsWWSTWuxpbdBC6aWgjdKaSAC4EMhTTPkFoeURu', redo = process.argv.includes('--redo');
const zone = (d, o) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', ...o }).format(d), name = (d) => zone(d, { year: 'numeric', month: '2-digit', day: '2-digit' });
/** midnight at the end of a Pacific day, whatever the clocks are doing */
export function dayEnd(day) { const [y, m, d] = day.split('-').map(Number); for (const h of [7, 8]) { const t = Date.UTC(y, m - 1, d + 1, h); if (name(new Date(t)) !== day && name(new Date(t - 1000)) === day) return t; } throw new Error(day); }
export function dayOf(list, day, now) { const end = Math.min(dayEnd(day), now), start = dayEnd(day) - 864e5, all = slots(list, end), keep = Math.max(2, Math.ceil((end - start) / 9e5) + 1), p = fromPrices(all.slice(-Math.min(97, keep)), {}); return { day, line: resample(p.points).map((v) => Math.round(v * 35).toString(36)).join(''), rise: +p.rise.toFixed(3), kind: p.kind, change: +p.change.toFixed(4), ...(end < dayEnd(day) ? { sofar: true } : {}) }; }
if (process.argv[1]?.endsWith('walk-days.mjs')) {
  const from = process.argv[process.argv.indexOf('--from') + 1]; let got = process.argv.includes('--from') ? JSON.parse(await readFile(from, 'utf8')) : null;
  for (let i = 0; !got?.data && i < 6; i++) { if (i) await new Promise((ok) => setTimeout(ok, 20_000)); got = await (await fetch(`https://api.geckoterminal.com/api/v2/networks/solana/pools/${POOL}/ohlcv/minute?aggregate=15&limit=1000&currency=usd`)).json().catch(() => null); }
  if (!got?.data) throw new Error('no prices right now'); const list = got.data.attributes.ohlcv_list.sort((a, b) => a[0] - b[0]);
  const had = redo ? [] : JSON.parse(await readFile(file, 'utf8').catch(() => '[]')), out = had.filter((d) => !d.sofar), now = Date.now();
  for (let t = Date.UTC(2026, 11, 21, 20); name(new Date(t)) < name(new Date(now)); t += 864e5) { const day = name(new Date(t)); if (!out.some((d) => d.day === day) && dayEnd(day) - 864e5 >= list[0][0] * 1000) out.push(dayOf(list, day, now)); }
  await writeFile(file, '[\n' + out.map((d) => JSON.stringify(d)).join(',\n') + '\n]\n'); for (const d of out) console.log(d.day, d.kind, Math.round(d.change * 100) + '%', 'rise', d.rise); console.log(OURS);
}
