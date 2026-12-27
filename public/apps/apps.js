import { APPS, been, visit, watchClips, readShelf } from './list.js';
const $ = (s) => document.querySelector(s), vids = [...document.querySelectorAll('.app video')], hold = $('#hold'), seen = been();
const motion=matchMedia('(prefers-reduced-motion: reduce)'), saved=readShelf(()=>sessionStorage.getItem('office.shelf'));
let still=motion.matches||!!navigator.connection?.saveData||!!saved?.still;
const sync=watchClips(vids,v=>v.dataset.src,()=>!still);
const label=()=>{hold.hidden=false;hold.textContent=still?'let them move':'hold them still';hold.setAttribute('aria-pressed',String(still));};
const remember=()=>{try{sessionStorage.setItem('office.shelf',JSON.stringify({y:scrollY,still}));}catch{}};
hold.addEventListener('click',()=>{still=!still;label();sync();remember();});label();
motion.addEventListener('change',()=>{still=motion.matches||!!navigator.connection?.saveData;label();sync();});
window.addEventListener('pagehide',remember);
window.addEventListener('pageshow',e=>{if(!e.persisted&&saved&&!location.hash)scrollTo({top:saved.y,behavior:'instant'});});
document.querySelectorAll('.app').forEach((a) => { if (seen.includes(a.dataset.app)) { a.classList.add('been'); a.querySelector('b').setAttribute('aria-label', a.querySelector('b').textContent + ', you’ve been'); } a.addEventListener('click', () => {visit(a.dataset.app);remember();}); });
const last = APPS.find((a) => a.id === seen.at(-1));
if (last) { const p = $('#last'), a = document.createElement('a'); a.href = last.url; a.textContent = last.name; p.replaceChildren('last time you were in ', a, seen.length < APPS.length ? '. there are ' + (APPS.length - seen.length) + ' you haven’t opened.' : '. that’s all twelve.'); }
const tabs = [...document.querySelectorAll('.pick a')], where = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) tabs.forEach((t) => t.hash === '#' + e.target.id ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')); }), { rootMargin: '-35% 0px -60% 0px' });
document.querySelectorAll('section').forEach((s) => where.observe(s));
