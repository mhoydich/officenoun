import { FACES, LETTERS, MONTHS, mood, nextEmpty, readYear, words, writeYear } from './moods.js';
import { W, draw, place } from './card.js';
const $ = (id) => document.getElementById(id), main = $('year'), card = $('card'), API = 'https://pointcast.xyz/api/year', HOME = 'https://officenoun.xyz/year/';
const keep = { get(k) { try { return localStorage.getItem('year:' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('year:' + k, v); } catch { /* private window */ } } };
const prints = {}, small = (l) => `t/${l}.webp`;
let year = Array(12).fill(''), now = 0, mine = true, wait;

const link = () => HOME + '?y=' + writeYear(year);
const load = (l) => prints[l] || (wait = wait || {}, wait[l] || (wait[l] = new Promise((done) => { const m = new Image(); m.onload = () => { prints[l] = m; done(); }; m.onerror = done; m.src = `f/${l}.webp`; })));
async function sheet() {
  draw(card, year, prints, { mine, now }); await Promise.all([...new Set(year.filter(Boolean))].map(load)); await (document.fonts?.ready); draw(card, year, prints, { mine, now });
  card.setAttribute('aria-label', year.some(Boolean) ? `${mine ? 'my' : 'a'} 2026, by rembrandt. ` + MONTHS.map((m, i) => (year[i] ? `${m}: ${mood(year[i])}.` : `${m}: not picked yet.`)).join(' ') : 'An empty sheet with a frame for each month.');
}

/* what it says when it's finished */
const UP = 'bilmnk', DOWN = 'cdefgp';
export function reading(y) {
  const n = {}; for (const l of y) n[l] = (n[l] || 0) + 1; const [top, most] = Object.entries(n).sort((a, b) => b[1] - a[1])[0], naps = (n.j || 0) + (n.k || 0), up = (l) => UP.includes(l), down = (l) => DOWN.includes(l);
  if (most === 12) return `twelve months of “${mood(top)}”. that’s commitment.`;
  if (naps >= 4) return `you were asleep for ${['four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][naps - 4]} of them. good.`;
  if (most >= 5) return `mostly “${mood(top)}”. it’s written down now.`;
  if (down(y[0]) && up(y[11])) return 'look at that. it got better.';
  if (up(y[0]) && down(y[11])) return 'it started so well. there’s another one on friday.';
  if (up(y[0]) && up(y[11])) return 'good at both ends. we won’t ask about the middle.';
  if (Object.keys(n).length >= 11) return 'nearly a different face every month. that’s a lot of face.';
  if (down(y[0]) && down(y[11])) return 'well, that’s that one done. the next one’s blank.';
  return 'that’s a year, all right.';
}

function strip() {
  $('strip').replaceChildren(...MONTHS.map((m, i) => {
    const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', year[i] ? `${m}: ${mood(year[i])}. change it` : m); if (i === now) b.setAttribute('aria-current', 'true');
    if (year[i]) { const im = new Image(); im.src = small(year[i]); im.alt = ''; b.append(im); } b.append(m[0]); b.addEventListener('click', () => ask(i)); li.append(b); return li;
  }));
}
function ask(i) {
  now = i; main.dataset.at = 'picking'; const h = $('month'); h.textContent = MONTHS[i]; h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); $('how').textContent = i === 11 ? 'how’s it going?' : 'how was it?';
  for (const b of $('tray').children) b.setAttribute('aria-pressed', String(b.dataset.face === year[i])); $('lucky').parentElement.hidden = nextEmpty(year) < 0; strip(); sheet();
}
function pick(l) {
  year[now] = l; keep.set('so-far', year.map((x) => x || '-').join('')); const next = year.findIndex((x, i) => !x && i > now), go = next >= 0 ? next : nextEmpty(year); if (go < 0) finish(); else ask(go);
}
function finish(tell = true) {
  now = -1; main.dataset.at = 'done'; const y = writeYear(year); if (mine) { keep.set('mine', y); keep.set('so-far', ''); }
  $('said').textContent = mine ? reading(year) : 'somebody’s been through their whole year and sent it to you.'; $('fix').hidden = !mine; $('over').textContent = mine ? 'start again' : 'or just look at theirs a bit longer';
  $('send').textContent = mine ? 'send it to somebody' : 'now do yours'; for (const id of ['save', 'copy', 'post', 'over']) $(id).hidden = !mine;
  $('post').href = 'https://x.com/intent/post?' + new URLSearchParams({ text: words(year) + '\n', url: link() }); history.replaceState(null, '', '?y=' + y); sheet(); if (mine) scrollTo({ top: 0 }); if (mine && tell) count(y);
}
function restart() { year = Array(12).fill(''); mine = true; history.replaceState(null, '', location.pathname); scrollTo({ top: 0 }); ask(0); }

const file = () => new Promise((done) => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; draw(c, year, prints, { mine: true }); c.toBlob((b) => done(b && new File([b], 'my-2026-by-rembrandt.png', { type: 'image/png' })), 'image/png'); });
const tell = (id, text) => { const b = $(id), was = b.dataset.was || (b.dataset.was = b.textContent); b.textContent = text; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = was; }, 2200); };
async function copy(id, text) { try { await navigator.clipboard.writeText(text); tell(id, 'copied'); } catch { tell(id, 'couldn’t copy it, sorry'); } }
$('send').addEventListener('click', async () => {
  if (!mine) return restart(); await sheet(); const f = await file(), all = { files: [f], text: 'my 2026, by rembrandt. ' + link() };
  if (f && navigator.canShare?.(all)) { try { await navigator.share(all); return; } catch (e) { if (e.name === 'AbortError') return; } }
  copy('send', link());
});
$('save').addEventListener('click', async () => { await sheet(); const f = await file(); if (!f) return tell('save', 'couldn’t save it, sorry'); const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); tell('save', 'saved'); });
$('copy').addEventListener('click', () => copy('copy', words(year, link())));
$('fix').addEventListener('click', () => ask(11)); $('over').addEventListener('click', restart);
$('lucky').addEventListener('click', () => { const bag = [...LETTERS].sort(() => Math.random() - .5); year = year.map((l) => l || bag.pop()); finish(); });
card.addEventListener('click', (e) => { if (!mine) return; const r = card.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * W / r.width, i = MONTHS.findIndex((_, n) => { const p = place(n); return x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + 316; }); if (i >= 0) ask(i); });

$('tray').append(...LETTERS.map((l) => { const b = document.createElement('button'), im = new Image(); b.type = 'button'; b.dataset.face = l; im.src = small(l); im.alt = FACES[l][1]; im.decoding = 'async'; b.append(im, FACES[l][0]); b.addEventListener('click', () => pick(l)); return b; }));

/* everybody's year: twelve letters go over, no name, and the counts come back */
function everybody(d) {
  if (!d?.ok || !(d.sheets >= 5) || !readYear((d.most || []).join(''))) return; $('all').hidden = false; $('many').textContent = `${d.sheets.toLocaleString('en-US')} sheets so far. this is what most of them say.`;
  $('most').replaceChildren(...d.most.map((l, i) => { const li = document.createElement('li'), im = new Image(), b = document.createElement('b'); im.src = small(l); im.alt = ''; b.textContent = mood(l); li.append(im, b, MONTHS[i]); return li; }));
}
async function count(y) {
  try { const again = keep.get('counted'), r = await fetch(API, again ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ y }) }); if (r.ok) { keep.set('counted', '1'); everybody(await r.json()); } } catch { /* the page works without it */ }
}

const q = new URLSearchParams(location.search).get('y'), sent = readYear(q), saved = keep.get('so-far');
if (sent) { year = sent; mine = keep.get('mine') === q; finish(false); fetch(API).then((r) => r.ok && r.json()).then(everybody).catch(() => {}); }
else { if (/^[a-p-]{12}$/.test(saved || '') && saved.includes('-')) year = [...saved].map((l) => (l === '-' ? '' : l)); ask(Math.max(0, nextEmpty(year))); fetch(API).then((r) => r.ok && r.json()).then(everybody).catch(() => {}); }
