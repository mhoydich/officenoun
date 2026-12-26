import { APPS, been, visit } from './list.js';
const $ = (s) => document.querySelector(s), vids = [...document.querySelectorAll('.app video')], hold = $('#hold'), seen = been();
let still = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
const inView = new Set(), play = (v) => { if (still || document.hidden) return; if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); };
const eye = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { inView.add(e.target); play(e.target); } else { inView.delete(e.target); e.target.pause(); } }), { threshold: .25 });
vids.forEach((v) => eye.observe(v)); document.addEventListener('visibilitychange', () => inView.forEach((v) => document.hidden ? v.pause() : play(v)));
const label = () => { hold.hidden = false; hold.textContent = still ? 'let them move' : 'hold them still'; hold.setAttribute('aria-pressed', String(still)); };
hold.addEventListener('click', () => { still = !still; label(); inView.forEach((v) => still ? v.pause() : play(v)); }); label();
document.querySelectorAll('.app').forEach((a) => { if (seen.includes(a.dataset.app)) { a.classList.add('been'); a.querySelector('b').setAttribute('aria-label', a.querySelector('b').textContent + ', you’ve been'); } a.addEventListener('click', () => visit(a.dataset.app)); });
const last = APPS.find((a) => a.id === seen.at(-1));
if (last) { const p = $('#last'), a = document.createElement('a'); a.href = last.url; a.textContent = last.name; p.replaceChildren('last time you were in ', a, seen.length < APPS.length ? '. there are ' + (APPS.length - seen.length) + ' you haven’t opened.' : '. that’s all twelve.'); }
const tabs = [...document.querySelectorAll('.pick a')], where = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) tabs.forEach((t) => t.hash === '#' + e.target.id ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')); }), { rootMargin: '-35% 0px -60% 0px' });
document.querySelectorAll('section').forEach((s) => where.observe(s));
