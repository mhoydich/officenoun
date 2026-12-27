import { W, H, LIGHT, hill, painting, furniture, varnish, clamp, mix } from './paint.js';
import { CAST, KIND, OURS, address, coin, drawn, kind, moved, pack, seedOf, unpack } from './day.js';
const $ = (id) => document.getElementById(id), under = $('under'), over = $('over'), u = under.getContext('2d', { willReadFrequently: true }), o = over.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), q = new URLSearchParams(location.search), CELL = 6; let day = null, run = 0, line = [], sketching = false, state = 'blank';
const rnd = (() => { let s = seedOf(Date.now()); return () => ((s = Math.imul(s ^ (s >>> 13), 0x5bd1e995) + 0x3c6ef372 | 0) >>> 0) / 4294967296; })();
const say = (t, quiet) => { $('say').textContent = t; $('say').classList.toggle('quiet', !!quiet); }, date = (d = new Date()) => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }).toLowerCase();

/* the cast: whole Nouns, off their gray squares */
const cast = {}; function noun(i) { return cast[i] ??= (async () => { const svg = new DOMParser().parseFromString(await (await fetch(`/nouns/${CAST[i]}.svg`)).text(), 'image/svg+xml'), c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); [...svg.querySelectorAll('rect')].slice(1).forEach((r) => { x.fillStyle = r.getAttribute('fill'); x.fillRect(...['x', 'y', 'width', 'height'].map((k) => r.getAttribute(k) / 10)); }); return c; })(); }
const SHADE = { night: ['#0f1a42', .24], gold: ['#ff9f6a', .1], rose: ['#b58ab8', .08], storm: ['#2f4763', .1] }, tinted = new WeakMap();
function lit(who, light) { const t = tinted.get(who) ?? tinted.set(who, {}).get(who); return t[light] ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.drawImage(who, 0, 0); if (SHADE[light]) { x.globalCompositeOperation = 'source-atop'; [x.fillStyle, x.globalAlpha] = SHADE[light]; x.fillRect(0, 0, 32, 32); } return c; })(); }
const fonts = Promise.all(['700 90px Jost', '500 32px Jost'].map((f) => document.fonts.load(f, 'a$'))).catch(() => {});

/* a clean canvas, primed, with a pencil on it */
let primed = null;
function prime() {
  if (!primed) { primed = document.createElement('canvas'); primed.width = W; primed.height = H; const x = primed.getContext('2d'); x.fillStyle = '#f3ead6'; x.fillRect(0, 0, W, H); const im = x.getImageData(0, 0, W, H), d = im.data; for (let y = 0; y < H; y++) for (let k = 0; k < W; k++) { const i = (y * W + k) * 4, e = ((k % 6 < 3) === (y % 6 < 3) ? 3 : -3) + (rnd() - .5) * 7; d[i] += e; d[i + 1] += e; d[i + 2] += e; } x.putImageData(im, 0, 0); }
  u.drawImage(primed, 0, 0);
}
function blank() {
  run++; day = null; state = 'blank'; line = []; document.body.dataset.state = 'blank'; o.clearRect(0, 0, W, H); prime();
  over.setAttribute('aria-label', 'A blank canvas. Draw your day across it, or pick one of the days underneath.');
}
const pencil = (c, a, b, w = 5) => { for (let k = 0; k < 3; k++) { c.strokeStyle = `rgba(38,40,66,${.22 + rnd() * .3})`; c.lineWidth = w * (.4 + rnd() * .6); c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0] + (rnd() - .5) * 3, a[1] + (rnd() - .5) * 3); c.lineTo(b[0] + (rnd() - .5) * 3, b[1] + (rnd() - .5) * 3); c.stroke(); } };

/* everything that moves, and the words: drawn over the finished painting */
async function dress(c, d, ridge, spots, x, t, home) {
  const L = LIGHT[d.light], who = await noun(d.who), [wx, wy, ww, wh] = spots.window, warm = home ? 1 : .82, g = c.createRadialGradient(wx + ww / 2, wy + wh / 2, 6, wx + ww / 2, wy + wh / 2, 120);
  g.addColorStop(0, `rgba(${L.glow},${.55 * warm})`); g.addColorStop(1, `rgba(${L.glow},0)`); c.fillStyle = g; c.fillRect(wx - 130, wy - 110, 300, 270); c.fillStyle = `rgb(${L.glow})`; c.fillRect(wx, wy, ww, wh); c.fillStyle = `rgb(${L.wood})`; c.fillRect(wx + ww / 2 - 2, wy, 4, wh); c.fillRect(wx, wy + wh / 2 - 2, ww, 4);
  for (let k = 0; k < 7; k++) { const p = (t / 7000 + k / 7) % 1, r = 12 + p * 34, px = spots.pot[0] - p * p * 90 + Math.sin(t / 1500 + k * 2) * 7 * p, py = spots.pot[1] - p * 150, m = c.createRadialGradient(px, py, 0, px, py, r), al = .5 * Math.sin(Math.min(1, p * 4) * Math.PI / 2) * (1 - p) * (d.light === 'night' ? .6 : 1); m.addColorStop(0, `rgba(255,250,238,${al})`); m.addColorStop(1, 'rgba(255,250,238,0)'); c.fillStyle = m; c.fillRect(px - r, py - r, r * 2, r * 2); }
  const y = ridge.at(x) + 9, step = home ? 0 : Math.abs(Math.sin(x / 19)) * 11, S = CELL * 32; c.fillStyle = `rgba(${L.dark},.38)`; c.beginPath(); c.ellipse(x, y + 2, 66 - step, 12, Math.atan2(ridge.slope(x), 1), 0, 7); c.fill();
  c.imageSmoothingEnabled = false; c.drawImage(lit(who, d.light), Math.round(x - S / 2), Math.round(y - S - step), S, S);
  words(c, d, L);
}
function words(c, d, L) {
  const soft = `rgba(${L.dark},.62)`, put = (t, x, y, f, a = 1) => { c.font = f; c.shadowColor = soft; c.shadowBlur = 16; c.shadowOffsetY = 2; c.fillStyle = L.ink; c.globalAlpha = a; c.fillText(t, x, y); c.fillText(t, x, y); c.shadowBlur = 0; c.shadowOffsetY = 0; c.globalAlpha = 1; }; c.textBaseline = 'alphabetic'; c.letterSpacing = '-3px';
  KIND[d.kind].say.forEach((t, i) => put(t, 62, 150 + i * 88, '700 92px Jost')); c.letterSpacing = '0px';
  put(d.sign ? `${d.sign}, ${moved(d.change)} ${d.when ?? 'in 24 hours'}` : d.when ?? date(), 66, 296, '500 35px Jost'); c.textAlign = 'right'; put('@officenoun', W - 62, 66, '500 28px Jost', .92); c.textAlign = 'left';
}

/* the pencil first. your own line slides over to where the hill is going to be; a coin's gets drawn from the left */
function sketch(d, ridge, me) {
  const T = d.ys ? 420 : 900, T0 = performance.now(), ease = (t) => t * t * (3 - 2 * t), path = (c, t) => { const last = d.ys ? W : W * t; let a = null; for (let x = 0; x <= last; x += 12) { const y = ridge.at(x), b = [x, d.ys ? mix(d.ys[Math.min(39, Math.round(x / W * 39))] * H, y, t) : y]; if (a) pencil(c, a, b, 9); a = b; } };
  return new Promise((ok) => { const go = () => { if (me !== run) return ok(); const t = clamp((performance.now() - T0) / T); o.clearRect(0, 0, W, H); if (t < 1) { path(o, ease(t)); requestAnimationFrame(go); } else { path(u, 1); ok(); } }; requestAnimationFrame(go); });
}

const START = 104, stop = (ridge) => ridge.end - 40;
async function paint(d, quick = false) {
  const me = ++run; day = d; state = 'painting'; document.body.dataset.state = state; if (!d.ys) o.clearRect(0, 0, W, H); say('painting it'); $('note').hidden = !(d.coin === OURS);
  const ridge = hill(d.points, d.rise), jobs = painting(u, ridge, d.light, d.seed); day.ridge = ridge; await Promise.all([fonts, noun(d.who)]); if (me !== run) return;
  const still = quick || calm.matches; let i = 0; prime(); if (!still) await sketch(d, ridge, me); if (me !== run) return;
  if (still) while (i < jobs.length) jobs[i++](); else await new Promise((ok) => { const T0 = performance.now(), go = () => { if (me !== run) return ok(); const want = Math.min(jobs.length, Math.ceil((performance.now() - T0) / 4300 * jobs.length)), t = performance.now(); while (i < want && performance.now() - t < 24) jobs[i++](); i < jobs.length ? requestAnimationFrame(go) : ok(); }; requestAnimationFrame(go); });
  if (me !== run) return; day.spots = furniture(u, ridge, d.light, d.seed); varnish(u, d.seed); state = 'done'; document.body.dataset.state = state;
  const told = KIND[d.kind].say.join(' '); say(told, true); over.setAttribute('aria-label', `An oil painting. ${told} A whole Noun with a ${CAST[d.who]} for a head walks along a hill by the sea to a small house with a light on. ${d.sign ? `The hill is ${d.sign}, ${moved(d.change)}.` : 'The hill is the day somebody drew.'}`);
  if (still) { o.clearRect(0, 0, W, H); await dress(o, d, ridge, day.spots, spot(d), 1500, false); document.body.dataset.ready = 1; return; }
  let x = START, last = performance.now(); const walk = async () => { if (me !== run) return; const t = performance.now(), dt = Math.min(50, t - last); last = t; const home = x >= stop(ridge); if (!home) x = Math.min(stop(ridge), x + dt * .092 * clamp(1 + ridge.slope(x) * 1.15, .42, 1.9)); if (!document.hidden) { o.clearRect(0, 0, W, H); await dress(o, d, ridge, day.spots, x, t, home); } document.body.dataset.home = +home; requestAnimationFrame(walk); }; requestAnimationFrame(walk);
}
/* for a picture to keep: somewhere near the middle, on the flattest bit of path, so nobody's hanging off a slope */
const spot = (d) => { let best = [9, 0]; for (let f = .36; f <= .74; f += .01) { const x = mix(START, stop(d.ridge), f), tilt = Math.max(...[-44, -24, 24, 44].map((k) => Math.abs(d.ridge.at(x + k) - d.ridge.at(x)))) / 44 + Math.abs(f - .55) * .4; if (tilt < best[0]) best = [tilt, x]; } return best[1]; };

/* your finger */
const at = (e) => { const r = over.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)]; };
over.addEventListener('pointerdown', (e) => { if (e.button) return; if (state !== 'blank') return; sketching = true; line = [at(e)]; over.setPointerCapture(e.pointerId); document.body.dataset.drawing = 1; });
over.addEventListener('pointermove', (e) => { if (!sketching) return; for (const p of (e.getCoalescedEvents?.() ?? []).concat(e).map(at)) { const a = line[line.length - 1]; if (Math.hypot(p[0] - a[0], p[1] - a[1]) < .004) continue; pencil(o, [a[0] * W, a[1] * H], [p[0] * W, p[1] * H], 9); line.push(p); } });
const lift = (e) => { if (!sketching) return; sketching = false; delete document.body.dataset.drawing; const d = drawn(line, seedOf(line.length + '' + line[0]) % 10); if (!d) { if (line.length > 2) say('a bit longer. all the way across, morning to night.'); o.clearRect(0, 0, W, H); return; } show(d); };
over.addEventListener('pointerup', lift); over.addEventListener('pointercancel', () => { sketching = false; delete document.body.dataset.drawing; o.clearRect(0, 0, W, H); });
function show(d) { $('back').hidden = true; if (!d.coin) history.replaceState(null, '', '#' + pack(d)); else history.replaceState(null, '', '?coin=' + d.coin); paint(d); under.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }

/* or just say how it was */
const wob = (i, a) => Math.sin(i / 2.7 + a) * .05 + Math.sin(i / 1.3 + a * 3) * .025, SAID = { bad: (t, i, a) => 1 - t + wob(i, a), good: (t, i, a) => t + wob(i, a), ordinary: (t, i, a) => .5 + wob(i, a) * .4, back: (t, i, a) => Math.abs(t - .5) * 1.7 + wob(i, a), lunch: (t, i, a) => 1 - Math.abs(t - .45) * 1.8 + wob(i, a) };
document.querySelectorAll('[data-day]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.day, a = rnd() * 9; show(drawn(Array.from({ length: 40 }, (_, i) => [i / 39, .75 - SAID[k](i / 39, i, a) * .3]), Math.floor(rnd() * 10))); }));
$('again').addEventListener('click', () => { history.replaceState(null, '', location.pathname); $('back').hidden = true; blank(); say(''); });
$('other').addEventListener('click', () => { if (!day) return; day.who = (day.who + 1) % 10; noun(day.who); if (!day.coin) history.replaceState(null, '', '#' + pack(day)); });

/* or a coin's day */
async function borrow(text, el, how = show) {
  const a = address(text.trim()); if (!a) return say("that isn't a coin's address. it's the long one, letters and numbers."); if (el) el.disabled = true; say('looking up its day');
  try { how(await coin(a)); } catch (e) {
    if (e.message === 'busy' && a === OURS && (await days).length) return old((await days).at(-1).day);
    say(e.message === 'missing' ? "couldn't find that one trading anywhere." : 'the prices are busy right now. try again in a minute.');
  } finally { if (el) el.disabled = false; }
}
$('coin').addEventListener('submit', (e) => { e.preventDefault(); borrow($('ca').value, $('coin').querySelector('button')); });

/* a picture to keep */
async function picture() { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(under, 0, 0); await dress(x, day, day.ridge, day.spots, spot(day), 1500, false); return new Promise((ok) => c.toBlob(ok, 'image/jpeg', .93)); }
const link = () => day.old ? `${location.origin}/walk/?day=${day.old}` : day.coin ? `${location.origin}/walk/?coin=${day.coin}` : `${location.origin}/walk/#${pack(day)}`;
$('save').addEventListener('click', async () => { if (state !== 'done') return; const a = document.createElement('a'); a.href = URL.createObjectURL(await picture()); a.download = 'the-walk-home.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); say('saved.'); });
$('send').addEventListener('click', async () => {
  if (state !== 'done') return; const text = KIND[day.kind].say.join(' ') + (day.coin ? '' : ' how was yours?'), url = link();
  try { const f = new File([await picture()], 'the-walk-home.jpg', { type: 'image/jpeg' }), all = { text: text + ' ' + url, files: [f] }; if (navigator.canShare?.(all)) return await navigator.share(all); if (navigator.share) return await navigator.share({ text, url }); await navigator.clipboard.writeText(url); say("link copied. they'll see it get painted."); } catch (e) { if (e.name !== 'AbortError') say(url); }
});

const sent = unpack(location.hash), days = fetch('days.json').then((r) => r.json()).catch(() => []);
days.then((list) => { const box = $('days'); list.slice().reverse().forEach((d) => { const a = document.createElement('a'), i = new Image(), b = document.createElement('b'), s = document.createElement('span'); a.href = '?day=' + d.day; i.src = `days/${d.day}.jpg`; i.alt = ''; i.width = 432; i.height = 540; i.loading = 'lazy'; b.textContent = date(new Date(d.day + 'T12:00')); s.textContent = moved(d.change); a.append(i, b, s); box.append(a); }); });
const old = async (n) => { const d = (await days).find((x) => x.day === n); if (!d) return blank(); const points = [...d.line].map((c) => parseInt(c, 36) / 35); paint({ points, rise: d.rise, kind: d.kind, light: KIND[d.kind].light, change: d.change, coin: OURS, sign: '$OFFICENOUN', who: 0, seed: seedOf(d.day), old: d.day, when: 'on ' + date(new Date(d.day + 'T12:00')) }, q.has('still')); };
if (sent) { $('back').hidden = false; paint(sent, q.has('still')); } else if (q.get('day')) old(q.get('day')); else if (address(q.get('coin') || '')) { blank(); borrow(q.get('coin'), null, (d) => paint(d, q.has('still'))); } else blank();
