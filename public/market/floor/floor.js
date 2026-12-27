import { USDC, OURS, POOL, OFFICE, isKey, ends, money, price, brief, count, percent, change, facts, trade } from './numbers.js';
const JUP = 'https://lite-api.jup.ag', RPC = 'https://solana-rpc.publicnode.com';
const $ = (s, on = document) => on.querySelector(s), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
/* everything that comes from outside goes on the page as text, never as markup */
function el(tag, props = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'on') e.addEventListener('click', v); else e.setAttribute(k, v); } e.append(...kids.flat().filter((x) => x != null && x !== false)); return e; }
const icon = (src, size) => { const i = el('img', { src: /^https:\/\//.test(src || '') ? src : 'coin.svg', alt: '', width: size, height: size, loading: 'lazy', referrerpolicy: 'no-referrer' }); i.addEventListener('error', () => { i.src = 'coin.svg'; }, { once: true }); return i; };
/* anybody can name a coin anything. some of it isn't going on our page */
const RUDE = /n[i1!]gg|f[a@]gg?[o0]t|k[i1]ke|ch[i1]nk|sp[i1]c\b|tr[a@]nn|h[i1]tler|r[a@]pe|cunt|ped[o0]/i;
const clean = (f) => (RUDE.test(f.name + ' ' + f.symbol) ? { ...f, name: 'A coin we won’t name', symbol: ends(f.id) } : f);

async function get(url, tries = 3) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(12000) }); if (r.ok) return await r.json(); if (r.status !== 429 && r.status < 500) { const e = new Error('said ' + r.status); e.final = true; throw e; } throw new Error('said ' + r.status); }
    catch (e) { if (e.final || i >= tries - 1) throw e; await wait(900 * (i + 1)); }
  }
}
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
  const mine = ++asked, still = () => mine === asked; open(el('p', { style: 'margin:0' }, 'Looking…')); if (move) box.scrollIntoView({ block: 'start' });
  try {
    if (isKey(text)) {
      const found = (await coins([text])).find((t) => t.id === text); if (!still()) return;
      if (found) { history.replaceState(null, '', '#' + text); return coin(clean(facts(found)), still); }
      if (location.hash) history.replaceState(null, '', location.pathname); return wallet(text, still);
    }
    const list = await get(JUP + '/tokens/v2/search?query=' + encodeURIComponent(text)); if (!still()) return;
    if (!list.length) return failed('Nothing on Solana goes by that name. Try pasting the address.');
    if (location.hash) history.replaceState(null, '', location.pathname); return which(text, list.map(facts));
  } catch { if (still()) failed('Jupiter didn’t answer. Give it a few seconds and try again.'); }
}
function which(text, list) {
  const by = list.filter((f) => clean(f) === f).sort((a, b) => (b.inside || 0) - (a.inside || 0)), top = by.filter((f, i) => i === 0 || f.checked || f.inside > Math.max(1000, by[0].inside * 0.002)).slice(0, 5); if (!top.length) return failed('Nothing on Solana goes by that name. Try pasting the address.');
  open(el('h2', {}, top.length === 1 ? 'Is it this one?' : 'Which one?'), el('p', { class: 'soft', style: 'margin-bottom:20px' }, top.length === 1 ? 'Anybody can copy a name, so check the address.' : 'Anybody can copy a name. The one with the most money in it is first.'),
    el('div', { class: 'pick' }, top.map((f) => el('button', { type: 'button', on: () => look(f.id) }, icon(f.icon, 44), el('span', {}, el('b', {}, f.name + ' · ' + f.symbol), ends(f.id) + (f.checked ? ' · verified by Jupiter' : '')), el('span', { class: 'has' }, money(f.inside) + ' in it')))));
}

function coin(f, still) {
  const gets = [100, 1000, 5000].map((d) => ({ d, cell: el('td', { class: 'n' }, '…'), lost: el('td', { class: 'n' }, '') }));
  const flags = el('li', {}, 'Asking RugCheck…'), times = f.times >= 1.05 ? (f.times >= 10 ? count(f.times) : f.times.toFixed(1)) + ' times the money in it' : percent(f.times) + ' of the money in it';
  const share = el('button', { type: 'button', on: async () => { try { await navigator.clipboard.writeText(location.href); share.textContent = 'Copied'; } catch { share.textContent = location.href; } } }, 'Copy a link to this');
  open(
    el('div', { class: 'who' }, icon(f.icon, 68), el('div', {}, el('h2', {}, f.name), el('p', {}, f.symbol + ' · ' + f.id))),
    el('dl', { class: 'facts four' },
      fact('On paper', money(f.cap), 'The market cap. ' + (Number.isFinite(f.price) ? 'One coin is ' + price(f.price) + ', ' + change(f.day) + ' in a day.' : '')),
      fact('Money in it', money(f.inside), Number.isFinite(f.part) ? (f.part < 0.0005 ? 'Next to nothing' : percent(f.part)) + ' of what it’s worth on paper.' : 'Nobody’s counted it.'),
      fact('Traded in a day', money(f.traded), f.inside > 0 && f.traded > 0 ? 'That’s ' + times + '. ' + count(f.buys) + ' in, ' + count(f.sells) + ' out.' : 'Quiet.'),
      fact('Without bots', f.traded >= 100 ? percent(f.realShare) : '—', f.traded >= 100 ? money(f.real) + ' of it, by Jupiter’s count. ' + count(f.traders) + ' wallets traded.' : 'Not enough trading to say.')),
    el('div', { class: 'pair' },
      el('div', {}, el('h3', {}, 'If you sold it all right now'), el('div', { class: 'scroll', style: 'margin-top:0' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Worth, on paper'), el('th', { scope: 'col', class: 'n' }, 'What you’d get'), el('th', { scope: 'col', class: 'n' }, 'Gone'))), el('tbody', {}, gets.map((g) => el('tr', {}, el('td', {}, '$' + g.d.toLocaleString('en-US')), g.cell, g.lost)))))),
      el('div', {}, el('h3', {}, 'Who can touch it'), el('ul', { class: 'plain' },
        el('li', { class: f.more ? 'warn' : null }, f.more === null ? 'We can’t tell whether more can be made.' : f.more ? 'The maker can still make more of it.' : 'Nobody can make more of it.'),
        el('li', { class: f.freeze ? 'warn' : null }, f.freeze === null ? 'We can’t tell whether yours can be frozen.' : f.freeze ? 'Somebody can freeze yours.' : 'Nobody can freeze yours.'),
        Number.isFinite(f.top) && el('li', {}, 'The ten biggest wallets hold ' + percent(f.top / 100) + '. ' + (f.holders ? count(f.holders) + ' wallets hold some.' : '')),
        Number.isFinite(f.made) && el('li', {}, f.made <= 1 ? 'It’s the only coin its maker’s wallet has made.' : 'Its maker’s wallet has made ' + count(f.made) + ' coins.'),
        flags,
        f.maker === OFFICE && el('li', {}, f.id === OURS ? 'We made this one and we hold some. The other coins from that wallet are ours too, and most of them never got going.' : 'We made this one.')))),
    el('div', { class: 'act' }, share, el('a', { href: 'https://dexscreener.com/solana/' + f.id, target: '_blank', rel: 'noopener' }, 'See its chart'), el('a', { href: 'https://rugcheck.xyz/tokens/' + f.id, target: '_blank', rel: 'noopener' }, 'RugCheck’s report')));
  (async () => { for (const g of gets) { const got = await selling(f, g.d); if (!still()) return; g.cell.textContent = got === null ? 'No way out right now' : money(got); g.lost.textContent = got === null ? '' : percent(Math.max(0, 1 - got / g.d)); if (got !== null && got < g.d * 0.8) g.lost.className = 'n warn'; } })();
  get('https://api.rugcheck.xyz/v1/tokens/' + f.id + '/report/summary', 2).then((j) => { if (!still()) return; const r = (j.risks || []).map((x) => x.name); flags.textContent = r.length ? 'RugCheck’s warnings: ' + r.join(', ') + '.' : 'RugCheck has no warnings on it.'; if (r.length) flags.className = 'warn'; }).catch(() => { if (still()) flags.textContent = 'RugCheck didn’t answer.'; });
}

async function wallet(key, still) {
  open(el('p', { style: 'margin:0' }, 'That’s a wallet. Adding it up…'));
  let have; try { have = await get(JUP + '/ultra/v1/holdings/' + key); } catch { if (still()) failed('We couldn’t find a coin or a wallet at that address.'); return; } if (!still()) return;
  const WSOL = 'So11111111111111111111111111111111111111112', wrapped = (have.tokens?.[WSOL] || []).reduce((n, x) => n + (x.uiAmount || 0), 0), lone = (have.uiAmount || 0) + wrapped;
  const sums = Object.entries(have.tokens || {}).filter(([id]) => id !== WSOL).map(([id, a]) => ({ id, n: a.reduce((s, x) => s + (x.uiAmount || 0), 0), raw: a.reduce((s, x) => s + BigInt(x.amount || 0), 0n) })).filter((x) => x.n > 0);
  if (!sums.length && !(lone > 0)) return failed('There’s nothing in that wallet, or it isn’t one.');
  const px = {}; const ids = [WSOL, ...sums.map((s) => s.id)].slice(0, 400);
  for (let i = 0; i < ids.length; i += 50) { try { Object.assign(px, await get(JUP + '/price/v3?ids=' + ids.slice(i, i + 50).join(','))); } catch { /* those go down as no price */ } if (!still()) return; }
  const sol = lone * (px[WSOL]?.usdPrice || 0), rows = sums.map((s) => ({ ...s, paper: s.n * (px[s.id]?.usdPrice || 0) })).sort((a, b) => b.paper - a.paper), top = rows.filter((r) => r.paper >= 0.5).slice(0, 20), rest = rows.length - top.length;
  const names = {}; if (top.length) try { for (const t of await coins(top.map((r) => r.id))) names[t.id] = t; } catch { /* the address will do */ } if (!still()) return;
  const paper = sol + top.reduce((s, r) => s + r.paper, 0), dd = el('dd', {}, '…'), gone = el('span', { class: 'sub' }, 'Getting a price for each one…'); let got = sol;
  const cells = top.map((r) => { const t = names[r.id]; r.cell = el('td', { class: 'n' }, '…'); r.lost = el('td', { class: 'n' }, ''); return el('tr', {}, el('td', {}, el('button', { type: 'button', style: 'background:none;border:0;color:inherit;padding:0;text-align:left;text-decoration:underline;text-underline-offset:.18em', on: () => look(r.id) }, t && !RUDE.test(t.symbol + ' ' + t.name) ? t.symbol : ends(r.id))), el('td', { class: 'n' }, money(r.paper)), r.cell, r.lost); });
  open(el('h2', {}, 'What it’s really worth'), el('p', { class: 'soft', style: 'margin-bottom:26px;overflow-wrap:anywhere' }, key),
    el('dl', { class: 'facts', style: 'grid-template-columns:repeat(2,minmax(0,1fr))' }, fact('On paper', money(paper), 'What the apps say.'), el('div', {}, el('dt', {}, 'What you’d get'), el('dd', {}, dd.firstChild, gone))),
    el('div', { class: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Coin'), el('th', { scope: 'col', class: 'n' }, 'On paper'), el('th', { scope: 'col', class: 'n' }, 'You’d get'), el('th', { scope: 'col', class: 'n' }, 'Gone'))), el('tbody', {}, sol > 0.005 && el('tr', {}, el('td', {}, 'SOL'), el('td', { class: 'n' }, money(sol)), el('td', { class: 'n' }, money(sol)), el('td', { class: 'n' }, '0%')), cells))),
    rest > 0 && el('p', { class: 'small' }, count(rest) + (rest === 1 ? ' other coin in here has' : ' other coins in here have') + ' no price, or less than fifty cents to their name.'));
  const total = gone.previousSibling;
  for (const r of top) {
    let out = null; if (r.id === USDC) out = r.n; else if (r.raw <= BigInt(Number.MAX_SAFE_INTEGER) * 1000n) try { const j = await get(JUP + '/swap/v1/quote?inputMint=' + r.id + '&outputMint=' + USDC + '&amount=' + r.raw + '&slippageBps=100', 2); out = Number(j.outAmount) / 1e6; } catch { out = null; }
    if (!still()) return; got += out || 0; total.textContent = money(got); r.cell.textContent = out === null ? 'Nothing' : money(out); r.lost.textContent = percent(Math.max(0, 1 - (out || 0) / r.paper)); if ((out || 0) < r.paper * 0.8) r.lost.className = 'n warn'; await wait(120);
  }
  total.textContent = money(got); const lost = paper > 0 ? Math.max(0, 1 - got / paper) : 0; gone.textContent = 'If you sold everything this second. ' + (lost < 0.005 ? 'Next to nothing goes on the way out.' : percent(lost) + ' of it goes on the way out.');
}

$('#ask').addEventListener('submit', (e) => { e.preventDefault(); look(q.value); });
for (const b of document.querySelectorAll('[data-look]')) b.addEventListener('click', () => look(b.dataset.look));

/* our own pool, trade by trade */
const seen = new Map(); let solPrice = 0;
const ago = (t) => { const s = Math.max(0, Math.round(Date.now() / 1000 - t)); return s < 60 ? s + ' sec ago' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' hr ago' : Math.round(s / 86400) + ' days ago'; };
function drawTape() {
  const list = [...seen.values()].filter(Boolean).sort((a, b) => b.at - a.at).slice(0, 14); if (!list.length) return; const same = {}; for (const t of list) same[t.at] = (same[t.at] || 0) + 1;
  $('#tape tbody').replaceChildren(...list.map((t) => el('tr', {}, el('td', { title: new Date(t.at * 1000).toLocaleString('en-US') }, ago(t.at)), el('td', { class: t.in ? 'in' : 'out' }, t.in ? 'Bought' : 'Sold'), el('td', { class: 'n' }, solPrice ? money(t.sol * solPrice) : t.sol.toFixed(3) + ' SOL'), el('td', { class: 'n' }, change(t.moved)), el('td', {}, el('a', { href: 'https://solscan.io/tx/' + t.id, target: '_blank', rel: 'noopener' }, ends(t.who || '')), t.who === OFFICE ? ' (that’s us)' : same[t.at] > 2 ? ' (one of ' + same[t.at] + ' at once)' : ''))));
}
async function tape() {
  let sigs; try { sigs = await rpc('getSignaturesForAddress', [POOL, { limit: 20, commitment: 'confirmed' }]); } catch { if (!seen.size) $('#tape tbody').replaceChildren(el('tr', {}, el('td', { colspan: 5, class: 'soft' }, 'Solana’s busy. Trying again in a moment.'))); return; }
  const fresh = sigs.filter((s) => !s.err && !seen.has(s.signature));
  for (let i = 0; i < fresh.length; i += 2) { await Promise.all(fresh.slice(i, i + 2).map(async (s) => { try { const tx = await rpc('getTransaction', [s.signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'confirmed' }], 3); if (tx) { const t = trade(tx); seen.set(s.signature, t && { ...t, id: s.signature }); } } catch { /* next time round */ } })); drawTape(); await wait(220); }
  drawTape();
}

/* the big board, and the four numbers over our own tape */
let list = [], names = [], by = 'inside', every = false; const FEW = 15;
function drawBoard() {
  const rows = [...list].sort((a, b) => (by === 'realShare' ? (b.traded >= 2000 ? b.realShare : -1) - (a.traded >= 2000 ? a.realShare : -1) : (b[by] || 0) - (a[by] || 0)));
  $('#all').hidden = every || rows.length <= FEW; $('#all').textContent = 'Show all ' + rows.length;
  $('#board tbody').replaceChildren(...(every ? rows : rows.slice(0, FEW)).map((f) => el('tr', {}, el('td', {}, el('button', { type: 'button', on: () => look(f.id) }, icon(f.icon, 30), el('span', {}, f.symbol))), el('td', { class: 'n' }, brief(f.cap)), el('td', { class: 'n' }, brief(f.inside)), el('td', { class: 'n' }, brief(f.traded)), el('td', { class: 'n' }, f.traded >= 2000 ? percent(f.realShare) : '—'))));
  const sum = (k) => list.reduce((s, f) => s + (f[k] || 0), 0); $('#boardnote').textContent = 'Together these ' + list.length + ' are worth ' + money(sum('cap')) + ' on paper. There’s ' + money(sum('inside')) + ' in them. Of the ' + money(sum('traded')) + ' traded today, Jupiter counts ' + percent(sum('real') / sum('traded')) + ' that didn’t come through a bot.';
}
async function board() {
  try {
    if (!names.length) names = (await get('board.json')).coins.map((c) => c.mint);
    const all = (await coins([OURS, 'So11111111111111111111111111111111111111112', ...names])).map(facts), ours = all.find((f) => f.id === OURS), sol = all.find((f) => f.id.startsWith('So1111')); if (sol?.price) solPrice = sol.price;
    list = all.filter((f) => names.includes(f.id)); if (list.length) drawBoard(); drawTape();
    if (ours) { const c = [price(ours.price), money(ours.inside), money(ours.traded), count(ours.holders)], sub = [change(ours.day) + ' in a day', money(ours.cap) + ' on paper', percent(ours.realShare) + ' of it without bots, by Jupiter’s count', count(ours.traders) + ' traded today']; document.querySelectorAll('#now dd').forEach((dd, i) => dd.replaceChildren(c[i], el('span', { class: 'sub' }, sub[i]))); }
  } catch { if (!list.length) $('#board tbody').replaceChildren(el('tr', {}, el('td', { colspan: 5, class: 'soft' }, 'Jupiter didn’t answer. Trying again in a minute.'))); }
}
for (const b of document.querySelectorAll('[data-sort]')) b.addEventListener('click', () => { by = b.dataset.sort; for (const x of document.querySelectorAll('[data-sort]')) x.setAttribute('aria-pressed', x === b); if (list.length) drawBoard(); });

$('#all').addEventListener('click', () => { every = true; drawBoard(); $('#board tbody tr:nth-child(' + (FEW + 1) + ') button')?.focus(); });

const here = () => document.visibilityState === 'visible';
const from = decodeURIComponent(location.hash.slice(1)); if (isKey(from)) look(from, false);
addEventListener('hashchange', () => { const h = decodeURIComponent(location.hash.slice(1)); if (isKey(h)) look(h); });
board().then(tape); setInterval(() => here() && board(), 60000); setInterval(() => here() && tape(), 12000); setInterval(() => here() && drawTape(), 5000);
