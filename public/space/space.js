// The building: who's in, who isn't, and moving in. A new one goes on a public list from here; nothing else leaves the page.
import { ORDER, Parts } from '../no-peeking/noun.js';
import * as S from './suite.js';
import * as P from './paint.js';
import { glass } from './glass.js';

const LOOM = 'https://pointcast.xyz/api/loom', KEEP = 'office-noun-suite', $ = (id) => document.getElementById(id);
const FRONT = { body: 'foggrey', accessory: 'tie-black-on-white', head: 'calculator', glasses: 'square-grey-light' }; // the one on our own front desk
const SKIP = new Set(['void', 'mouse', 'weed', 'bomb', 'blackhole', 'stains-blood', 'txt-doom']); // still real parts, just not ones we'd hand somebody
const q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)');
const hour = () => { const n = Number(q.get('h')); if (q.has('h') && n >= 0 && n < 24) return n; const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const any = (list, not) => { let x; do x = list[Math.floor(Math.random() * list.length)]; while (x === not && list.length > 1); return x; };
const el = (tag, set = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(set)) { if (/^aria[A-Z]/.test(k)) n.setAttribute('aria-' + k.slice(4).toLowerCase(), v); else if (k in n) n[k] = v; else n.setAttribute(k, v); } n.append(...kids.filter((k) => k != null)); return n; };
const plain = (n) => n.replace(/^office-/, '').replace(/-/g, ' ');

const parts = new Parts(await (await fetch('/bots/build/traits.json')).json());
const may = Object.fromEntries(ORDER.map((k) => [k, parts.list[k].filter((n) => !SKIP.has(n))]));
let book = { in: [], gone: [] }, said = [], all = new Map(), floors = 10, mine = null, L, px = 2, X = 0, Y = 0, W = 0, H = 0, base, shown = false;
const store = { get() { try { return JSON.parse(localStorage.getItem(KEEP)); } catch { return null; } }, set(v) { try { if (v) localStorage.setItem(KEEP, JSON.stringify(v)); else localStorage.removeItem(KEEP); } catch { /* it's only so this phone remembers which one's yours */ } } };

// ---- who's in --------------------------------------------------------------------------------------------------------
function sort() {
  all = S.tenants(book, said, parts); const kept = store.get(); mine = null;
  if (kept?.id) for (const o of all.values()) if (o.id === kept.id || (o.open && S.write(o) === kept.code)) mine = o.suite;
  floors = S.floorsFor(all.size);
}
async function news() {
  const [a, b] = await Promise.allSettled([fetch('suites.json', { cache: 'no-cache' }).then((r) => r.json()), fetch(`${LOOM}?to=${encodeURIComponent(S.ROOM)}&since=0`, { credentials: 'omit' }).then((r) => r.json())]);
  if (a.status === 'fulfilled') book = a.value; if (b.status === 'fulfilled') said = (b.value.messages || []).filter((m) => m.from?.kind !== 'robot');
  sort(); draw();
}

// ---- the building ----------------------------------------------------------------------------------------------------
const art = $('art'), g = art.getContext('2d');
function draw() {
  const vw = document.documentElement.clientWidth, dpr = Math.min(4, window.devicePixelRatio || 1), big = vw >= 900;
  px = big ? (dpr > 1 ? Math.floor(2.5 * dpr) / dpr : innerHeight > 1000 ? 3 : 2) : Math.min(3, Math.max(1, Math.floor((vw * dpr) / (P.WIDE + 8)) / dpr));
  L = P.LIGHT[P.phase(hour())]; W = Math.ceil(vw / px); X = big ? Math.round(W * 0.5 + 40 / px + (560 / px - P.WIDE) / 2) : Math.round((W - P.WIDE) / 2); if (big) X = Math.min(X, W - P.WIDE - 20);
  Y = big ? 8 : Math.max(0, Math.ceil(($('say').offsetTop + $('say').offsetHeight) / px) - 12); H = Y + P.tall(floors);
  art.width = W; art.height = H; art.style.width = W * px + 'px'; art.style.height = H * px + 'px'; $('place').style.height = H * px + 'px'; document.body.style.setProperty('--px', px + 'px');
  document.body.style.setProperty('--top', L.sky[0]); document.body.classList.toggle('lightsky', L === P.LIGHT.day);
  base = document.createElement('canvas'); base.width = W; base.height = H; const c = base.getContext('2d'), foot = Y + P.ROOF + floors * P.FLOOR + P.LOBBY;
  P.sky(c, W, H, L, foot); P.stars(c, W, H, L, foot); P.lights(c, W - (big ? 46 : 24), big ? 40 : 26, L);
  if (L !== P.LIGHT.night) for (const [cx, cy] of big ? [[0.06, 0.05], [0.5, 0.12], [0.02, 0.3], [0.9, 0.42], [0.2, 0.55]] : [[-0.02, 0.31], [0.93, 0.43], [-0.05, 0.58], [0.92, 0.72]]) P.cloud(c, Math.round(W * cx), Math.round(H * cy), L);
  P.far(c, W, foot, L); P.building(c, X, Y, floors, L, parts, FRONT); P.street(c, W, foot, L, X);
  P.palm(c, X - 13, foot + 2, 56, -4, L); P.palm(c, X + P.WIDE + 7, foot + 2, 47, 4, L); if (big) { P.palm(c, X - 70, foot + 3, 66, 6, L); P.palm(c, X - 128, foot + 2, 50, -5, L); }
  const list = S.suitesOn(floors), at = (i) => { const [x, y] = P.spot(floors, i); return [X + x, Y + y]; };
  list.forEach((n, i) => { if (!all.has(n)) P.empty(c, ...at(i), n, L); });
  list.forEach((n, i) => { const o = all.get(n); if (o) { P.glow(c, ...at(i), o, L); P.office(c, ...at(i), o, parts, L); } });
  g.drawImage(base, 0, 0); hang(list, at); count();
}
function name(n) {
  const o = all.get(n); if (!o) return `Suite ${n}. It’s free.`; if (n === mine) return `Suite ${n}, ${o.sign}. This one’s yours.`;
  return o.open ? `Suite ${n}, ${o.sign}.` : `Suite ${n}. Somebody’s moving in.`;
}
function hang(list, at) {
  const box = $('windows'), had = document.activeElement?.dataset?.suite; box.textContent = '';
  list.map((n, i) => [n, i]).sort((a, b) => Math.floor(b[1] / S.PER) - Math.floor(a[1] / S.PER) || a[1] - b[1]).forEach(([n, i]) => {
    const [x, y] = at(i), o = all.get(n), b = el('button', { type: 'button', ariaLabel: name(n), onclick: () => open(n) }); b.dataset.suite = n; b.style.left = x * px + 'px'; b.style.top = y * px + 'px';
    if (o) b.append(el('span', { className: 'plate' + (n === mine ? ' mine' : o.open ? '' : ' soon'), ariaHidden: 'true' }, el('i', {}, o.open || n === mine ? o.sign : 'moving in')));
    box.append(el('li', {}, b)); if (String(n) === had) b.focus({ preventScroll: true });
  });
}
const WORD = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
function count() {
  const n = S.suitesOn(floors).length - all.size, ours = [...all.values()].filter((o) => o.ours).length, yours = all.size - ours;
  $('count').textContent = mine ? `Yours is suite ${mine}. The light’s on.` : !all.size ? `${n} are free.` : yours ? `${n} are free. ${WORD[ours] || ours} of the lit ones are ours, and ${yours < 13 ? WORD[yours].toLowerCase() : yours} ${yours === 1 ? 'isn’t' : 'aren’t'}.` : `${n} are free. The ${(WORD[ours] || String(ours)).toLowerCase()} with a light on are ours, so you’d be the first.`;
}

// ---- small things that move ------------------------------------------------------------------------------------------
function life() {
  let tick = 0, up = null, plane = -60, seen = true; new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe($('place'));
  setInterval(() => {
    if (!base || !seen || document.hidden || calm.matches || $('sheet').open) return; tick += 1;
    const back = (x, y, w, h) => g.drawImage(base, x, y, w, h, x, y, w, h);
    if (tick % 8 === 0) { const on = tick % 16 === 0; g.fillStyle = on ? '#ff5f3f' : '#7c2b2b'; g.fillRect(X + 131, Y + P.ROOF - 62, 3, 3); }
    if (up) { back(...up); up = null; } else if (tick % 11 === 0 && all.size) { const n = any([...all.keys()]), i = S.suitesOn(floors).indexOf(n), [x, y] = P.spot(floors, i); if (i >= 0) { P.office(g, X + x, Y + y, all.get(n), parts, L, { hop: 1 }); up = [X + x, Y + y, 44, 42]; } }
    // LAX is just up the road
    if (tick % 2 === 0) { const y = Math.max(6, Y + P.ROOF - 96); back(Math.floor(plane) - 2, y - 4, 18, 12); plane += 1; if (plane > W + 240) plane = -40; if (plane > -16 && plane < W) { const x = Math.floor(plane), dark = L === P.LIGHT.night || L === P.LIGHT.dusk, f = dark ? '#8c97c9' : '#fffdf4'; g.fillStyle = f; g.fillRect(x, y, 12, 2); g.fillRect(x - 1, y - 3, 2, 3); g.fillRect(x + 12, y + 1, 2, 1); g.fillStyle = dark ? '#6773ab' : '#c9d3e2'; g.fillRect(x + 3, y + 2, 5, 2); if (dark && tick % 12 < 4) { g.fillStyle = '#ff5f3f'; g.fillRect(x + 5, y + 4, 1, 1); g.fillStyle = '#fff'; g.fillRect(x + 13, y + 1, 1, 1); } } }
  }, 110);
  setInterval(() => { if (L !== P.LIGHT[P.phase(hour())]) draw(); }, 60000);
}

// ---- the sheet -------------------------------------------------------------------------------------------------------
const sheet = $('sheet'), inside = $('in'); let you = null, kind = 'head', offer = {}, now = null;
function show(title, ...kids) { $('title').textContent = title; inside.textContent = ''; inside.append(...kids.filter(Boolean)); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
const told = (t) => { const p = $('told'); if (p) p.textContent = t; };
const look = (o, set) => { now?.stop(); now = glass(o, parts, () => L, Math.min(264, document.documentElement.clientWidth - 60, innerHeight * 0.36), set); return now; };
function somebody() { return { picks: Object.fromEntries(ORDER.map((k) => [k, any(may[k])])), wall: Math.floor(Math.random() * S.WALLS.length), thing: Math.floor(Math.random() * S.THINGS.length) }; }
const SIGNS = ['soup news', 'two chairs, inc.', 'lost property', 'the second desk', 'gone fishing', 'small repairs', 'nearly friday'], BACKS = ['come round the front', 'we’re in, we’re just quiet', 'back at two', 'it’s open, push harder', 'yes?'];

/** Moving in, or changing something later. */
function edit(suite, from) {
  if (!you || you.suite !== suite || from) you = { suite, sign: '', back: '', door: '', ...somebody(), ...(from || {}) };
  offer = {}; const v = look(you), eg = any(SIGNS), eb = any(BACKS), change = !!from;
  const kinds = [['head', 'Head'], ['body', 'Shirt'], ['accessory', 'Front'], ['glasses', 'Glasses'], ['wall', 'Wall'], ['thing', 'Desk']], tabs = el('div', { id: 'kinds', role: 'tablist', ariaLabel: 'What to change' }), picks = el('div', { id: 'picks', role: 'radiogroup' }), more = el('button', { type: 'button', id: 'more', onclick: () => { offer[kind] = null; fill(); } }, 'Show me others');
  const worn = () => (kind === 'wall' || kind === 'thing' ? you[kind] : you.picks[kind]);
  const choose = (n) => { if (kind === 'wall' || kind === 'thing') you[kind] = n; else you.picks = { ...you.picks, [kind]: n }; v.paint(); fill(); };
  function fill() {
    for (const t of tabs.children) t.setAttribute('aria-selected', String(t.dataset.kind === kind));
    const fixed = kind === 'wall' ? S.WALLS.map((_, n) => n) : kind === 'thing' ? S.THINGS.map((_, n) => n) : null, pool = fixed || may[kind];
    if (!offer[kind]) { const few = new Set([worn()]); while (few.size < Math.min(8, pool.length)) few.add(any(pool)); offer[kind] = fixed || [...few]; } else if (!offer[kind].includes(worn())) offer[kind][0] = worn();
    const had = picks.contains(document.activeElement) && document.activeElement.dataset.n; picks.textContent = ''; picks.setAttribute('aria-label', kinds.find(([k]) => k === kind)[1]); more.hidden = !!fixed || pool.length <= 8;
    for (const n of offer[kind]) {
      let pic; if (kind === 'wall') { pic = el('b'); pic.style.background = S.WALLS[n][1]; } else if (kind === 'thing') { pic = el('canvas', { width: 14, height: 14 }); P.thing(pic.getContext('2d'), n, 2, 2); } else { pic = el('canvas', { width: 32, height: 32 }); parts.paint(pic.getContext('2d'), { ...you.picks, [kind]: n }, 1); }
      const b = el('button', { type: 'button', role: 'radio', ariaChecked: String(n === worn()), ariaLabel: kind === 'wall' ? S.WALLS[n][0] : kind === 'thing' ? S.THINGS[n] : plain(n), onclick: () => choose(n) }, pic); b.dataset.n = n; picks.append(b); if (String(n) === had) b.focus({ preventScroll: true });
    }
  }
  kinds.forEach(([k, t]) => { const b = el('button', { type: 'button', role: 'tab', onclick: () => { kind = k; fill(); } }, t); b.dataset.kind = k; tabs.append(b); });
  const field = (key, max, words, small, place, more2 = {}) => { const i = el('input', { type: 'text', maxLength: max, value: you[key], placeholder: place, autocomplete: 'off', ...more2, oninput: () => { you[key] = i.value; v.say(); told(''); } }); return [el('label', {}, words, small && el('small', {}, small), i), i]; };
  const [a, sign] = field('sign', S.SIGN, 'What does the sign say?', '', eg, { required: true }), [b2] = field('back', S.BACK, 'What’s on the back of it?', 'It turns round when somebody knocks.', eb), [c, to] = field('door', S.DOOR, 'Where does the door go?', 'Your site, your shop, your account. You can leave it empty.', 'yoursite.com', { inputMode: 'url', autocapitalize: 'none', spellcheck: false });
  const go = el('button', { type: 'submit', className: 'big' }, change ? 'Change it' : 'Move in');
  const form = el('form', { noValidate: true, onsubmit: (e) => { e.preventDefault(); const bad = S.wrong(you); if (bad) { told(bad); (you.sign.trim() ? to : sign).focus(); return; } if (go.getAttribute('aria-disabled')) return; move(go, change); } }, a, b2, c, go, el('p', { id: 'told', role: 'status' }), el('p', { className: 'fine' }, 'The sign and the address go on a public list. One of us looks at where the door goes, and then it opens.'));
  show(`Suite ${suite}`, el('p', {}, change ? 'What would you like to change?' : S.left(suite)[1]), v.b, v.sign, el('div', { className: 'row' }, el('button', { type: 'button', className: 'quiet', onclick: () => { Object.assign(you, somebody()); offer = {}; v.paint(); fill(); } }, 'Somebody else')), tabs, picks, more, form); fill();
}
async function move(go, change) {
  const o = { ...you, sign: you.sign.trim(), back: you.back.trim(), door: S.door(you.door) }, kept = store.get(), was = go.textContent; go.setAttribute('aria-disabled', 'true'); go.textContent = change ? 'Changing it…' : 'Carrying boxes…';
  try {
    const send = change && kept?.id && kept.token ? { action: 'edit', to: S.ROOM, id: kept.id, token: kept.token, body: S.note(o) } : { action: 'append', to: S.ROOM, from: { name: 'somebody with an office', kind: 'human' }, kind: 'note', body: S.note(o) };
    const r = await fetch(LOOM, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(send) }), j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(r.status === 429 ? 'There’s a line for the elevator. Try again in ten minutes.' : 'The elevator’s stuck. Try once more?');
    const id = j.message?.id || kept?.id; store.set({ id, code: S.write(o), token: j.editToken || kept?.token }); said = [...said.filter((m) => m.id !== id), { id, seq: j.message?.seq ?? 1e9, body: S.note(o) }]; if (change) book = { ...book, in: (book.in || []).filter((t) => t.from !== id) }; you = null; sort(); draw(); done();
  } catch (e) { told(e instanceof TypeError ? 'We couldn’t reach the front desk. Try again in a minute.' : e.message); go.removeAttribute('aria-disabled'); go.textContent = was; }
}

// ---- once you're in --------------------------------------------------------------------------------------------------
const linkTo = (o) => S.HERE + '#' + (o.open ? o.suite : S.write(o));
const line = (o) => `<iframe src="https://officenoun.xyz/space/window/#${o.open ? o.suite : S.write(o)}" width="240" height="310" style="border:0" title="${o.sign.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}, suite ${o.suite}"></iframe>`;
async function copy(text, b) { const was = b.textContent; try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { told('It wouldn’t copy. Hold your finger on it to copy it yourself.'); return; } setTimeout(() => { b.textContent = was; }, 1800); }
function done() {
  const o = all.get(mine); if (!o) return; const v = look(o), moved = o.wanted && o.wanted !== o.suite, code = el('textarea', { readOnly: true, value: line(o), ariaLabel: 'The line to paste', onclick: (e) => e.target.select() });
  const c1 = el('button', { type: 'button', className: 'quiet', onclick: () => copy(linkTo(o), c1) }, 'Copy its link'), c2 = el('button', { type: 'button', className: 'quiet', onclick: () => copy(line(o), c2) }, 'Copy that line');
  show('You’re in.', el('p', {}, moved ? `Somebody got to ${o.wanted} just before you, so you’re in ${o.suite}. ` : `This is suite ${o.suite}. `, o.open ? 'Your door’s open.' : o.door ? 'The light’s on. One of us will look at where your door goes, and then it opens.' : 'The light’s on.'), v.b, v.sign,
    el('div', { className: 'row' }, c1, el('button', { type: 'button', className: 'quiet', onclick: () => save(o) }, 'Save a picture'), el('a', { className: 'quiet', target: '_blank', rel: 'noopener', href: 'https://x.com/intent/post?' + new URLSearchParams({ text: `i’ve got an office now. it’s suite ${o.suite} and the sign says “${o.sign}”.\n\nthey’re free, and there are more.`, url: linkTo(o) }) }, 'Tell people')),
    el('p', { id: 'told', role: 'status' }), el('hr'), el('h3', {}, 'Put it on your website'), el('p', { className: 'fine' }, 'Paste this line anywhere on a page. Your window turns up, with somebody working in it, and people can knock.'), code, el('div', { className: 'row' }, c2), el('hr'),
    el('div', { className: 'row' }, el('button', { type: 'button', className: 'quiet', onclick: () => edit(o.suite, { ...o, picks: { ...o.picks } }) }, 'Change something')));
}
function visit(o, stray) {
  if (o.suite === mine && !stray) return done(); const v = look(o, { quiet: !(o.open || stray) });
  show(`Suite ${o.suite}`, el('p', {}, o.open ? (o.ours ? 'This one’s ours. Knock if you like.' : 'Knock if you like.') : stray ? 'Knock if you like. The door opens once one of us has looked at where it goes.' : 'Somebody’s moving in. The sign goes up once one of us has looked at it.'), v.b, o.open || stray ? v.sign : null,
    el('div', { className: 'row' }, o.open && o.door ? el('a', { className: 'big', href: o.door, target: '_blank', rel: 'noopener nofollow ugc' }, 'Go in') : null, mine ? null : el('button', { type: 'button', className: 'quiet', onclick: () => edit(free()) }, 'Get one like it')), el('p', { id: 'told', role: 'status' }), o.open && o.door ? el('p', { className: 'fine' }, `The door goes to ${S.host(o.door)}.`) : null);
}
const free = () => { const list = S.suitesOn(floors).filter((n) => !all.has(n)); return any(list); };
function open(n) { const o = all.get(n); if (o) visit(o); else if (mine) done(); else edit(n); }

/** A picture to keep: your window, big, with the rest of the building round it. */
async function save(o) {
  const c = el('canvas', { width: 1080, height: 1350 }), x = c.getContext('2d'), k = 5, Wd = 216, Hd = 270, t = document.createElement('canvas'); t.width = Wd; t.height = Hd; const s = t.getContext('2d'), N = P.LIGHT.night; await document.fonts?.load('700 40px Jost').catch(() => {});
  s.fillStyle = N.wall; s.fillRect(0, 0, Wd, Hd); x.imageSmoothingEnabled = false; const list = S.suitesOn(floors), i = list.indexOf(o.suite), cx = 86, cy = 98;
  for (let f = -2; f <= 3; f += 1) for (let j = -2; j <= 2; j += 1) { const X0 = cx + j * 48, Y0 = cy + f * 60; s.fillStyle = N.pier; s.fillRect(X0 - 4, Y0 - 2, 4, 60); s.fillRect(X0 - 4, Y0 + 57, 52, 1); s.fillStyle = N.panel; s.fillRect(X0, Y0 + 43, 44, 13); s.fillStyle = N.deep; s.fillRect(X0, Y0 + 55, 44, 1); for (const e of [10, 21, 32]) s.fillRect(X0 + e, Y0 + 44, 1, 11); if (j || f) P.empty(s, X0, Y0, list[(i + j + f * 4 + list.length * 4) % list.length] + (j < 0 ? 100 : 0), N); }
  P.glow(s, cx, cy, o, N); P.office(s, cx, cy, o, parts, N); x.drawImage(t, 0, 0, Wd * k, Hd * k);
  const type = (text, y, size, color, weight = 700, w = 900, at = 540, align = 'center') => { do x.font = `${weight} ${size}px Jost, Futura, sans-serif`; while (x.measureText(text).width > w && (size -= 2) > 20); x.textAlign = align; x.fillStyle = color; x.fillText(text, at, y); };
  x.font = '700 52px Jost, Futura, sans-serif'; const w = Math.max(230, Math.min(900, x.measureText(o.sign).width + 76)), sy = (cy + 42) * k + 2; x.fillStyle = '#00000040'; x.fillRect(540 - w / 2 + 5, sy + 6, w, 78); x.fillStyle = '#8a5a14'; x.fillRect(540 - w / 2, sy, w, 78); x.fillStyle = '#f6d998'; x.fillRect(540 - w / 2 + 5, sy + 5, w - 10, 68); type(o.sign, sy + 56, 52, '#13204d', 700, w - 50);
  x.fillStyle = '#0b1333'; x.fillRect(0, 0, 1080, 250); type(`Suite ${o.suite}.`, 122, 84, '#fff6e2', 700, 960, 60, 'left'); type('The light’s on.', 200, 58, '#ffc53a', 700, 960, 60, 'left'); x.fillStyle = '#0b1333'; x.fillRect(0, 1240, 1080, 110); type('officenoun.xyz/space', 1312, 44, '#fff6e2', 700, 700, 60, 'left'); type('There’s space.', 1312, 38, '#8fb4ff', 500, 400, 1020, 'right');
  const f = new File([await new Promise((r) => { c.toBlob(r, 'image/png'); })], `suite-${o.suite}.png`, { type: 'image/png' });
  if (touch.matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* they changed their mind */ } return f; }
  const a = el('a', { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return f;
}

// ---- getting in ------------------------------------------------------------------------------------------------------
function arrive() {
  const h = location.hash.slice(1); if (!h) return; if (/^\d{3,4}$/.test(h) && S.real(+h)) { if (all.has(+h)) visit(all.get(+h)); else open(+h); return; }
  const o = S.read(h, parts); if (!o) return; const same = [...all.values()].find((t) => S.write({ ...t, suite: o.suite }) === S.write(o)); if (same && (same.open || same.suite === mine)) visit(same); else visit(o, true);
}
const start = () => (mine ? done() : edit(free()));
$('take').onclick = $('again').onclick = start; $('shut').onclick = () => sheet.close(); sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
sheet.addEventListener('close', () => { now?.stop(); if (location.hash) history.replaceState(null, '', location.pathname + location.search); const b = mine && document.querySelector(`[data-suite="${mine}"]`); if (b && !shown) { shown = true; b.scrollIntoView({ block: 'center' }); } });
new IntersectionObserver((e) => { $('again').hidden = e[0].isIntersecting || e[0].boundingClientRect.top > 0; }).observe($('take'));
let wait = 0, lastW = 0; addEventListener('resize', () => { if (document.documentElement.clientWidth === lastW) return; lastW = document.documentElement.clientWidth; clearTimeout(wait); wait = setTimeout(draw, 120); }); addEventListener('hashchange', arrive);
sort(); draw(); lastW = document.documentElement.clientWidth; await Promise.race([document.fonts?.ready, new Promise((r) => { setTimeout(r, 1200); })]); draw(); await news(); if (mine && !location.hash) shown = true; arrive(); life();
window.__sp = { get all() { return all; }, get mine() { return mine; }, get you() { return you; }, S, P, parts, draw, edit, open, save, free };
