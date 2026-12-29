// type something, pick a place, get it back with a garden round it. nothing's sent anywhere.
const PLACES = {
  meadow: { ground: ['🌾', '🌿', '🌱'], star: ['🐇', '🐝', '🦋', '🐞'], more: ['🌼', '🌷', '🌻'] },
  pond: { ground: ['🌿', '🌾', '🌱'], star: ['🐸', '🦆', '🐢', '🦢'], more: ['🪷', '🍃', '🐟'] },
  woods: { ground: ['🌲', '🌳', '🌿'], star: ['🦊', '🦉', '🦔', '🦌'], more: ['🍄', '🍂', '🌰'] },
  beach: { ground: ['🌊', '🌊', '🌴'], star: ['🦀', '🐋', '🐬', '🐙'], more: ['🐚', '☀️', '⛵'] },
  desert: { ground: ['🌵', '🪨', '🌵'], star: ['🦎', '🐍', '🐫', '🦂'], more: ['☀️', '🌼', '🌙'] },
  garden: { ground: ['🪴', '🌿', '🌱'], star: ['🐌', '🐈', '🐦', '🐝'], more: ['🌹', '🍓', '🍅'] },
  night: { ground: ['🌲', '✨', '🌲'], star: ['🦉', '🦇', '🐺', '🐈\u200d⬛'], more: ['🌙', '⭐', '☁️'] },
};
const HOW = { sprig: 'Just a sprig', line: 'A line underneath', frame: 'Top and bottom', trail: 'Growing at the end' };
export function decorate(text, place, how, seed = 0) {
  const p = PLACES[place], at = (a, i) => a[(seed + i) % a.length], t = text.trim();
  const row = (n) => { const r = Array.from({ length: n }, (_, i) => at(p.ground, i)); r[2 + (seed % (n - 3))] = at(p.star, 0); r[n - 1 - (seed % 2)] = at(p.more, 0); return r.join(''); };
  if (!t) return '';
  if (how === 'sprig') return `${t} ${at(p.ground, 1)}${at(p.star, 0)}`;
  if (how === 'trail') return `${t}\n\n${at(p.ground, 0)} ${at(p.more, 0)} ${at(p.star, 0)}`;
  if (how === 'line') return `${t}\n\n${row(8)}`;
  return `${row(8)}\n\n${t}\n\n${row(8).split('').length ? [...new Intl.Segmenter().segment(row(8))].map((s) => s.segment).reverse().join('') : ''}`;
}
if (typeof document !== 'undefined') {
  const $ = (id) => document.getElementById(id); let place = 'meadow', how = 'line', seed = 0;
  const draw = () => { const s = decorate($('txt').value, place, how, seed); $('out').value = s; $('x').href = 'https://x.com/intent/post?text=' + encodeURIComponent(s); $('ok').textContent = ''; };
  const radios = (box, names, now, set) => { for (const [v, label] of names) { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'radio'; i.name = box; i.value = v; i.checked = v === now; i.onchange = () => { set(v); draw(); }; l.append(i, label); $(box).append(l); } };
  radios('place', Object.keys(PLACES).map((k) => [k, k[0].toUpperCase() + k.slice(1)]), place, (v) => { place = v; });
  radios('how', Object.entries(HOW), how, (v) => { how = v; });
  $('txt').oninput = draw; $('again').onclick = () => { seed += 1; draw(); };
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText($('out').value); $('ok').textContent = 'Copied.'; } catch { $('out').select(); $('ok').textContent = 'It’s selected. Press copy.'; } };
  draw();
}
