/* The piece at the end of an app: what's next door, and a way to send to somebody.
   <script type="module" src="/apps/next.js" data-app="sit"></script> */
import { APPS, visit, nextDoor, watchClips } from './list.js';
const id = document.querySelector('script[data-app]')?.dataset.app, here = APPS.find((a) => a.id === id);
if (here) {
  visit(id);
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('./next.css', import.meta.url).href; document.head.append(css);
  const next = nextDoor(id), at = (f) => new URL('./clips/' + f, import.meta.url).href;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const box = el('aside', 'nd'); box.setAttribute('aria-label', 'What to open next');
  const door = el('a', 'nd-door'); door.href = next ? next.url : '/apps/';
  if (next) {
    const pic = el('video', 'nd-pic'); Object.assign(pic, { muted: true, loop: true, playsInline: true, preload: 'none', poster: at(next.id + '.jpg') }); pic.setAttribute('aria-hidden', 'true'); pic.tabIndex = -1;
    door.append(pic); door.addEventListener('click', () => visit(next.id));
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const sync=watchClips([pic],()=>at(next.id+'.mp4'),()=>!motion.matches&&!navigator.connection?.saveData);
    motion.addEventListener('change',sync);
  }
  const words = el('span', 'nd-words'); words.append(el('span', 'nd-kick', next ? 'next door' : 'that was all twelve'), el('b', '', next ? next.name : 'thanks for looking round.'), el('span', 'nd-line', next ? next.line : 'they’re all still open.')); door.append(words);
  const row = el('div', 'nd-row'), send = el('button', 'nd-btn', 'send to somebody'), all = el('a', 'nd-btn nd-quiet', 'all twelve'); send.type = 'button'; all.href = '/apps/';
  const said = el('span', 'nd-said'); said.setAttribute('role', 'status');
  send.addEventListener('click', async () => {
    const url = location.href;
    try { if (navigator.share) { await navigator.share({ title: here.name, text: here.line, url }); said.textContent='shared.'; return; } } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); said.textContent = 'copied. paste it to them.'; } catch { const field=el('textarea','nd-copy');field.value=url;field.readOnly=true;field.setAttribute('aria-label','link to this app');said.replaceChildren(field);field.focus();field.select(); }
  });
  row.append(send, all, said); box.append(door, row); document.body.append(box);
}
