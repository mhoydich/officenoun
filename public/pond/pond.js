import { address, OURS } from '../walk/day.js';
import { biggest, climbs, dollars, look, percent, splash, verdict } from './pool.js';
import { HOP, S, paint } from './scene.js';

const $ = (s) => document.querySelector(s), canvas = $('#pond'), ctx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const FROGS = {
  gold: 'gold. peru, 200–700. cleveland museum of art.', red: 'carnelian. egypt, 1540–1296 bce. cleveland museum of art.', orange: 'wood. japan, 1700s. the met.', green: 'jasper. egypt, 664–334 bce. the met.',
  turquoise: 'faience. egypt, 3100–2650 bce. the met.', blue: 'lapis lazuli. egypt, 664–332 bce. the met.', violet: 'lapis lazuli. egypt, 1300–1080 bce. the met.',
};
const TALES = [
  ['weight', 'a true weight', 'this frog weighs ten minas, about ten pounds, and it says so under its chin. a true weight, it says, and whose it was.', 'a market cap is the last price times every coin there is. nobody has put it on a scale. the pond is the part that’s really there.', 'babylon, 2000–1600 bce. the met.'],
  ['two', 'how do we get out?', 'their marsh dries up, so two frogs go looking, and find a deep well. let’s jump in, says one. and if this dries up too, says the other, how do we get out?', 'ask it before every jump. the number at the top of this page is the answer.', 'a fable of aesop’s. gold, panama, 1000–1550. cleveland museum of art.'],
  ['four', 'four, four, four', 'a man has a box of gold. the frogs in the pond keep saying four. he’s sure it’s more, so he throws some in for them to count. they still say four. he throws in the rest, and then the box.', 'never put money in to win an argument.', 'from a book of 1608. etching by giuseppe maria crespi, about 1710. the met.'],
  ['king', 'the frogs who wanted a king', 'they ask for a king and get a log. too quiet. they ask again and get a stork, and the stork eats frogs.', 'before you jump, find out who can change the rules: who can make more coins, who can freeze them, who can drain the pond.', 'london, july 14, 1789. artist unknown. the met.'],
  ['snake', 'calling in some help', 'a frog king gets thrown out for being cruel. he wants his pond back, so he goes and makes friends with a snake.', 'when somebody offers to help your coin, find out what they eat.', 'india, court of akbar, about 1560. cleveland museum of art.'],
  ['sides', 'two sides', 'an inch and a half of wood, and neither of them is losing yet.', 'every time somebody buys, somebody sells. they looked at the same pond and went the other way.', 'japan, 1800s. the met.'],
  ['branch', 'the branch', 'a man called ono no tofu watches a frog jump for a willow branch and miss, and miss, and miss, and get there. so he goes home and practices, and he’s still famous for his handwriting.', 'works for handwriting. a price doesn’t know you’re trying.', 'totoya hokkei, about 1825. the met.'],
  ['tadpole', 'one hundred thousand', 'in egypt the sign for a hundred thousand was a tadpole. so a billion coins is ten thousand tadpoles.', 'a coin isn’t cheap because the price has a lot of zeros in it. count the tadpoles.', 'egypt, 3100–2650 bce. the met.'],
];
const art = {}, load = (k, src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { art[k] = i; ok(); }; i.onerror = no; i.src = src; });
const now = { who: 'gold', deep: 8203, frog: 0, sign: '$OFFICENOUN', coin: OURS, shaped: false, start: -1e9 };
const LOW = Math.log10(5), HIGH = 7, to = (frog) => Math.round((Math.log10(frog) - LOW) / (HIGH - LOW) * 1000), from = (v) => { const n = 10 ** (LOW + v / 1000 * (HIGH - LOW)), k = 10 ** (Math.floor(Math.log10(n)) - 1); return Math.max(5, Math.round(n / k) * k); };
const state = (since) => ({ frog: now.frog, deep: now.deep, who: now.who, lost: 1 - climbs(now.frog, now.deep) / now.frog, since });
let loop = 0;
const show = (since) => { ctx.clearRect(0, 0, S, S); paint(ctx, art, { ...state(since), bare: true }); };
const draw = () => { if (!art.pond || !art[now.who]) return; cancelAnimationFrame(loop); const since = performance.now() - now.start; if (calm.matches || since > HOP + 2600) return show(1e9); show(since); loop = requestAnimationFrame(draw); };
let ear; const plop = () => { // only ever after somebody has touched the page
  if (!navigator.userActivation?.hasBeenActive || calm.matches) return;
  try { ear ??= new AudioContext(); const t = ear.currentTime + HOP / 1000, big = Math.min(1, Math.max(0, Math.log10(now.frog / now.deep / .0005) / 4)), o = ear.createOscillator(), g = ear.createGain(), hi = 720 - 480 * big; o.frequency.setValueAtTime(hi, t); o.frequency.exponentialRampToValueAtTime(hi * .34, t + .07 + .12 * big); o.frequency.exponentialRampToValueAtTime(hi * .8, t + .13 + .2 * big); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + .2 + .3 * big); o.connect(g).connect(ear.destination); o.start(t); o.stop(t + .6); } catch {}
};
const jump = () => { now.start = performance.now(); plop(); draw(); };
const tell = () => {
  const { frog, deep, sign } = now, [a, b] = verdict(frog, deep), most = biggest(deep), ours = now.coin === OURS;
  $('#fits').textContent = dollars(most); $('#whose').textContent = ours ? 'is the biggest frog that fits in our own coin’s pond. we made it, we hold some, it promises nothing.' : `is the biggest frog that fits in ${sign}’s pond.${now.shaped ? ' it has a shaped floor, so that’s a rough guess.' : ''}`;
  $('#frog').textContent = dollars(frog); const s = splash(frog, deep); $('#lands').textContent = s < .00095 ? 'the price hardly moves' : s >= 9.995 ? `the price goes up ${percent(s)}` : `the price jumps ${percent(s)}`; $('#climbs').textContent = dollars(climbs(frog, deep)); $('#verdict').textContent = `${a} ${b}`;
  canvas.setAttribute('aria-label', `A ${dollars(frog)} frog in ${sign}’s pond. ${a}`); $('#size').value = to(frog); $('#size').setAttribute('aria-valuetext', dollars(frog));
  const q = new URLSearchParams(); if (!ours) q.set('coin', now.coin); q.set('frog', Math.round(frog)); if (now.who !== 'gold') q.set('who', now.who); now.link = 'https://officenoun.xyz/pond/?' + q;
};
const pick = async (who) => { if (!FROGS[who]) return; if (!art[who]) await load(who, `f/${who}.webp`); now.who = who; $('#label').textContent = FROGS[who]; document.documentElement.style.setProperty('--thumb', `url(${new URL(`f/${who}.webp`, import.meta.url)})`); for (const b of $('#who').children) b.setAttribute('aria-pressed', b.dataset.who === who); };
const set = (frog) => { now.frog = Math.min(1e9, Math.max(1, frog)); tell(); };

for (const who of Object.keys(FROGS)) { const b = document.createElement('button'); b.type = 'button'; b.dataset.who = who; b.setAttribute('aria-label', `the ${who} frog`); b.setAttribute('aria-pressed', who === 'gold'); b.style.backgroundImage = `url(f/${who}.webp)`; b.onclick = async () => { await pick(who); tell(); jump(); }; $('#who').append(b); }
for (const [pic, name, story, so, from_] of TALES) { const a = document.createElement('article'), add = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; a.append(e); }; const i = new Image(900, 760); i.loading = 'lazy'; i.alt = `${name}: ${from_}`; i.src = `s/${pic}.jpg`; a.id = pic; a.append(i); add('h3', name); add('p', story); add('p', so, 'so'); add('small', from_); $('#tales').append(a); }

$('#size').addEventListener('input', (e) => { set(from(+e.target.value)); now.start = -1e9; draw(); }); $('#size').addEventListener('change', jump); canvas.onclick = $('#again').onclick = jump;
for (const b of $('#quick').children) b.onclick = () => { set(b.dataset.frog === 'fits' ? biggest(now.deep) : +b.dataset.frog); jump(); };
const measure = async (coin, frog) => {
  const found = await look(coin); if (!found.deep) { const e = new Error(found.curve ? 'curve' : 'dry'); throw e; }
  Object.assign(now, { coin, deep: found.deep, sign: coin === OURS ? '$OFFICENOUN' : found.sign, shaped: found.shaped }); set(frog || biggest(now.deep));
};
const SAY = { busy: 'the measuring stick is busy. try again in a minute.', curve: 'that one hasn’t got a pond yet. it’s still on its starting curve.', dry: 'we couldn’t find a pond for that one.' };
$('#ask').addEventListener('submit', async (e) => {
  e.preventDefault(); const coin = address($('#coin').value); if (!coin) { $('#note').textContent = 'that doesn’t look like a coin’s address.'; return; }
  $('#note').textContent = 'measuring…'; try { await measure(coin); $('#note').textContent = ''; $('.stage').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); jump(); } catch (err) { $('#note').textContent = SAY[err.message] || SAY.busy; }
});
const card = async () => { // the picture somebody sends
  await document.fonts.load('700 90px Jost'); const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'); g.fillStyle = '#f3efe4'; g.fillRect(0, 0, 1080, 1350);
  g.save(); g.translate(0, 190); paint(g, art, { ...state(1e9), bare: true }); g.restore(); g.fillStyle = '#1d2b2a'; const fit = (t, y, size, wide = 960) => { do g.font = `700 ${size}px Jost,sans-serif`; while (g.measureText(t).width > wide && (size -= 3) > 20); g.fillText(t, 58, y); };
  g.shadowColor = '#f3efe4'; g.shadowBlur = 26; g.letterSpacing = '-3px'; fit(`a ${dollars(now.frog)} frog`, 150, 118); fit(`in ${now.sign}’s pond.`, 262, 92); g.letterSpacing = '0px'; g.shadowBlur = 18; g.fillStyle = '#2c5f88'; fit(verdict(now.frog, now.deep)[0], 340, 58); g.shadowBlur = 0;
  g.fillStyle = '#1d2b2a'; g.font = '700 34px Jost,sans-serif'; g.fillText('what size frog fits?', 58, 1302); g.textAlign = 'right'; g.font = '500 34px Jost,sans-serif'; g.fillText('officenoun.xyz/pond', 1022, 1302); g.textAlign = 'left';
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', .92));
};
const words = () => `a ${dollars(now.frog)} frog in ${now.sign}’s pond: ${verdict(now.frog, now.deep)[0]}\n\nwhat size fits in yours?`;
$('#send').onclick = async () => { const b = $('#send'), file = new File([await card()], 'frog.jpg', { type: 'image/jpeg' }), text = `${words()} ${now.link}`; try { if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text }); else { await navigator.clipboard.writeText(text); b.textContent = 'link copied'; setTimeout(() => { b.textContent = 'send it to somebody'; }, 2200); } } catch (e) { if (e.name !== 'AbortError') { $('#note').textContent = now.link; } } };
$('#save').onclick = async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(await card()); a.download = 'frog.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); };

const q = new URLSearchParams(location.search), asked = address(' ' + (q.get('coin') || '')), size = Math.min(1e9, Math.max(0, parseFloat(q.get('frog')) || 0)), who = FROGS[q.get('who')] ? q.get('who') : 'gold';
await Promise.all([load('pond', 'pond.webp'), pick(who)]); set(size || biggest(now.deep)); jump();
measure(asked || OURS, size).then(() => { draw(); if (asked) jump(); }).catch((e) => { if (asked) { $('#coin').value = asked; $('#note').textContent = SAY[e.message] || SAY.busy; } });
window.pondCard = card;
