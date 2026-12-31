// One window for somebody else's website. It asks our own site who's in, and that's all it asks anybody.
import { Parts } from '../../no-peeking/noun.js';
import * as S from '../suite.js';
import * as P from '../paint.js';
import { glass } from '../glass.js';

const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search);
const hour = () => { const n = Number(q.get('h')); if (q.has('h') && n >= 0 && n < 24) return n; const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const get = (u) => fetch(u).then((r) => r.json());
const [traits, book] = await Promise.all([get('/bots/build/traits.json'), get('../suites.json').catch(() => ({ in: [] }))]), parts = new Parts(traits), all = S.tenants(book, [], parts);
let L, v;

function who() {
  const h = location.hash.slice(1); if (/^\d{3,4}$/.test(h)) return all.get(+h) || null;
  const o = S.read(h, parts); if (!o) return null; const known = all.get(o.suite); return known && S.write(known) === S.write(o) ? known : { ...o, open: false };
}
function hang() {
  v?.stop(); L = P.LIGHT[P.phase(hour())]; const s = document.documentElement.style, o = who(); s.setProperty('--wall', L.wall); s.setProperty('--pier', L.pier); document.body.classList.toggle('light', !(L === P.LIGHT.night || L === P.LIGHT.dusk)); $('here').textContent = '';
  if (!o) { const c = document.createElement('canvas'), k = Math.max(2, Math.floor(Math.min(innerWidth - 12, innerHeight - 90) / 44)); c.width = 44; c.height = 42; c.style.cssText = `width:${44 * k}px;height:${42 * k}px;image-rendering:pixelated`; P.empty(c.getContext('2d'), 0, 0, 201, L); $('here').append(c); $('where').textContent = 'This one’s empty. Take it?'; $('where').href = '/space/'; $('back').hidden = $('next').hidden = true; $('along').hidden = false; return; }
  v = glass(o, parts, () => L, Math.max(88, Math.min(innerWidth - 12, (innerHeight - 92) * (44 / 42)))); v.b.title = 'Knock on the glass'; $('here').append(v.b, v.sign); document.title = `${o.sign}, suite ${o.suite} at Office Noun`;
  $('where').textContent = `suite ${o.suite}`; $('where').href = '/space/#' + (o.open ? o.suite : S.write(o)); $('where').setAttribute('aria-label', `Suite ${o.suite}, in the Office Noun building`);
  for (const [id, way, word] of [['back', -1, 'The office before this one'], ['next', 1, 'Next door']]) { const n = S.beside(all, o.suite, way), a = $(id); a.hidden = !n; if (n) { a.href = n.door; a.title = n.sign; a.setAttribute('aria-label', `${word}: ${n.sign}`); } }
  $('along').hidden = false;
}
hang(); addEventListener('hashchange', hang);
let w = innerWidth, t = 0; addEventListener('resize', () => { if (innerWidth === w && innerHeight > 200) return; w = innerWidth; clearTimeout(t); t = setTimeout(hang, 150); });
setInterval(() => { if (L !== P.LIGHT[P.phase(hour())]) hang(); }, 60000);
setInterval(() => { if (v && !document.hidden) { v.paint(1); setTimeout(() => v.paint(), 150); } }, 11000);
