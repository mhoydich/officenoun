// One window, large, with its sign. The building and the ones on other people's websites both use this.
import * as P from './paint.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** Knock on it and the sign turns round for a bit. `o` can change; call paint() and say() after. */
export function glass(o, parts, light, wide, { quiet = false } = {}) {
  const dpr = Math.min(4, window.devicePixelRatio || 1), k = Math.max(2, Math.floor((wide * dpr) / 44)), c = document.createElement('canvas'), x = c.getContext('2d'); let timers = [];
  c.width = 44 * k; c.height = 42 * k; c.style.width = c.width / dpr + 'px'; c.style.height = c.height / dpr + 'px';
  const paint = (hop = 0) => { x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, 44, 42); P.office(x, 0, 0, o, parts, light(), { hop: calm.matches ? 0 : hop }); }; paint();
  const b = document.createElement('button'), sign = document.createElement('p'), face = document.createElement('span'); b.type = 'button'; b.id = 'look'; b.setAttribute('aria-label', quiet ? 'The window' : 'Knock on the glass'); b.append(c); sign.id = 'sign'; sign.setAttribute('role', 'status'); sign.append(face);
  const front = () => o.sign || 'your sign', stop = () => { timers.forEach(clearTimeout); timers = []; }, later = (ms, f) => timers.push(setTimeout(f, ms));
  const turn = (t, back) => { sign.classList.add('turn'); later(calm.matches ? 0 : 170, () => { face.textContent = t; sign.classList.toggle('back', back); sign.classList.remove('turn'); }); };
  const say = () => { stop(); sign.classList.remove('back', 'turn'); face.textContent = front(); }; say();
  const knock = () => { stop(); b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap'); paint(2); [[130, 0], [260, 1], [390, 0]].forEach(([ms, hop]) => later(ms, () => paint(hop))); later(330, () => turn(o.back || 'Come in.', true)); later(5400, () => turn(front(), false)); };
  if (!quiet) b.addEventListener('click', knock);
  return { b, sign, paint, say, stop, knock };
}
