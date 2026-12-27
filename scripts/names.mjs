/* who else is using the names of the biggest coins, and whether there's any money in them.

   node scripts/names.mjs --count   looks everything up (about ten minutes: jupiter takes sixty questions a minute) and writes public/market/floor/names/names.json
   node scripts/names.mjs           builds the page from that file. no network

   the two pictures come from the page itself: open it with ?draw=tower at 1600 by 2000 and ?draw=card at 1200 by 630, and save what you see as tower.jpg and card.jpg

   the big coins are the ones in public/market/floor/board.json. jupiter's search says who else uses a coin's name or ticker, twenty at most for each question,
   so every count is "at least". the money is counted the way the floor counts it: SOL, dollars and PUMP in a coin's pools, read off the chain, or from
   dexscreener's list of pools for the ones with more in them. a coin that's only traded against some other coin isn't counted */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { namesakes, vaultsOf, holds, addUp, curveOf, curveHas, moneyIn, brief, SOL, RUDE } from '../public/market/floor/numbers.js';
const HERE = new URL('../public/market/floor/', import.meta.url), FILE = new URL('names/names.json', HERE);
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function get(url, options) {
  let why; for (let i = 0; i < 8; i++) { try { const r = await fetch(url, { ...options, signal: AbortSignal.timeout(25000) }); if (r.ok) return await r.json(); why = r.status; if (r.status === 429) await wait(8000); } catch (e) { why = e; } await wait(1000 * (i + 1)); }
  throw new Error('nobody answered at ' + url.slice(0, 90) + ': ' + why);
}
async function count() {
  const search = async (q) => { const list = await get('https://lite-api.jup.ag/tokens/v2/search?query=' + encodeURIComponent(q)); await wait(1050); return list; };
  const read = async (keys, more) => { const out = []; for (let i = 0; i < keys.length; i += 100) { const j = await get('https://api.mainnet-beta.solana.com', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getMultipleAccounts', params: [keys.slice(i, i + 100), { encoding: 'base64', ...more }] }) }); out.push(...j.result.value); await wait(400); } return out; };
  const board = JSON.parse(readFileSync(new URL('board.json', HERE), 'utf8')).coins.map((c) => c.mint), big = []; for (let i = 0; i < board.length; i += 40) big.push(...await search(board.slice(i, i + 40).join(',')));
  const sol = (await get('https://lite-api.jup.ag/price/v3?ids=' + SOL))[SOL].usdPrice, all = new Map(), rows = [];
  for (const t of board.map((id) => big.find((x) => x.id === id)).filter(Boolean)) {
    const lists = []; for (const q of new Set([t.symbol, t.name].filter(Boolean))) lists.push(...await search(q));
    const same = namesakes(lists, t).filter((x) => !board.includes(x.id)); for (const x of same) all.set(x.id, x);
    rows.push({ id: t.id, symbol: t.symbol, name: t.name, others: same.map((x) => x.id), before: same.filter((x) => x.createdAt && t.createdAt && x.createdAt < t.createdAt).length }); process.stdout.write(t.symbol + ' ' + same.length + '  ');
  }
  /* first the pools jupiter knows about, straight off the chain, all together. then dexscreener for whatever's left, one at a time */
  const every = [...all.values(), ...big], onCurve = (t) => t.launchpad === 'pump.fun' && !t.graduatedPool, at = (t) => [...new Set([t.graduatedPool, t.firstPool?.id])].filter((p) => p && p !== t.id), money = {};
  async function chain(list) {
    const jobs = []; for (const t of list) { for (const a of at(t)) jobs.push({ id: t.id, a }); if (onCurve(t)) jobs.push({ id: t.id, a: await curveOf(t.id), curve: true }); }
    const pools = await read(jobs.map((j) => j.a)), sides = jobs.map((j, i) => (!pools[i] ? undefined : j.curve ? curveHas(pools[i].data[0]) : vaultsOf(pools[i].owner, pools[i].data[0]))), keys = sides.flatMap((s) => (Array.isArray(s) ? s : [])), held = await read(keys, { dataSlice: { offset: 0, length: 72 } }), got = new Map(keys.map((k, i) => [k, held[i] && holds(held[i].data[0])]));
    for (const t of list) { const m = addUp(t.id, jobs.flatMap((j, i) => (j.id !== t.id || sides[i] === undefined ? [] : [Array.isArray(sides[i]) ? sides[i].map((k) => got.get(k)) : sides[i]]))); if (m) money[t.id] = m.sol * sol + m.usd; }
  }
  const quiet = every.filter((t) => !board.includes(t.id) && (onCurve(t) || (t.liquidity || 0) < 50)), rest = every.filter((t) => !quiet.includes(t)); await chain(quiet);
  for (const t of rest) { const m = moneyIn(await get('https://api.dexscreener.com/token-pairs/v1/solana/' + t.id), t.id); await wait(230); if (m.blind || (!m.sure && !m.curve)) continue; const there = m.curve && (await read([m.curve]))[0], c = there ? addUp(t.id, [curveHas(there.data[0])]) : { sol: 0, usd: 0 }; if (c) money[t.id] = (m.sol + c.sol) * sol + m.usd + c.usd; }
  await chain(rest.filter((t) => !(t.id in money) && at(t).length));
  const cents = (n) => Math.round(n * 100) / 100, sum = (ids) => cents(ids.reduce((n, id) => n + (money[id] || 0), 0));
  const known = [...all.keys()].filter((id) => id in money).map((id) => money[id]);
  mkdirSync(new URL('names/', HERE), { recursive: true });
  writeFileSync(FILE, JSON.stringify({ about: 'How many other Solana coins use the name or ticker of each of the biggest coins that started on pump.fun, and how much money is in them. Counted by officenoun.xyz. Every count of coins is "at least", because the search we use stops at twenty per question. Money is the SOL, dollars and PUMP in the pools of a coin.', counted: new Date().toISOString(), sol, big: rows.length, others: all.size, counted_money_in: known.length, nothing: known.filter((n) => n < 0.005).length, under_5: known.filter((n) => n < 5).length, over_1000: known.filter((n) => n >= 1000).length, names_used_before: rows.filter((r) => r.before).length, windows: [...all.values()].filter((t) => t.id in money).sort((a, b) => (a.id < b.id ? -1 : 1)).map((t) => [t.id, RUDE.test(t.symbol + ' ' + t.name) ? '' : t.symbol, cents(money[t.id])]), coins: rows.map((r) => ({ id: r.id, symbol: r.symbol, name: r.name, money: r.id in money ? Math.round(money[r.id]) : null, others: r.others.length, others_counted: r.others.filter((id) => id in money).length, others_under_5: r.others.filter((id) => money[id] < 5).length, others_money: sum(r.others), before: r.before })) }, null, 1) + '\n');
  const d = JSON.parse(readFileSync(FILE, 'utf8')); console.log(`\n${d.others} others, ${d.counted_money_in} counted, ${d.nothing} with nothing, ${d.under_5} under $5, ${d.over_1000} with $1,000 or more, ${d.names_used_before} names used before`);
}

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), many = (n) => n.toLocaleString('en-US'), dollars = (n) => (n === null ? '—' : n < 0.5 ? '$0' : n < 1000 ? '$' + Math.round(n) : brief(n));
export function page(d) {
  const day = new Date(d.counted).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Los_Angeles' }), url = 'https://officenoun.xyz/market/floor/names/';
  const title = `How many coins use a famous coin's name? We counted ${many(d.others)}`, words = `At least ${many(d.others)} other Solana coins use the name of one of the ${d.big} biggest coins that started on pump.fun. Of the ${many(d.counted_money_in)} we could count, ${many(d.under_5)} have less than $5 in them.`;
  const rows = [...d.coins].sort((a, b) => b.others - a.others || (b.money || 0) - (a.money || 0)), missing = d.others - d.counted_money_in;
  const data = { '@context': 'https://schema.org', '@type': 'Dataset', name: title, description: words + ' ' + d.about, url, dateModified: d.counted, license: 'https://creativecommons.org/publicdomain/zero/1.0/', isAccessibleForFree: true, creator: { '@type': 'Organization', name: 'Office Noun', url: 'https://officenoun.xyz/' }, distribution: { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: url + 'names.json' }, image: url + 'tower.jpg' };
  return `<!doctype html>
<html lang="en" data-day="${day}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)} · Office Noun</title>
<meta name="description" content="${esc(words)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(words)}"><meta property="og:image" content="${url}card.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${url}card.jpg">
<meta name="theme-color" content="#10241f"><link rel="icon" href="/noun.svg">
<link rel="stylesheet" href="/market/floor/floor.css">
<style>.names{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:64px;align-items:center;padding:20px 0 64px}.names h1{font-size:clamp(48px,6.2vw,92px)}.yard{position:relative;border-radius:6px;overflow:hidden;background:#0d1738}.yard canvas{display:block;width:100%;aspect-ratio:4/5;cursor:pointer;touch-action:manipulation}.yard canvas:focus-visible{outline-offset:-6px}.yard .noun{position:absolute;left:2.2%;bottom:5.4%;width:9.4%;image-rendering:pixelated;pointer-events:none}.yard noscript img{position:absolute;inset:0}#mark{position:absolute;border:2px solid #fff;border-radius:3px;box-shadow:0 0 0 2px #10241f;pointer-events:none}#tell b{color:var(--cream)}#tell a{color:var(--sun)}figcaption{min-height:4.4em}.do{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:40px;margin:0 0 72px}.do h2{font-size:27px;margin:0 0 8px;letter-spacing:-.01em}.do p{margin:0;color:var(--soft)}.do a{color:var(--cream)}.how p{max-width:44em;margin:0 0 14px}section{margin-bottom:64px}@media(max-width:700px){.list{table-layout:fixed;width:100%;min-width:0}.list th{white-space:normal;vertical-align:bottom;line-height:1.2}.list th:first-child{width:34%}.list td:first-child{overflow-wrap:anywhere}}@media(max-width:860px){.names{grid-template-columns:1fr;gap:32px}.do{grid-template-columns:1fr;gap:26px}}
.draw{margin:0;overflow:hidden;color:#fff6e0;position:relative;width:1600px;height:2000px}.draw canvas{position:absolute;inset:0}.draw .t{position:absolute;left:78px;top:86px;width:500px}.draw h1{font-size:150px;line-height:.9;letter-spacing:-.02em;margin:0}.draw h2{font-size:62px;line-height:1.06;letter-spacing:0;margin:16px 0 0}.draw .p{font-size:46px;line-height:1.18;margin:44px 0 0;color:#ffdc94}.draw .q{font-size:46px;line-height:1.18;margin:40px 0 0}.draw .y{color:#ffce5c}.draw .noun{position:absolute;left:150px;bottom:114px;width:231px;image-rendering:pixelated;filter:drop-shadow(-16px 10px 14px rgba(0,0,0,.5))}.draw .sig,.draw .when{position:absolute;bottom:44px;left:78px;font-size:33px;color:#c9bfd6}.draw .when{left:auto;right:78px}.draw.card{width:1200px;height:630px}.card .t{left:48px;top:44px;width:390px}.card h1{font-size:104px}.card h2{font-size:40px;margin:8px 0 0}.card .p{font-size:27px;margin:18px 0 0}.card .q{font-size:27px;margin:16px 0 0}.card .noun{left:300px;bottom:30px;width:105px}.card .sig,.card .when{bottom:13px;left:48px;font-size:20px}.card .when{left:auto;right:44px}</style>
<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header class="bar"><a href="/">Office Noun</a><nav><a href="/market/floor/">The trading floor</a></nav></header>
<main>
  <div class="names">
    <div>
      <h1>Who else is using that name?</h1>
      <p class="lead">At least <b>${many(d.others)}</b> other coins use the name of one of the ${d.big} biggest coins that started on pump.fun.</p>
      <p class="lead">Of the ${many(d.counted_money_in)} we could count, <b>${many(d.under_5)} have less than $5 in them.</b> ${many(d.nothing)} have nothing at all.</p>
      <p class="small">Counted on Solana on ${day}.</p>
    </div>
    <figure>
      <div class="yard"><canvas id="tower" width="800" height="1000" tabindex="0" role="img" aria-label="An office tower at night with ${many(d.counted_money_in)} windows, one for each coin using a famous coin’s name. The light is on in the ${many(d.counted_money_in - d.under_5)} that have $5 or more in them. The other ${many(d.under_5)} are dark. A Noun with a calculator for a head stands outside."></canvas><i id="mark" hidden></i><img class="noun" src="noun.png" alt="" width="21" height="27"><noscript><img src="tower.jpg" alt="" width="1600" height="2000"></noscript></div>
      <figcaption>Every window is one of those coins. The light’s on if there’s $5 or more in it. <span id="tell" aria-live="polite">Tap one to see which it is.</span></figcaption>
    </figure>
  </div>
  <div class="do">
    <div><h2>Check the whole address</h2><p>Anybody can copy a name and a picture in a minute. With a little more work, they can match the last few characters of an address too.</p></div>
    <div><h2>Look at the money</h2><p>Paste an address or a name on <a href="/market/floor/">the trading floor</a>. It says how many others use the name, and which one has the money. It’s free, and there’s nothing to sign in to.</p></div>
    <div><h2>See them side by side</h2><p>Here’s everybody using the name <a href="/market/floor/#all/moodeng">Moo Deng</a>, with the money in each one.</p></div>
  </div>
  <section>
    <h2>Coin by coin</h2>
    <p class="soft">Tap a number to see them all as they are right now.</p>
    <div class="scroll"><table class="list"><thead><tr><th scope="col">Coin</th><th scope="col" class="n">Others with the name</th><th scope="col" class="n">Money in this one</th><th scope="col" class="n">In all the others</th></tr></thead><tbody>
${rows.map((r) => `<tr><td><a href="/market/floor/#${r.id}">${esc(r.symbol)}</a></td><td class="n">${r.others ? `<a href="/market/floor/#all/${encodeURIComponent(r.symbol)}">${r.others}</a>` : '0'}</td><td class="n">${dollars(r.money)}</td><td class="n">${r.others_counted ? dollars(r.others_money) : '—'}</td></tr>`).join('\n')}
    </tbody></table></div>
  </section>
  <section class="how">
    <h2>They aren’t all copies</h2>
    <p>Some came first. ${d.names_used_before} of these ${d.big} names had been used by another coin before the big one was made.</p>
    <p>And some are a different thing with the same few letters. Backpack’s BP, for one, has more in it than the BP that started on pump.fun. A shared name doesn’t mean anybody did anything wrong. It means the name can’t tell you which one you’re looking at.</p>
  </section>
  <section class="how">
    <h2>How we counted</h2>
    <p>We took the ${d.big} coins on our big board and asked Jupiter’s search who else uses the same name or the same ticker, whatever the capitals, spaces and signs. It answers with twenty at most for each question, so every count here is “at least”.</p>
    <p>The money is the SOL, dollars and PUMP in a coin’s pools. We read it off the chain, or from DexScreener’s list of pools for coins with more in them. We couldn’t count ${many(missing)} of them, mostly because they’re only traded against some other coin.</p>
    <p>All the numbers are in <a href="names.json">names.json</a>, free for anything. <a href="https://github.com/mhoydich/officenoun/blob/main/scripts/names.mjs">The code</a> is public too, so you can check us.</p>
  </section>
</main>
<footer><p>Nothing here is advice. We made a coin called Office Noun and we hold some. It’s too small for this list, and <a href="/market/floor/#all/officenoun">at least 20 others use its name</a>.</p></footer>
<script type="application/json" id="coins">${JSON.stringify(d.windows).replace(/</g, '\\u003c')}</script>
<script type="module" src="tower.js"></script>
</body>
</html>
`;
}
if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) {
  if (process.argv.includes('--count')) await count();
  writeFileSync(new URL('names/index.html', HERE), page(JSON.parse(readFileSync(FILE, 'utf8'))));
}
