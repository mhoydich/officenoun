import { USDC, OURS, POOL, OFFICE, isKey, ends, money, price, brief, count, percent, change, facts, trade, note, since } from './numbers.js';
const JUP = 'https://lite-api.jup.ag', RPC = 'https://solana-rpc.publicnode.com';
const WORDS = JSON.parse(document.getElementById('words').textContent), LANG = WORDS.lang;
/* in a right-to-left line, a number keeps its dollar sign on the left */
const whole = (x) => (LANG === 'ar' && x !== '' ? '\u2066' + x + '\u2069' : x);
const say = (key, v = {}) => WORDS[key].replace(/\{(\w+)\}/g, (_, k) => whole(v[k] ?? ''));
const $ = (s, on = document) => on.querySelector(s), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
/* everything that comes from outside goes on the page as text, never as markup */
function el(tag, props = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'on') e.addEventListener('click', v); else e.setAttribute(k, v); } e.append(...kids.flat().filter((x) => x != null && x !== false)); return e; }
const icon = (src, size) => { const i = el('img', { src: /^https:\/\//.test(src || '') ? src : '/market/floor/coin.svg', alt: '', width: size, height: size, loading: 'lazy', referrerpolicy: 'no-referrer' }); i.addEventListener('error', () => { i.src = '/market/floor/coin.svg'; }, { once: true }); return i; };
/* anybody can name a coin anything. some of it isn't going on our page */
const RUDE = /n[i1!]gg|f[a@]gg?[o0]t|k[i1]ke|ch[i1]nk|sp[i1]c\b|tr[a@]nn|h[i1]tler|r[a@]pe|cunt|ped[o0]/i;
const clean = (f) => (RUDE.test(f.name + ' ' + f.symbol) ? { ...f, name: say('no_name'), symbol: ends(f.id) } : f);

async function get(url, tries = 3) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(12000) }); if (r.ok) return await r.json(); if (r.status !== 429 && r.status < 500) { const e = new Error('said ' + r.status); e.final = true; throw e; } throw new Error('said ' + r.status); }
    catch (e) { if (e.final || i >= tries - 1) throw e; await wait(900 * (i + 1)); }
  }
}
const gap = /^(zh|ja)/.test(LANG) ? '' : ' ';
let calls = 0;
async function rpc(method, params, tries = 5) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++calls, method, params }), signal: AbortSignal.timeout(9000) });
      const j = await r.json(); if (!r.ok || j.error) throw new Error('busy'); return j.result;
    } catch (e) { if (i >= tries - 1) throw e; await wait(500 * (i + 1)); }
  }
}
const coins = (ids) => get(JUP + '/tokens/v2/search?query=' + ids.map(encodeURIComponent).join(','));
/* what somebody holding this many dollars of it, on paper, would get for it this second */
async function selling(f, dollars) {
  const amount = Math.floor((dollars / f.price) * 10 ** f.decimals); if (!(amount > 0) || !Number.isSafeInteger(amount)) return null;
  try { const j = await get(JUP + '/swap/v1/quote?inputMint=' + f.id + '&outputMint=' + USDC + '&amount=' + amount + '&slippageBps=100', 2); return Number(j.outAmount) / 1e6; } catch { return null; }
}

const box = $('#answer'), q = $('#q'); let asked = 0;
const fact = (dt, dd, sub) => el('div', {}, el('dt', {}, dt), el('dd', {}, dd, sub && el('span', { class: 'sub' }, sub)));
function open(...kids) { box.replaceChildren(...kids); box.hidden = false; }
const failed = (text) => open(el('p', { style: 'margin:0' }, text));

async function look(text, move = true) {
  text = text.trim().replace(/^.*\/(?:coin|token|tokens|solana|account|address)\/([1-9A-HJ-NP-Za-km-z]{32,44}).*$/, '$1').replace(/^\$/, ''); if (!text) return q.focus();
  const mine = ++asked, still = () => mine === asked; open(el('p', { style: 'margin:0' }, say('looking'))); if (move) box.scrollIntoView({ block: 'start' });
  try {
    if (isKey(text)) {
      const found = (await coins([text])).find((t) => t.id === text); if (!still()) return;
      if (found) { history.replaceState(null, '', '#' + text); return coin(clean(facts(found)), still); }
      if (location.hash) history.replaceState(null, '', location.pathname); return wallet(text, still);
    }
    const list = await get(JUP + '/tokens/v2/search?query=' + encodeURIComponent(text)); if (!still()) return;
    if (!list.length) return failed(say('nobody'));
    if (location.hash) history.replaceState(null, '', location.pathname); return which(text, list.map(facts));
  } catch { if (still()) failed(say('slow')); }
}
function which(text, list) {
  const by = list.filter((f) => clean(f) === f).sort((a, b) => (b.inside || 0) - (a.inside || 0)), top = by.filter((f, i) => i === 0 || f.checked || f.inside > Math.max(1000, by[0].inside * 0.002)).slice(0, 5); if (!top.length) return failed(say('nobody'));
  open(el('h2', {}, say(top.length === 1 ? 'this_one' : 'which')), el('p', { class: 'soft', style: 'margin-bottom:20px' }, say(top.length === 1 ? 'this_one_note' : 'which_note')),
    el('div', { class: 'pick' }, top.map((f) => el('button', { type: 'button', on: () => look(f.id) }, icon(f.icon, 44), el('span', {}, el('b', {}, f.name + ' · ' + f.symbol), ends(f.id) + (f.checked ? ' · ' + say('verified') : '')), el('span', { class: 'has' }, say('has', { money: money(f.inside) }))))));
}

function coin(f, still) {
  const gets = [100, 1000, 5000].map((d) => ({ d, cell: el('td', { class: 'n' }, '…'), lost: el('td', { class: 'n' }, '') }));
  const flags = el('li', {}, say('rug_asking'));
  const share = el('button', { type: 'button', on: async () => { try { await navigator.clipboard.writeText(location.href); share.textContent = say('copied'); } catch { share.textContent = location.href; } } }, say('copy'));
  open(
    el('div', { class: 'who' }, icon(f.icon, 68), el('div', {}, el('h2', {}, f.name), el('p', {}, f.symbol + ' · ' + f.id))),
    el('dl', { class: 'facts four' },
      fact(say('paper'), money(f.cap), say('paper_note', { price: price(f.price), change: change(f.day) })),
      fact(say('inside'), money(f.inside), !Number.isFinite(f.part) ? say('inside_unknown') : f.part < 0.0005 ? say('inside_none') : say('inside_note', { percent: percent(f.part) })),
      fact(say('traded'), money(f.traded), !(f.inside > 0 && f.traded > 0) ? say('quiet') : f.times >= 1.05 ? say('traded_times', { n: f.times >= 10 ? count(f.times) : f.times.toFixed(1), buys: count(f.buys), sells: count(f.sells) }) : say('traded_part', { percent: percent(f.times), buys: count(f.buys), sells: count(f.sells) })),
      fact(say('nobots'), f.traded >= 100 ? percent(f.realShare) : '—', f.traded >= 100 ? say('nobots_note', { money: money(f.real), n: count(f.traders) }) : say('nobots_none'))),
    el('div', { class: 'pair' },
      el('div', {}, el('h3', {}, say('sold')), el('div', { class: 'scroll', style: 'margin-top:0' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, say('worth')), el('th', { scope: 'col', class: 'n' }, say('get')), el('th', { scope: 'col', class: 'n' }, say('gone')))), el('tbody', {}, gets.map((g) => el('tr', {}, el('td', {}, '$' + g.d.toLocaleString('en-US')), g.cell, g.lost)))))),
      el('div', {}, el('h3', {}, say('touch')), el('ul', { class: 'plain' },
        el('li', { class: f.more ? 'warn' : null }, say(f.more === null ? 'more_unknown' : f.more ? 'more_yes' : 'more_no')),
        el('li', { class: f.freeze ? 'warn' : null }, say(f.freeze === null ? 'freeze_unknown' : f.freeze ? 'freeze_yes' : 'freeze_no')),
        Number.isFinite(f.top) && el('li', {}, say('top', { percent: percent(f.top / 100) }) + gap + (f.holders ? say('holders', { n: count(f.holders) }) : '')),
        Number.isFinite(f.made) && el('li', {}, f.made <= 1 ? say('made_one') : say('made_many', { n: count(f.made) })),
        flags,
        f.maker === OFFICE && el('li', {}, say(f.id === OURS ? 'ours' : 'ours_too'))))),
    el('div', { class: 'act' }, keeper(f), share, el('a', { href: 'https://dexscreener.com/solana/' + f.id, target: '_blank', rel: 'noopener' }, say('chart')), el('a', { href: 'https://rugcheck.xyz/tokens/' + f.id, target: '_blank', rel: 'noopener' }, say('report'))));
  (async () => { for (const g of gets) { const got = await selling(f, g.d); if (!still()) return; g.cell.textContent = got === null ? say('no_way_out') : money(got); g.lost.textContent = got === null ? '' : percent(Math.max(0, 1 - got / g.d)); if (got !== null && got < g.d * 0.8) g.lost.className = 'n warn'; } })();
  get('https://api.rugcheck.xyz/v1/tokens/' + f.id + '/report/summary', 2).then((j) => { if (!still()) return; const r = (j.risks || []).map((x) => x.name); flags.textContent = r.length ? say('rug_marks', { list: r.join(', ') }) : say('rug_none'); if (r.length) flags.className = 'warn'; }).catch(() => { if (still()) flags.textContent = say('rug_down'); });
}

async function wallet(key, still) {
  open(el('p', { style: 'margin:0' }, say('adding')));
  let have; try { have = await get(JUP + '/ultra/v1/holdings/' + key); } catch { if (still()) failed(say('not_found')); return; } if (!still()) return;
  const WSOL = 'So11111111111111111111111111111111111111112', wrapped = (have.tokens?.[WSOL] || []).reduce((n, x) => n + (x.uiAmount || 0), 0), lone = (have.uiAmount || 0) + wrapped;
  const sums = Object.entries(have.tokens || {}).filter(([id]) => id !== WSOL).map(([id, a]) => ({ id, n: a.reduce((s, x) => s + (x.uiAmount || 0), 0), raw: a.reduce((s, x) => s + BigInt(x.amount || 0), 0n) })).filter((x) => x.n > 0);
  if (!sums.length && !(lone > 0)) return failed(say('empty'));
  const px = {}; const ids = [WSOL, ...sums.map((s) => s.id)].slice(0, 400);
  for (let i = 0; i < ids.length; i += 50) { try { Object.assign(px, await get(JUP + '/price/v3?ids=' + ids.slice(i, i + 50).join(','))); } catch { /* those go down as no price */ } if (!still()) return; }
  const sol = lone * (px[WSOL]?.usdPrice || 0), rows = sums.map((s) => ({ ...s, paper: s.n * (px[s.id]?.usdPrice || 0) })).sort((a, b) => b.paper - a.paper), top = rows.filter((r) => r.paper >= 0.5).slice(0, 20), rest = rows.length - top.length;
  const names = {}; if (top.length) try { for (const t of await coins(top.map((r) => r.id))) names[t.id] = t; } catch { /* the address will do */ } if (!still()) return;
  const paper = sol + top.reduce((s, r) => s + r.paper, 0), dd = el('dd', {}, '…'), gone = el('span', { class: 'sub' }, say('each')); let got = sol;
  const cells = top.map((r) => { const t = names[r.id]; r.cell = el('td', { class: 'n' }, '…'); r.lost = el('td', { class: 'n' }, ''); return el('tr', {}, el('td', {}, el('button', { type: 'button', style: 'background:none;border:0;color:inherit;padding:0;text-align:left;text-decoration:underline;text-underline-offset:.18em', on: () => look(r.id) }, t && !RUDE.test(t.symbol + ' ' + t.name) ? t.symbol : ends(r.id))), el('td', { class: 'n' }, money(r.paper)), r.cell, r.lost); });
  open(el('h2', {}, say('really')), el('p', { class: 'soft', style: 'margin-bottom:26px;overflow-wrap:anywhere' }, key),
    el('dl', { class: 'facts', style: 'grid-template-columns:repeat(2,minmax(0,1fr))' }, fact(say('paper'), money(paper), say('apps_say')), el('div', {}, el('dt', {}, say('get')), el('dd', {}, dd.firstChild, gone))),
    el('div', { class: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, say('coin')), el('th', { scope: 'col', class: 'n' }, say('paper')), el('th', { scope: 'col', class: 'n' }, say('get_short')), el('th', { scope: 'col', class: 'n' }, say('gone')))), el('tbody', {}, sol > 0.005 && el('tr', {}, el('td', {}, 'SOL'), el('td', { class: 'n' }, money(sol)), el('td', { class: 'n' }, money(sol)), el('td', { class: 'n' }, '0%')), cells))),
    rest > 0 && el('p', { class: 'small' }, say('rest', { n: count(rest) })));
  const total = gone.previousSibling;
  for (const r of top) {
    let out = null; if (r.id === USDC) out = r.n; else if (r.raw <= BigInt(Number.MAX_SAFE_INTEGER) * 1000n) try { const j = await get(JUP + '/swap/v1/quote?inputMint=' + r.id + '&outputMint=' + USDC + '&amount=' + r.raw + '&slippageBps=100', 2); out = Number(j.outAmount) / 1e6; } catch { out = null; }
    if (!still()) return; got += out || 0; total.textContent = money(got); r.cell.textContent = out === null ? say('nothing') : money(out); r.lost.textContent = percent(Math.max(0, 1 - (out || 0) / r.paper)); if ((out || 0) < r.paper * 0.8) r.lost.className = 'n warn'; await wait(120);
  }
  total.textContent = money(got); const lost = paper > 0 ? Math.max(0, 1 - got / paper) : 0; gone.textContent = lost < 0.005 ? say('all_little') : say('all_lost', { percent: percent(lost) });
}

/* your list. what you keep and what it was like that day stay in this browser */
const KEEP = 'floor/mine', MOST = 40, newest = new Map(); let mine = [];
const recall = () => { try { mine = JSON.parse(localStorage.getItem(KEEP) || '[]').filter((m) => isKey(m?.id) && m.at > 0).slice(0, MOST); } catch { mine = []; } };
const store = () => { try { localStorage.setItem(KEEP, JSON.stringify(mine)); } catch { /* it lasts till the page is closed */ } };
const on = (id) => mine.some((m) => m.id === id), off = (id) => { mine = mine.filter((m) => m.id !== id); store(); drawMine(); };
function keeper(f) {
  const b = el('button', { type: 'button', on: () => { if (on(f.id)) off(f.id); else { mine = [note(f, Math.round(Date.now() / 1000)), ...mine].slice(0, MOST); newest.set(f.id, f); store(); drawMine(); } show(); } }), show = () => { b.textContent = say(on(f.id) ? 'kept' : 'keep'); b.setAttribute('aria-pressed', on(f.id)); };
  show(); return b;
}
function drawMine() {
  $('#mine').hidden = !mine.length;
  $('#list tbody').replaceChildren(...mine.map((m) => {
    const f = newest.get(m.id), d = since(m, f), name = RUDE.test(m.symbol) ? ends(m.id) : m.symbol, sub = (text, how) => el('span', { class: 'then' + (how ? ' ' + how : '') }, text);
    return el('tr', {}, el('td', {}, el('button', { type: 'button', on: () => look(m.id) }, icon(f?.icon, 30), el('span', {}, name))),
      el('td', { class: 'n', 'data-t': say('price') }, f ? price(f.price) : '…', sub(f ? '\u200e' + change(d.price) : '', d.price > 0 ? 'in' : d.price < 0 ? 'out' : '')),
      el('td', { class: 'n', 'data-t': say('inside') }, f ? brief(f.inside) : '…', sub(say('was', { x: brief(m.inside) }), d.inside < -20 ? 'warn' : '')),
      el('td', { class: 'n', 'data-t': say('nobots') }, f ? (f.traded >= 100 ? percent(f.realShare) : '—') : '…', sub(m.realShare === null ? '' : say('was', { x: percent(m.realShare) }))),
      el('td', { title: new Date(m.at * 1000).toLocaleString(LANG) }, ago(m.at)),
      el('td', {}, el('button', { type: 'button', class: 'drop', 'aria-label': say('off', { name }), title: say('off', { name }), on: () => off(m.id) }, '×')));
  }));
}
async function watch() { if (!mine.length) return; try { for (const f of (await coins(mine.map((m) => m.id))).map(facts)) newest.set(f.id, f); } catch { /* the next minute will do */ } drawMine(); }

$('#ask').addEventListener('submit', (e) => { e.preventDefault(); look(q.value); });
for (const b of document.querySelectorAll('[data-look]')) b.addEventListener('click', () => look(b.dataset.look));

/* our own pool, trade by trade */
const seen = new Map(); let solPrice = 0;
const clock = new Intl.RelativeTimeFormat(LANG === 'fil' ? ['fil', 'en'] : LANG, { style: 'short', numeric: 'always' });
const ago = (t) => { const s = Math.max(0, Math.round(Date.now() / 1000 - t)); return s < 60 ? clock.format(-s, 'second') : s < 3600 ? clock.format(-Math.round(s / 60), 'minute') : s < 86400 ? clock.format(-Math.round(s / 3600), 'hour') : clock.format(-Math.round(s / 86400), 'day'); };
function drawTape() {
  const list = [...seen.values()].filter(Boolean).sort((a, b) => b.at - a.at).slice(0, 14); if (!list.length) return; const same = {}; for (const t of list) same[t.at] = (same[t.at] || 0) + 1;
  $('#tape tbody').replaceChildren(...list.map((t) => el('tr', {}, el('td', { title: new Date(t.at * 1000).toLocaleString('en-US') }, ago(t.at)), el('td', { class: t.in ? 'in' : 'out' }, say(t.in ? 'bought' : 'sold_one')), el('td', { class: 'n' }, solPrice ? money(t.sol * solPrice) : t.sol.toFixed(3) + ' SOL'), el('td', { class: 'n' }, change(t.moved)), el('td', {}, el('a', { href: 'https://solscan.io/tx/' + t.id, target: '_blank', rel: 'noopener' }, ends(t.who || '')), t.who === OFFICE ? ' (' + say('us') + ')' : same[t.at] > 2 ? ' (' + say('bundle', { n: same[t.at] }) + ')' : ''))));
}
async function tape() {
  let sigs; try { sigs = await rpc('getSignaturesForAddress', [POOL, { limit: 20, commitment: 'confirmed' }]); } catch { if (!seen.size) $('#tape tbody').replaceChildren(el('tr', {}, el('td', { colspan: 5, class: 'soft' }, say('busy')))); return; }
  const fresh = sigs.filter((s) => !s.err && !seen.has(s.signature));
  for (let i = 0; i < fresh.length; i += 2) { await Promise.all(fresh.slice(i, i + 2).map(async (s) => { try { const tx = await rpc('getTransaction', [s.signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'confirmed' }], 3); if (tx) { const t = trade(tx); seen.set(s.signature, t && { ...t, id: s.signature }); } } catch { /* next time round */ } })); drawTape(); await wait(220); }
  drawTape();
}

/* the big board, and the four numbers over our own tape */
let list = [], names = [], by = 'inside', every = false; const FEW = 15;
function drawBoard() {
  const rows = [...list].sort((a, b) => (by === 'realShare' ? (b.traded >= 2000 ? b.realShare : -1) - (a.traded >= 2000 ? a.realShare : -1) : (b[by] || 0) - (a[by] || 0)));
  $('#all').hidden = every || rows.length <= FEW; $('#all').textContent = say('all', { n: rows.length });
  $('#board tbody').replaceChildren(...(every ? rows : rows.slice(0, FEW)).map((f) => el('tr', {}, el('td', {}, el('button', { type: 'button', on: () => look(f.id) }, icon(f.icon, 30), el('span', {}, f.symbol))), el('td', { class: 'n' }, brief(f.cap)), el('td', { class: 'n' }, brief(f.inside)), el('td', { class: 'n' }, brief(f.traded)), el('td', { class: 'n' }, f.traded >= 2000 ? percent(f.realShare) : '—'))));
  const sum = (k) => list.reduce((s, f) => s + (f[k] || 0), 0); $('#boardnote').textContent = say('total', { n: list.length, paper: money(sum('cap')), inside: money(sum('inside')), traded: money(sum('traded')), percent: percent(sum('real') / sum('traded')) });
}
async function board() {
  try {
    if (!names.length) names = (await get('/market/floor/board.json')).coins.map((c) => c.mint);
    const all = (await coins([OURS, 'So11111111111111111111111111111111111111112', ...names])).map(facts), ours = all.find((f) => f.id === OURS), sol = all.find((f) => f.id.startsWith('So1111')); if (sol?.price) solPrice = sol.price;
    list = all.filter((f) => names.includes(f.id)); if (list.length) drawBoard(); drawTape();
    if (ours) { const c = [price(ours.price), money(ours.inside), money(ours.traded), count(ours.holders)], sub = [say('price_note', { change: change(ours.day) }), say('pool_note', { money: money(ours.cap) }), say('day_note', { percent: percent(ours.realShare) }), say('holding_note', { n: count(ours.traders) })]; document.querySelectorAll('#now dd').forEach((dd, i) => dd.replaceChildren(c[i], el('span', { class: 'sub' }, sub[i]))); }
  } catch { if (!list.length) $('#board tbody').replaceChildren(el('tr', {}, el('td', { colspan: 5, class: 'soft' }, say('board_down')))); }
}
for (const b of document.querySelectorAll('[data-sort]')) b.addEventListener('click', () => { by = b.dataset.sort; for (const x of document.querySelectorAll('[data-sort]')) x.setAttribute('aria-pressed', x === b); if (list.length) drawBoard(); });

$('#all').addEventListener('click', () => { every = true; drawBoard(); $('#board tbody tr:nth-child(' + (FEW + 1) + ') button')?.focus(); });

const here = () => document.visibilityState === 'visible';
/* where the coin isn't offered, the page asks for nothing */
if (!document.documentElement.classList.contains('away')) {
  const from = decodeURIComponent(location.hash.slice(1)); if (from) look(from, false);
  addEventListener('hashchange', () => { const h = decodeURIComponent(location.hash.slice(1)); if (isKey(h)) look(h); });
  recall(); drawMine(); board().then(() => { watch(); tape(); }); setInterval(() => here() && board().then(watch), 60000);
  addEventListener('storage', (e) => { if (e.key === KEEP) { recall(); watch(); } }); setInterval(() => here() && tape(), 12000); setInterval(() => here() && drawTape(), 5000);
}
