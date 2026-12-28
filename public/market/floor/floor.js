import { USDC, SOL, PUMP, CASH, OURS, POOL, OFFICE, isKey, ends, money, held, price, brief, count, percent, change, facts, trade, note, since, noteWords, downWords, tidy, fault, pack, unpack, quilt, came, signed, namesakes, standing, insideThen, moneyIn, curveHas, vaultsOf, holds, addUp, paintOn, painted, curveOf, paid, lastOf, accountsOf, poolsOf, worthOf, amountIn, rightsOf, onAWebsite, RUDE } from './numbers.js';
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
const clean = (f) => (RUDE.test(f.name + ' ' + f.symbol) ? { ...f, name: say('no_name'), symbol: ends(f.id) } : f);

async function get(url, tries = 3) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(12000) }); if (r.ok) return await r.json(); if (r.status !== 429 && r.status < 500) { const e = new Error('said ' + r.status); e.final = true; throw e; } throw Object.assign(new Error('said ' + r.status), { busy: r.status === 429 }); }
    catch (e) { if (e.final || i >= tries - 1 + (e.busy && tries > 2 ? 2 : 0)) throw e; await wait((e.busy ? 2200 : 900) * (i + 1)); } /* jupiter counts to sixty a minute. a busy signal's worth waiting for */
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
/* jupiter's list, for some addresses or for a name. it also says where a coin's pools are, and whether it's still on pump.fun's curve. we keep that */
const homes = new Map(), search = async (text) => { const list = await get(JUP + '/tokens/v2/search?query=' + text); for (const t of list) homes.set(t.id, { at: [...new Set([t.graduatedPool, t.firstPool?.id])].filter((p) => p && p !== t.id), curve: t.launchpad === 'pump.fun' && !t.graduatedPool, guess: t.liquidity || 0 }); return list; };
const coins = (ids) => search(ids.map(encodeURIComponent).join(','));
/* the money really in a coin, in dollars. NaN when nobody can say. it's asked once every two minutes at most */
const DEX = 'https://api.dexscreener.com/token-pairs/v1/solana/', counted = new Map(); let solPrice = 0, solSoon = null;
const solNow = async () => { if (!solPrice && solSoon) await Promise.race([solSoon, wait(8000)]); return solPrice || (solPrice = (await get(JUP + '/price/v3?ids=' + SOL))[SOL].usdPrice); };
/* the websites leave out a pool that's nearly empty, which is what a copy usually has. so we go and look in it ourselves, a lot of coins at a time */
async function lookIn(ids) {
  const strange = ids.filter((id) => !homes.has(id)); if (strange.length) await coins(strange);
  const jobs = (await Promise.all(ids.map(async (id) => { const h = homes.get(id); return h ? [...h.at.map((a) => ({ id, a })), ...(h.curve ? [{ id, a: await curveOf(id), curve: true }] : [])] : []; }))).flat();
  /* ten accounts a question is all the server takes */
  const ask = async (keys, more) => { const out = []; for (let i = 0; i < keys.length; i += 10) out.push(...(await rpc('getMultipleAccounts', [keys.slice(i, i + 10), { encoding: 'base64', commitment: 'confirmed', ...more }], 4)).value); return out; };
  const pools = await ask(jobs.map((j) => j.a)), sides = jobs.map((j, i) => (!pools[i] ? undefined : j.curve ? curveHas(pools[i].data[0]) : vaultsOf(pools[i].owner, pools[i].data[0])));
  const keys = sides.flatMap((s) => (Array.isArray(s) ? s : [])), got = new Map((await ask(keys, { dataSlice: { offset: 0, length: 72 } })).map((a, i) => [keys[i], a && holds(a.data[0])]));
  /* a pool that isn't there any more has nothing in it */
  return Object.fromEntries(ids.map((id) => [id, addUp(id, jobs.flatMap((j, i) => (j.id !== id || sides[i] === undefined ? [] : [Array.isArray(sides[i]) ? sides[i].map((k) => got.get(k)) : sides[i]])))]));
}
async function countIt(id) {
  if (id === SOL || CASH.has(id)) return null; /* that's the money itself */
  const m = moneyIn(await get(DEX + id, 2), id); if (m.blind) return null; if (!m.curve) return m.sure ? m : (await lookIn([id]))[id];
  const there = (await rpc('getAccountInfo', [m.curve, { encoding: 'base64', commitment: 'confirmed' }], 3))?.value, c = there ? addUp(id, [curveHas(there.data?.[0])]) : { sol: 0, usd: 0 }; /* once a coin's left its curve, the curve's gone */
  return c && { sol: m.sol + c.sol, usd: m.usd + c.usd };
}
function inside(id) {
  if (read[id] && Date.now() - seenAt[id] < 200000) return Promise.resolve(worthOf(read[id], { sol: solPrice, pump: pumpPrice })); /* it's on the board, and we've just read it */
  const had = counted.get(id); if (had && Date.now() - had.t < 120000) return had.v;
  const v = Promise.all([countIt(id), solNow()]).then(([m, s]) => (m ? m.sol * s + m.usd : NaN)).catch(() => NaN); counted.set(id, { t: Date.now(), v }); v.then((n) => { if (!Number.isFinite(n)) counted.delete(id); }); return v;
}
/* a lot of them. the ones even jupiter says are nearly empty, or that never left pump.fun's curve, are read together. the rest go one by one, eight at a time */
async function insides(ids) {
  const out = {}, quiet = ids.filter((id) => { const h = homes.get(id), had = counted.get(id); return h && (h.curve || (h.guess < 50 && h.at.length)) && !(had && Date.now() - had.t < 120000); });
  if (quiet.length) { const [m, s] = await Promise.all([lookIn(quiet), solNow()]).catch(() => [{}, NaN]); for (const id of quiet) { out[id] = m[id] ? m[id].sol * s + m[id].usd : NaN; if (Number.isFinite(out[id])) counted.set(id, { t: Date.now(), v: Promise.resolve(out[id]) }); } }
  const rest = ids.filter((id) => !(id in out)); for (let i = 0; i < rest.length; i += 8) await Promise.all(rest.slice(i, i + 8).map(async (id) => { out[id] = await inside(id); })); return out;
}
/* what somebody holding this many dollars of it, on paper, would get for it this second */
async function selling(f, dollars) {
  const amount = Math.floor((dollars / f.price) * 10 ** f.decimals); if (!(amount > 0) || !Number.isSafeInteger(amount)) return null;
  try { const j = await get(JUP + '/swap/v1/quote?inputMint=' + f.id + '&outputMint=' + USDC + '&amount=' + amount + '&slippageBps=100', 2); return Number(j.outAmount) / 1e6; } catch { return null; }
}

const box = $('#answer'), q = $('#q'); let asked = 0;
const fact = (dt, dd, sub) => el('div', {}, el('dt', {}, dt), el('dd', {}, dd, sub && el('span', { class: 'sub' }, sub)));
function open(...kids) { box.replaceChildren(...kids.filter(Boolean)); box.hidden = false; }
const failed = (text) => open(el('p', { style: 'margin:0' }, text));

async function look(text, move = true, all = false) {
  text = text.trim().replace(/^.*\/(?:coin|token|tokens|solana|account|address)\/([1-9A-HJ-NP-Za-km-z]{32,44}).*$/, '$1').replace(/^\$/, ''); if (!text) return q.focus();
  const mine = ++asked, still = () => mine === asked; open(el('p', { style: 'margin:0' }, say('looking'))); if (move) box.scrollIntoView({ block: 'start' });
  try {
    if (isKey(text)) {
      const money = inside(text), found = (await coins([text])).find((t) => t.id === text); if (!still()) return;
      if (found) { history.replaceState(null, '', '#' + text); const n = await money, f = facts(found, n); return still() && coin(clean(f), still, clean(f) === f); }
      if (location.hash) history.replaceState(null, '', location.pathname); return wallet(text, still);
    }
    const list = await search(encodeURIComponent(text)); if (!still()) return;
    if (!list.length) return failed(say('nobody'));
    if (location.hash) history.replaceState(null, '', location.pathname); return await which(list.map((t) => facts(t)), still, all);
  } catch { if (still()) failed(say('slow')); }
}
/* the likeliest eight by jupiter's guess, then in order of what's really in them */
async function which(list, still, all) {
  const some = list.filter((f) => clean(f) === f).sort((a, b) => b.guess - a.guess).slice(0, 8), n = await insides(some.map((f) => f.id)); if (!still()) return;
  const by = some.map((f) => ({ ...f, inside: n[f.id] })).sort((a, b) => (b.inside || 0) - (a.inside || 0)), top = by.filter((f, i) => i === 0 || f.checked || f.inside > Math.max(1000, by[0].inside * 0.002)).slice(0, 5); if (!top.length) return failed(say('nobody'));
  open(el('h2', {}, say(top.length === 1 ? 'this_one' : 'which')), el('p', { class: 'soft', style: 'margin-bottom:20px' }, say(top.length === 1 ? 'this_one_note' : 'which_note')),
    el('div', { class: 'pick' }, top.map((f) => el('button', { type: 'button', on: () => look(f.id) }, icon(f.icon, 44), el('span', {}, el('b', {}, f.name + ' · ' + f.symbol), ends(f.id) + (f.checked ? ' · ' + say('verified') : '')), el('span', { class: 'has' }, say('has', { money: money(f.inside) }))))),
    (all || top.length === 1) && sameName(top[0], still, all));
}

/* anybody can copy a name, so a coin's page says who else is using it, and shows them side by side with the money in each. jupiter's
   search stops at twenty: that's why it says "at least" */
function sameName(f, still, all = false) {
  const line = el('p', { class: 'same' }, say('looking')), faces = el('div', { class: 'faces', hidden: '' }), box = el('div', {}, line, faces);
  const see = async () => {
    line.querySelector('.all')?.remove(); faces.hidden = false; faces.replaceChildren(el('p', { class: 'soft' }, say('looking'))); const n = await insides([f, ...others].map((x) => x.id)); if (!still()) return;
    faces.replaceChildren(...[f, ...others].sort((a, b) => (n[b.id] || 0) - (n[a.id] || 0)).map((x) => el('button', { type: 'button', class: x === f && 'here', on: () => look(x.id) }, icon(x.icon, 72), el('b', {}, held(n[x.id])), el('span', {}, ends(x.id)))), el('p', { class: 'small rule' }, say('same_rule')));
  };
  let others = []; (async () => {
    const lists = await Promise.all([...new Set([f.symbol, f.name].filter(Boolean))].map((x) => search(encodeURIComponent(x)))), same = namesakes(lists.flat(), f);
    others = same.map((t) => facts(t)).filter((x) => clean(x) === x).sort((a, b) => b.checked - a.checked || b.guess - a.guess); const some = others.slice(0, 4), n = await insides(some.map((x) => x.id)); if (!still()) return;
    if (!same.length) return box.remove();
    const r = standing(f, some.map((x) => ({ id: x.id, checked: x.checked, inside: n[x.id] }))), button = (words, on, c) => [gap || ' ', el('button', { type: 'button', class: c, on }, say(words))];
    line.replaceChildren([say('same_count', { n: count(same.length) }), r.say && say(r.say, { money: held(r.that?.inside) }), r.that && say('same_check')].filter(Boolean).join(gap), ...(r.that ? button('same_see', () => look(r.that.id)) : []), ...(others.length ? button('same_all', see, 'all') : []));
    if (r.warn) line.classList.add('warn'); if (all) see();
  })().catch(() => { if (still()) box.remove(); });
  return box;
}

function coin(f, still, named = true) {
  const gets = [100, 1000, 5000].map((d) => ({ d, cell: el('td', { class: 'n' }, '…'), lost: el('td', { class: 'n' }, '') }));
  const flags = el('li', {}, say('rug_asking')), edge = el('p', { class: 'edge', hidden: '' }), asked = el('p', { class: 'small', hidden: '' }), paint = el('p', { class: 'small', hidden: '' }), itsName = el('li', { hidden: '' }), itsPicture = el('li', { hidden: '' });
  const share = el('button', { type: 'button', on: async () => { try { await navigator.clipboard.writeText(location.href); share.textContent = say('copied'); } catch { share.textContent = location.href; } } }, say('copy'));
  open(
    el('div', { class: 'who' }, icon(f.icon, 68), el('div', {}, el('h2', {}, f.name), el('p', {}, f.symbol + ' · ' + f.id))),
    named && sameName(f, still),
    /* the one thing somebody holding it wants to know goes first */
    el('div', { class: 'pair first' },
      el('div', {}, el('h3', {}, say('sold')), el('div', { class: 'scroll', style: 'margin-top:0' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, say('worth')), el('th', { scope: 'col', class: 'n' }, say('get')), el('th', { scope: 'col', class: 'n' }, say('gone')))), el('tbody', {}, gets.map((g) => el('tr', {}, el('td', {}, '$' + g.d.toLocaleString('en-US')), g.cell, g.lost)))), edge, asked, paint)),
      el('dl', { class: 'facts two' },
      fact(say('paper'), money(f.cap), say('paper_note', { price: price(f.price), change: change(f.day) })),
      fact(say('inside'), held(f.inside), !Number.isFinite(f.part) ? say('inside_unknown') : f.part < 0.0005 ? say('inside_none') : say('inside_note', { percent: percent(f.part) })),
      fact(say('traded'), money(f.traded), !(f.inside > 0 && f.traded > 0) ? say('quiet') : f.times >= 1.05 ? say('traded_times', { n: f.times >= 10 ? count(f.times) : f.times.toFixed(1), buys: count(f.buys), sells: count(f.sells) }) : say('traded_part', { percent: percent(f.times), buys: count(f.buys), sells: count(f.sells) })),
      fact(say('nobots'), f.traded >= 100 ? percent(f.realShare) : '—', f.traded >= 100 ? say('nobots_note', { money: money(f.real), n: count(f.traders) }) : say('nobots_none')))),
    el('div', { class: 'touch' }, el('h3', {}, say('touch')), el('ul', { class: 'plain' },
        el('li', { class: f.more ? 'warn' : null }, say(f.more === null ? 'more_unknown' : f.more ? 'more_yes' : 'more_no')),
        el('li', { class: f.freeze ? 'warn' : null }, say(f.freeze === null ? 'freeze_unknown' : f.freeze ? 'freeze_yes' : 'freeze_no')),
        itsName, itsPicture,
        Number.isFinite(f.top) && el('li', {}, say('top', { percent: percent(f.top / 100) }) + gap + (f.holders ? say('holders', { n: count(f.holders) }) : '')),
        Number.isFinite(f.made) && el('li', {}, f.made <= 1 ? say('made_one') : say('made_many', { n: count(f.made) })),
        flags,
        f.maker === OFFICE && el('li', {}, say(f.id === OURS ? 'ours' : 'ours_too')))),
    talk(f),
    el('div', { class: 'act' }, keeper(f), share, el('a', { href: 'https://dexscreener.com/solana/' + f.id, target: '_blank', rel: 'noopener' }, say('chart')), el('a', { href: 'https://rugcheck.xyz/tokens/' + f.id, target: '_blank', rel: 'noopener' }, say('report'))));
  /* whether it can still be renamed, and who could swap its picture, off the chain. nothing's said when nobody answers */
  rightsOf(rpc, f.id).then((r) => {
    if (!still() || !r || r.name === null) return; itsName.textContent = say(r.name ? 'name_yes' : 'name_no'); itsName.hidden = false;
    if (!r.name && onAWebsite(r.picture)) { itsPicture.textContent = say('pic_site'); itsPicture.hidden = false; }
  }).catch(() => {});
  (async () => { for (const g of gets) { const got = g.got = paid(await selling(f, g.d), f.inside); if (!still()) return; g.cell.textContent = got === null ? say('no_way_out') : money(got); g.lost.textContent = got === null ? '' : percent(Math.max(0, 1 - got / g.d)); if (got !== null && got < g.d * 0.8) g.lost.className = 'n warn'; }
    const last = lastOf(gets[2].got, gets[2].got === null ? null : await selling(f, 4900), gets[0].got); if (!still()) return;
    asked.textContent = say('asked', { time: new Date().toLocaleTimeString(LANG, { hour: 'numeric', minute: '2-digit', second: '2-digit' }) }); asked.hidden = last === null;
    if (last !== null) { edge.textContent = say('edge', { first: money(gets[0].got), last: money(last) }); edge.hidden = false; if (last < 80) edge.classList.add('warn'); } })();
  /* what the price counts that isn't in the pool. it's in the pool's own account, so nobody has to be asked */
  (async () => { const look = async (key, more) => (await rpc('getAccountInfo', [key, { encoding: 'base64', commitment: 'confirmed', ...more }], 3))?.value;
    for (const at of homes.get(f.id)?.at || []) { const a = await look(at), p = a && paintOn(a.owner, a.data[0]); if (p?.coin !== f.id) continue; if (!(p.n + p.wait > 0)) { if (still()) { paint.textContent = say('painted_none'); paint.hidden = false; } return; }
      const k = (await look(p.key, { dataSlice: { offset: 0, length: 72 } })), three = k && painted(p, holds(k.data[0])?.amount); if (!still()) return; if (three) { paint.textContent = say('painted', three); paint.hidden = false; } return; } })().catch(() => {});
  get('https://api.rugcheck.xyz/v1/tokens/' + f.id + '/report/summary', 2).then((j) => { if (!still()) return; const r = (j.risks || []).map((x) => x.name); flags.textContent = r.length ? say('rug_marks', { list: r.join(', ') }) : say('rug_none'); if (r.length) flags.className = 'warn'; }).catch(() => { if (still()) flags.textContent = say('rug_down'); });
}

/* notes from holders. a wallet only ever signs words here: this page has nothing in it that builds a trade, or asks for one */
const NOTES = 'https://pointcast.xyz/api/floor-notes', PUT_AWAY = [], WHY = { hold: 'e_hold', words: 'e_words', long: 'e_words', day: 'e_day' };
const purse = () => [window.phantom?.solana, window.backpack, window.solflare, window.solana].find((p) => typeof p?.connect === 'function' && typeof p?.signMessage === 'function');
const me = () => { try { return localStorage.getItem('floor/me') || ''; } catch { return ''; } };
async function signing(words) {
  const p = purse(); if (!p) throw new Error('none');
  const got = await p.connect(), key = String(got?.publicKey || p.publicKey || ''); if (!isKey(key)) throw new Error('none');
  const time = new Date().toISOString(), s = await p.signMessage(new TextEncoder().encode(words({ wallet: key, time })), 'utf8');
  try { localStorage.setItem('floor/me', key); } catch { /* fine */ }
  return { wallet: key, time, signature: btoa(String.fromCharCode(...new Uint8Array(s?.signature || s))) };
}
async function tell(body) { const r = await fetch(NOTES, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) }), j = await r.json().catch(() => ({})); if (!j.ok) throw Object.assign(new Error(j.why), { ours: true }); return j; }
const trouble = (e) => (e.ours ? say(WHY[e.message] || 'e_slow') : e.message === 'none' ? say('no_wallet') : e.code === 4001 || /reject|denied|cancel/i.test(e.message || '') ? '' : say('e_slow'));
const fine = (n) => isKey(n?.coin) && isKey(n?.wallet) && !fault(n.note) && !PUT_AWAY.includes(n.id);
function noteOf(n, f, named, mine) {
  const moved = n.price > 0 && f?.price > 0 ? (f.price / n.price - 1) * 100 : NaN;
  return el('li', {}, el('p', { dir: 'auto' }, n.note), el('p', { class: 'by' }, named && el('button', { type: 'button', on: () => look(n.coin) }, icon(f.icon, 22), f.symbol), el('button', { type: 'button', on: () => look(n.wallet) }, ends(n.wallet)), el('span', { title: new Date(n.at * 1000).toLocaleString(LANG) }, ago(n.at)), el('span', { class: n.now === 'holds' ? 'in' : n.now === 'less' ? 'warn' : 'out' }, say(n.now === 'holds' ? 'n_holds' : n.now === 'less' ? 'n_less' : 'n_gone')), Number.isFinite(moved) && Math.abs(moved) >= 0.05 && el('span', {}, say('then', { change: '\u200e' + change(moved) })), mine));
}
/* all of them come in one go and are sorted out here, so which coin you looked up stays with you */
let said = null; const reading = async () => (said = ((await get(NOTES, 2)).notes || []).filter(fine));
function talk(f) {
  const ol = el('ol', { class: 'said' }), msg = el('p', { class: 'small', role: 'status' }), words = el('textarea', { rows: 2, maxlength: 200, dir: 'auto', placeholder: say('write_hint'), 'aria-label': say('write_hint') }), go = el('button', { type: 'submit' }, say('sign')); let notes = null;
  const draw = () => { if (!notes) return; ol.replaceChildren(...(notes.length ? notes.map((n) => noteOf(n, f, false, n.wallet === me() && el('button', { type: 'button', on: () => remove(n) }, say('down')))) : [el('li', { class: 'soft' }, say('notes_none'))])); };
  const remove = async (n) => { msg.textContent = say('look_wallet'); try { await tell({ down: n.id, ...await signing((x) => downWords({ id: n.id, ...x })) }); notes = notes.filter((x) => x.id !== n.id); said = said?.filter((x) => x.id !== n.id); msg.textContent = ''; draw(); } catch (e) { msg.textContent = trouble(e); } };
  const form = el('form', {}, words, go);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const text = tidy(words.value); if (!text) return words.focus(); if (fault(text)) { msg.textContent = say('e_words'); return; }
    go.disabled = true; msg.textContent = say('look_wallet');
    try { const j = await tell({ coin: f.id, note: text, ...await signing((x) => noteWords({ coin: f.id, note: text, ...x })) }); notes = [j.note, ...(notes || [])]; said = [j.note, ...(said || [])]; words.value = ''; msg.textContent = say('is_up'); draw(); }
    catch (x) { msg.textContent = trouble(x); }
    go.disabled = false;
  });
  (said ? Promise.resolve(said) : reading()).then((all) => { notes = all.filter((n) => n.coin === f.id).slice(0, 30); draw(); }).catch(() => { notes = []; draw(); });
  const here = 'https://phantom.app/ul/browse/' + encodeURIComponent(location.origin + location.pathname + '#' + f.id) + '?ref=' + encodeURIComponent(location.origin);
  return el('div', { class: 'talk' }, el('h3', {}, say('notes')), el('p', { class: 'soft' }, say('notes_note')), ol, purse() ? form : el('p', { class: 'small' }, say('no_wallet') + gap, matchMedia('(pointer:coarse)').matches && el('a', { href: here }, say('in_phantom'))), purse() && el('p', { class: 'small' }, say('sign_note')), msg);
}
const known = new Map();
async function lately() {
  try {
    const all = (await reading()).slice(0, 6); $('#lately').hidden = !all.length; if (!all.length) return;
    const need = [...new Set(all.map((n) => n.coin))].filter((id) => !known.has(id)); if (need.length) for (const t of await coins(need)) known.set(t.id, facts(t));
    const show = all.filter((n) => known.has(n.coin) && clean(known.get(n.coin)) === known.get(n.coin)); if (!show.length) return;
    $('#lately ol').replaceChildren(...show.map((n) => noteOf(n, known.get(n.coin), true))); $('#lately').hidden = false;
  } catch { /* the page is whole without them */ }
}

/* what a wallet's worth on paper: everything in it at its last price */
async function paperOf(key) {
  const have = await get(JUP + '/ultra/v1/holdings/' + key), SOL1 = 'So11111111111111111111111111111111111111112', n = { [SOL1]: have.uiAmount || 0 }; for (const [id, a] of Object.entries(have.tokens || {})) n[id] = (n[id] || 0) + a.reduce((s, x) => s + (x.uiAmount || 0), 0);
  const ids = Object.keys(n).filter((id) => n[id] > 0).slice(0, 200); let paper = 0;
  for (let i = 0; i < ids.length; i += 50) { const px = await get(JUP + '/price/v3?ids=' + ids.slice(i, i + 50).join(',')); for (const id of ids.slice(i, i + 50)) { const v = n[id] * (px[id]?.usdPrice || 0); if (id === SOL1 || v >= 0.5) paper += v; } }
  return paper;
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
    rest > 0 && el('p', { class: 'small' }, say('rest', { n: count(rest) })),
    el('div', { class: 'act' }, keeper({ id: key, symbol: ends(key), wallet: true, price: sol + rows.reduce((s, r) => s + (r.paper >= 0.5 ? r.paper : 0), 0) })));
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
  const b = el('button', { type: 'button', on: () => { if (on(f.id)) off(f.id); else { mine = [f.wallet ? { id: f.id, symbol: f.symbol, wallet: true, at: Math.round(Date.now() / 1000), price: f.price } : note(f, Math.round(Date.now() / 1000)), ...mine].slice(0, MOST); newest.set(f.id, f); store(); drawMine(); } show(); } }), show = () => { b.textContent = say(on(f.id) ? 'kept' : 'keep'); b.setAttribute('aria-pressed', on(f.id)); };
  show(); return b;
}
function drawMine() {
  $('#mine').hidden = !mine.length;
  $('#list tbody').replaceChildren(...mine.map((m) => {
    const f = newest.get(m.id), d = since(m, f), name = m.wallet ? say('a_wallet', { name: ends(m.id) }) : RUDE.test(m.symbol) ? ends(m.id) : m.symbol, sub = (text, how) => el('span', { class: 'then' + (how ? ' ' + how : '') }, text);
    return el('tr', {}, el('td', {}, el('button', { type: 'button', on: () => look(m.id) }, icon(f?.icon, 30), el('span', {}, name))),
      el('td', { class: 'n', 'data-t': say(m.wallet ? 'paper' : 'price') }, f ? (m.wallet ? money(f.price) : price(f.price)) : '…', sub(f ? '\u200e' + change(d.price) : '', d.price > 0 ? 'in' : d.price < 0 ? 'out' : '')),
      el('td', { class: 'n' + (m.wallet ? ' none' : ''), 'data-t': say('inside') }, m.wallet ? '' : f ? brief(f.inside) : '…', !m.wallet && sub(say('was', { x: brief(insideThen(m)) }), d.inside < -20 ? 'warn' : '')),
      el('td', { class: 'n' + (m.wallet ? ' none' : ''), 'data-t': say('nobots') }, m.wallet ? '' : f ? (f.traded >= 100 ? percent(f.realShare) : '—') : '…', sub(m.wallet || m.realShare === null ? '' : say('was', { x: percent(m.realShare) }))),
      el('td', { title: new Date(m.at * 1000).toLocaleString(LANG) }, ago(m.at)),
      el('td', {}, el('button', { type: 'button', class: 'drop', 'aria-label': say('off', { name }), title: say('off', { name }), on: () => off(m.id) }, '×')));
  }));
}
async function watch() {
  if (!mine.length) return; const ids = mine.filter((m) => !m.wallet).map((m) => m.id);
  if (ids.length) try { const list = await coins(ids), n = await insides(list.map((t) => t.id)); for (const t of list) newest.set(t.id, facts(t, n[t.id])); } catch { /* the next minute will do */ } drawMine();
  for (const m of mine.filter((m) => m.wallet).slice(0, 5)) { try { newest.set(m.id, { price: await paperOf(m.id) }); drawMine(); } catch { /* same */ } }
}
$('#carry').addEventListener('click', async (e) => { const link = location.origin + location.pathname + '#list=' + pack(mine), b = e.currentTarget; try { await navigator.clipboard.writeText(link); b.textContent = say('carried'); } catch { b.textContent = link; } });
/* a list that came in with the link goes on top of the one that's here */
function carried(hash) { if (!hash.startsWith('list=')) return false; history.replaceState(null, '', location.pathname); mine = [...unpack(hash.slice(5)).filter((m) => !on(m.id)), ...mine].slice(0, MOST); store(); drawMine(); $('#mine').scrollIntoView({ block: 'start' }); return true; }

$('#ask').addEventListener('submit', (e) => { e.preventDefault(); look(q.value); });
for (const b of document.querySelectorAll('[data-look]')) b.addEventListener('click', () => look(b.dataset.look));

/* our own pool, trade by trade */
const seen = new Map();
const clock = new Intl.RelativeTimeFormat(LANG === 'fil' ? ['fil', 'en'] : LANG, { style: 'short', numeric: 'always' });
const justNow = new Intl.RelativeTimeFormat(LANG === 'fil' ? ['fil', 'en'] : LANG, { numeric: 'auto' }).format(0, 'second');
const ago = (t) => { const s = Math.max(0, Math.round(Date.now() / 1000 - t)); return s < 3 ? justNow : s < 60 ? clock.format(-s, 'second') : s < 3600 ? clock.format(-Math.round(s / 60), 'minute') : s < 86400 ? clock.format(-Math.round(s / 3600), 'hour') : clock.format(-Math.round(s / 86400), 'day'); };
function drawTape() {
  const list = [...seen.values()].filter(Boolean).sort((a, b) => b.at - a.at).slice(0, 14); if (!list.length) return; const same = {}; for (const t of list) same[t.at] = (same[t.at] || 0) + 1;
  $('#tape tbody').replaceChildren(...list.map((t) => el('tr', {}, el('td', { title: new Date(t.at * 1000).toLocaleString('en-US') }, ago(t.at)), el('td', { class: t.in ? 'in' : 'out' }, say(t.in ? 'bought' : 'sold_one')), el('td', { class: 'n' }, solPrice ? money(t.sol * solPrice) : t.sol.toFixed(3) + ' SOL'), el('td', { class: 'n' }, change(t.moved)), el('td', {}, el('a', { href: 'https://solscan.io/tx/' + t.id, target: '_blank', rel: 'noopener' }, ends(t.who || '')), t.who === OFFICE ? ' (' + say('us') + ')' : same[t.at] > 2 ? ' (' + say('bundle', { n: same[t.at] }) + ')' : ''))));
}
async function tape() {
  let sigs; try { sigs = await rpc('getSignaturesForAddress', [POOL, { limit: 20, commitment: 'confirmed' }]); } catch { if (!seen.size) $('#tape tbody').replaceChildren(el('tr', {}, el('td', { colspan: 5, class: 'soft' }, say('busy')))); return; }
  const fresh = sigs.filter((s) => !s.err && !seen.has(s.signature));
  for (let i = 0; i < fresh.length; i += 2) { await Promise.all(fresh.slice(i, i + 2).map(async (s) => { try { const tx = await rpc('getTransaction', [s.signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 9, commitment: 'confirmed' }], 3); /* say you only read old ones and the chain keeps the new ones from you: half of our trades, in december */ if (tx) { const t = trade(tx); seen.set(s.signature, t && { ...t, id: s.signature }); } } catch { /* next time round */ } })); drawTape(); await wait(220); }
  drawTape();
}

/* the big board, and the four numbers over our own tape */
let list = [], names = [], by = 'inside', every = false, us = null, book = null; const FEW = 15;
/* the same coins, drawn to scale */
const square = (size, part) => { const i = el('i'); i.style.width = i.style.height = Math.max(1, size * Math.sqrt(part)) + 'px'; return i; };
function drawScale() {
  const rows = [...list].filter((f) => f.cap > 0).sort((a, b) => b.cap - a.cap), pic = $('#scale .quilt'), W = pic.clientWidth; if (!rows.length || !W) return;
  const gap = 3, one = Math.sqrt((W * W * (W < 600 ? 1.2 : 0.46)) / rows.reduce((n, f) => n + f.cap, 0)), { at, tall } = quilt(rows.map((f) => Math.max(8, Math.sqrt(f.cap) * one) + gap), W + gap); pic.style.height = tall - gap + 'px';
  pic.replaceChildren(...rows.map((f, i) => {
    const s = at[i].s - gap, size = Math.min(24, Math.max(13, s * 0.12)), fits = s >= 50 || (s >= 40 && f.symbol.length * size * 0.62 < s - 12);
    const b = el('button', { type: 'button', title: f.symbol + ' · ' + brief(f.cap) + ' / ' + brief(f.inside), 'aria-label': f.symbol + '. ' + say('paper') + ': ' + brief(f.cap) + '. ' + say('inside') + ': ' + brief(f.inside), on: () => look(f.id) }, f.inside >= 0 && square(s, f.inside / f.cap), fits && el('b', { dir: 'auto' }, f.symbol), fits && s >= 62 && el('span', {}, brief(f.cap)));
    if (fits && s >= 110 && f.inside >= 0) { const g = s * Math.sqrt(f.inside / f.cap), room = g > size * 4, has = el('em', { class: room && 'on' }, brief(f.inside)); has.style.left = (room ? 0 : g) + size * 0.4 + 'px'; b.append(has); }
    Object.assign(b.style, { left: at[i].x + 'px', top: at[i].y + 'px', width: s + 'px', height: s + 'px', fontSize: size + 'px' }); return b;
  }));
  const own = $('#scale .own'); own.hidden = !(us?.cap > 0); if (own.hidden) return; const s = Math.sqrt(us.cap) * one, box = el('span', { class: 'sq' }, us.inside >= 0 && square(s, us.inside / us.cap)); box.style.width = box.style.height = Math.max(3, s) + 'px';
  own.replaceChildren(box, el('span', {}, el('b', {}, say('scale_ours')), ' ', say('pool_note', { money: money(us.cap) }) + ' · ' + say('has', { money: money(us.inside) })));
}
function drawBoard() {
  const scale = by === 'scale'; $('#scale').hidden = !scale; $('#board').parentElement.hidden = scale; if (scale) drawScale();
  const more = new Map(list.map((f) => [f.id, came(f.id, book, book?.day)])), rows = [...list].sort((a, b) => (by === 'came' ? (more.get(b.id) ?? -Infinity) - (more.get(a.id) ?? -Infinity) : by === 'realShare' ? (b.traded >= 2000 ? b.realShare : -1) - (a.traded >= 2000 ? a.realShare : -1) : (b[by] || 0) - (a[by] || 0)));
  $('#all').hidden = scale || every || rows.length <= FEW; $('#all').textContent = say('all', { n: rows.length });
  $('#board tbody').replaceChildren(...(every ? rows : rows.slice(0, FEW)).map((f) => el('tr', {}, el('td', {}, el('button', { type: 'button', on: () => look(f.id) }, icon(f.icon, 30), el('span', {}, f.symbol))), el('td', { class: 'n' }, brief(f.cap)), el('td', { class: 'n' }, brief(f.inside), more.get(f.id) !== null && el('span', { class: 'then' + (more.get(f.id) > 0 ? ' in' : more.get(f.id) < 0 ? ' out' : '') }, '\u200e' + signed(more.get(f.id)))), el('td', { class: 'n' }, brief(f.traded)), el('td', { class: 'n' }, f.traded >= 2000 ? percent(f.realShare) : '—'))));
  const sum = (k) => list.reduce((s, f) => s + (f[k] || 0), 0), flows = [...more.values()].filter((n) => n !== null), line = $('#boardnote'); $('[data-sort=came]').hidden = !flows.length; line.textContent = '';
  if (!list.every((f) => Number.isFinite(f.inside))) return; /* a total that's missing something isn't a total */
  line.append(say('total', { n: list.length, paper: money(sum('cap')), inside: money(sum('inside')), traded: money(sum('traded')), percent: percent(sum('real') / sum('traded')) }), flows.length === list.length ? gap + say('came_total', { n: pools.flatMap(accountsOf).length, change: signed(flows.reduce((n, x) => n + x, 0)) }) : '');
}
/* the money in the board's pools comes straight off the chain, ten accounts to a question. what it was a day ago comes from
   pointcast, which writes it down once an hour (functions/api/floor-board.ts there). if the chain won't answer you, its last
   hour will do for now */
let pools = [], version = '', raw = [], read = {}, day = null, hour = null, pumpPrice = 0, readAt = 0, dayAt = 0; const seenAt = {}; /* when each coin's pools were last read */
async function readPools() {
  const keys = pools.flatMap(accountsOf), held = {}, ten = Array.from({ length: Math.ceil(keys.length / 10) }, (_, i) => keys.slice(i * 10, i * 10 + 10));
  await Promise.all(ten.map(async (k) => { try { (await rpc('getMultipleAccounts', [k, { encoding: 'base64', dataSlice: { offset: 64, length: 8 }, commitment: 'confirmed' }], 4)).value.forEach((a, i) => { held[k[i]] = a?.data?.[0] ? amountIn(a.data[0]) : 0; }); } catch { /* those coins keep what we knew, for a quarter of an hour. after that we don't know */ } }));
  const now = poolsOf(pools, held), t = Date.now(); for (const id in now) seenAt[id] = t; read = { ...read, ...now }; for (const id in read) if (t - seenAt[id] > 900000) delete read[id];
  if (Object.keys(now).length === pools.length) readAt = t;
}
const yesterday = async () => { try { ({ day, now: hour } = await get('https://pointcast.xyz/api/floor-board', 1)); dayAt = Date.now(); } catch { /* then we don't say */ } };
function fill() {
  const kept = hour?.pools === version && Date.now() / 1000 - hour.at < 7200 ? hour.coins : {}; book = { sol: solPrice, pump: pumpPrice, pools: version, day, coins: { ...kept, ...read } };
  list = raw.filter((t) => names.includes(t.id)).map((t) => facts(t, worthOf(book.coins[t.id], book))); if (list.length) drawBoard();
}
/* the four numbers over our own tape. the money in the pool comes a moment after the rest */
function ourOwn(n) {
  const t = raw.find((x) => x.id === OURS); if (!t) return; us = facts(t, Number.isFinite(n) ? n : us?.inside); if (by === 'scale' && list.length) drawScale();
  const c = [price(us.price), money(us.inside), money(us.traded), count(us.holders)], sub = [say('price_note', { change: change(us.day) }), say('pool_note', { money: money(us.cap) }), say('day_note', { percent: percent(us.realShare) }), say('holding_note', { n: count(us.traders) })];
  document.querySelectorAll('#now dd').forEach((dd, i) => dd.replaceChildren(c[i], el('span', { class: 'sub' }, sub[i])));
}
async function board() {
  try {
    if (!pools.length) { ({ coins: pools, pools: version } = await get('/market/floor/board.json')); names = pools.map((c) => c.mint); }
    const asking = coins([OURS, SOL, PUMP, ...names]).then((r) => { solPrice = r.find((t) => t.id === SOL)?.usdPrice || solPrice; pumpPrice = r.find((t) => t.id === PUMP)?.usdPrice || pumpPrice; return r; }); solSoon = asking.catch(() => {});
    const reading = Date.now() - readAt > 170000 ? readPools() : null, past = Date.now() - dayAt > 1200000 ? yesterday() : null, own = inside(OURS);
    raw = await asking; for (const t of raw) known.set(t.id, facts(t)); ourOwn(); own.then(ourOwn);
    if (reading && !readAt) await Promise.race([reading, wait(1500)]); fill(); drawTape(); reading?.then(fill); past?.then(fill);
  } catch { if (!list.length) $('#board tbody').replaceChildren(el('tr', {}, el('td', { colspan: 5, class: 'soft' }, say('board_down')))); }
}
const arrange = (how) => { by = how; for (const x of document.querySelectorAll('[data-sort]')) x.setAttribute('aria-pressed', x.dataset.sort === how); if (list.length) drawBoard(); };
for (const b of document.querySelectorAll('[data-sort]')) b.addEventListener('click', () => arrange(b.dataset.sort));
let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; if (by === 'scale') drawScale(); } });
/* a link that ends in #scale opens on the drawing */
const pictured = (h) => { if (h !== 'scale') return false; arrange('scale'); $('#big').scrollIntoView({ block: 'start' }); return true; };

$('#all').addEventListener('click', () => { every = true; drawBoard(); $('#board tbody tr:nth-child(' + (FEW + 1) + ') button')?.focus(); });

const here = () => document.visibilityState === 'visible';
/* where the coin isn't offered, the page asks for nothing */
if (!document.documentElement.classList.contains('away')) {
  recall(); drawMine(); const from = decodeURIComponent(location.hash.slice(1)); if (from && !carried(from) && !pictured(from)) from.startsWith('all/') ? look(from.slice(4), false, true) : look(from, false);
  addEventListener('hashchange', () => { const h = decodeURIComponent(location.hash.slice(1)); if (isKey(h)) look(h); else if (h.startsWith('all/')) look(h.slice(4), true, true); else if (carried(h)) watch(); else pictured(h); });
  board().then(() => { watch(); tape(); lately(); }); setInterval(() => here() && board().then(() => { watch(); lately(); }), 60000);
  addEventListener('storage', (e) => { if (e.key === KEEP) { recall(); watch(); } }); setInterval(() => here() && tape(), 12000); setInterval(() => here() && drawTape(), 5000);
}
