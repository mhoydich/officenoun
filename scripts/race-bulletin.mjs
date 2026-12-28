// CC0. The page after a guest race: node scripts/race-bulletin.mjs 877
// Bring the form book up to that race first (scripts/form-book.mjs). The words are in data/bulletins/RACE.json, the numbers come from the book.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { rules } from './form-book.mjs';
const root = new URL('../', import.meta.url), read = async (f) => JSON.parse(await readFile(new URL(f, root), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const lap = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
export const far = (g) => (g < .08 ? 'a nose' : g < .2 ? 'a head' : g < .4 ? 'a neck' : g < .75 ? 'half a length' : g < 1.25 ? 'a length' : g < 1.75 ? 'a length and a half' : g < 9.5 ? NUM[Math.round(g)] + ' lengths' : 'a long way');
export function facts(w, numbers, totals, n) {
  const R = w.RACE, x = R.run(n, numbers[n]), runs = R.field(n).runs, first = x.T[x.order[0]];
  const went = Array.from(x.order, (stall, i) => {
    const h = w.HORSES[runs[stall]];
    return { id: runs[stall], place: i + 1, stall: stall + 1, name: h.name, guest: !!h.guest, from: h.guest ? h.from : '', seconds: x.T[stall], lengths: far((x.T[stall] - first) * 5.6) };
  });
  const table = totals.horses.filter((h) => !h.guest).sort((a, b) => b.wins - a.wins || b.places - a.places).map((h) => ({ id: h.id, name: h.name, races: h.races, wins: h.wins }));
  let close = null;
  for (let k = 1; k <= totals.last; k++) { const y = R.run(k, numbers[k]), f = R.field(k).runs, gap = y.T[y.order[1]] - y.T[y.order[0]]; if (!close || gap < close.gap) close = { race: k, gap, first: w.HORSES[f[y.order[0]]].name, second: w.HORSES[f[y.order[1]]].name }; }
  const quick = totals.horses.filter((h) => h.best).sort((a, b) => a.best.seconds - b.best.seconds)[0];
  return { went, table, tidy: Math.round(table.reduce((s, h) => s + h.races, 0) / table.length / 8), close, quick: { name: quick.name, ...quick.best } };
}
export function page(n, words, f, last) {
  const most = f.table[0].wins, horse = (id) => `<canvas data-horse="${id}" width="64" height="60" aria-hidden="true"></canvas>`;
  const runner = (h) => h.guest
    ? `<a href="/track/ticket/#${n}-${h.id}" aria-label="${esc(h.name)}, race ${n} ticket">${esc(h.name)}</a>`
    : esc(h.name);
  const credit = (h) => h.from ? 'brought by ' + esc(h.from) : h.guest ? 'guest horse' : 'one of ours';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Track Bulletin, no. ${words.no} · Office Noun</title>
<meta name="description" content="${esc(words.deck)}">
<link rel="canonical" href="https://officenoun.xyz/track/bulletin/">
<meta property="og:title" content="The Track Bulletin, no. ${words.no}: ${esc(words.headline)}">
<meta property="og:description" content="${esc(words.deck)}">
<meta property="og:image" content="https://officenoun.xyz/track/bulletin/card-${n}.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="/track/bulletin/bulletin.css">
<script src="/track/horses.js" defer></script>
<script src="/track/guests.js" defer></script>
<script src="/track/race.js" defer></script>
<script src="/track/calls.js" defer></script>
<script src="/track/track.js" defer></script>
<script src="/track/bulletin/bulletin.js" defer></script>
</head>
<body>
<header>
  <p class="top"><a href="/">office noun</a><a href="/track/">the track</a><a href="/track/book/">the form book</a><a href="/track/bring/">bring a horse</a></p>
  <p class="name">The Track Bulletin</p>
  <p class="line"><span>No. ${words.no}</span><span>${esc(words.date)}</span><span>El Segundo, California</span><span>Free</span></p>
</header>
<main>
  <section class="lead">
    <h1>${esc(words.headline)}</h1>
    <p class="deck">${esc(words.deck)}</p>
    <figure><img src="/track/bulletin/${n}.jpg" width="1142" height="462" alt="${esc(words.photo)}"><figcaption>${esc(words.caption)}</figcaption></figure>
  </section>
  <div class="two">
    <section aria-labelledby="went">
      <h2 id="went">How it went</h2>
      <ol class="went">
${f.went.map((h) => `        <li>${horse(h.id)}<b>${runner(h)}</b><span class="by">${credit(h)}</span><span class="t">${lap(h.seconds)}</span><span class="far">${h.place === 1 ? 'first' : h.lengths}</span></li>`).join('\n')}
      </ol>
    </section>
    <section aria-labelledby="luck">
      <h2 id="luck">Wins, after ${last} races</h2>
      <ul class="luck" style="--tidy:${(100 * f.tidy / most).toFixed(2)}%">
${f.table.map((h) => `        <li><b>${esc(h.name)}</b><span class="bar"><i style="width:${(100 * h.wins / most).toFixed(2)}%;background:${words.bars?.[h.id] || 'var(--ink)'}"></i></span><span class="n">${h.wins}</span></li>`).join('\n')}
      </ul>
      <p class="note">They’ve all got the same chance, every time, so nobody on this list is any good. The dotted line is ${f.tidy} wins. That’s what each of them would have if luck were tidy.</p>
    </section>
  </div>
  <div class="notes">
${words.notes.map((x) => `    <section><h3>${esc(x.head)}</h3><p>${esc(x.text.replace('{gap}', f.close.gap.toFixed(4)).replace('{first}', f.close.first).replace('{second}', f.close.second).replace('{quick}', f.quick.name).replace('{lap}', lap(f.quick.seconds)).replace('{race}', f.quick.race))}</p></section>`).join('\n')}
  </div>
  <p><a href="/store/">Free from the Company Store — print the first guest finish, race 877.</a></p>
  <section class="next">
    <h2>${esc(words.next.head)}</h2>
    <p>${esc(words.next.text)}</p>
    <p><a class="go" href="/track/bring/#when">Check entries</a> or <a href="/track/ticket/">pick a ticket</a>.</p>
  </section>
</main>
<footer><p>No betting. Nothing to win and nothing to pay. The number that decides a race comes from <a href="https://drand.love">drand</a>, which isn’t us, and it doesn’t exist until they’re all in the gate. <a href="/track/book/">Every race is in the book.</a></p><p>Nouns are CC0, and so’s this. Not affiliated with Nouns DAO.</p></footer>
</body>
</html>
`;
}
async function main() {
  const n = Number(process.argv[2]), w = await rules(), numbers = await read('public/track/book/numbers.json'), totals = await read('public/track/book/totals.json'), words = await read(`data/bulletins/${n}.json`);
  if (!Number.isInteger(n) || !numbers[n] || totals.last < n) throw Error(`race ${n} isn't in the form book yet`);
  await writeFile(new URL('public/track/bulletin/index.html', root), page(n, words, facts(w, numbers, totals, n), totals.last)); console.log(`bulletin ${words.no}, race ${n}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
