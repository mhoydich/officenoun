// CC0. All onsets are scene seconds. No wall clock or mutable simulation.
export const seconds = 780;
export const MIDNIGHT = 600;
export const size = Object.freeze({ w: 1280, h: 720 });
export const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export function time(t) { return Number.isFinite(t) ? clamp(t, 0, seconds) : 0; }
function clean(value, fallback, limit) {
  return typeof value === 'string' ? Array.from(value.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, limit).join('').toLowerCase() : fallback;
}
export function options(input = {}) {
  input = input && typeof input === 'object' ? input : {};
  const year = Number(input.year ?? 2027);
  return Object.freeze({ city: clean(input.city, '', 48), year: Number.isInteger(year) && year >= 1000 && year <= 9999 ? year : 2027, hello: clean(input.hello, 'happy new year.', 72) });
}
export function addressOptions(search) {
  const p = new URLSearchParams(search);
  return options(Object.fromEntries(['city', 'year', 'hello'].filter(k => p.has(k)).map(k => [k, p.get(k)])));
}
export const guests = Object.freeze([
  { day: 21, at: 35, x: 335, gift: 'cup' },
  { day: 32, at: 112, x: 465, gift: 'orange' },
  { day: 43, at: 205, x: 595, gift: 'paper' },
  { day: 54, at: 300, x: 725, gift: 'flower' },
  { day: 65, at: 405, x: 855, gift: 'biscuit' },
  { day: 76, at: 510, x: 985, gift: 'ribbon' },
].map(Object.freeze));
// Voice line, transposed from F to C: Graham, The Songs of Scotland, vol. II
// (Wood & Co., 1849), pp. 36–37; see README. Durations are quarter notes.
const verse = [
  [55,.5], [60,.75],[60,.25],[60,.5],[64,.5], [62,.75],[60,.25],[62,.5],[64,.5],
  [60,.5],[60,.5],[64,.5],[67,.5], [69,1.5],[69,.5],
  [67,.75],[64,.25],[64,.5],[60,.5], [62,.75],[60,.25],[62,.5],[64,.5],
  [60,.75],[57,.25],[57,.5],[55,.5], [60,1.5],
];
const chorus = [
  [69,.5], [67,.25],[64,.75],[64,.5],[67,.5], [69,.75],[67,.25],[69,.5],[72,.5],
  [67,.25],[64,.75],[64,.5],[67,.5], [69,1.5],[72,.5],
  [67,.5],[64,.5],[64,.5],[60,.5], [62,.75],[60,.25],[62,.5],[64,.5],
  [60,.25],[57,.75],[57,.5],[55,.5], [60,1.5],
];
function makeEvents() {
  const out = [];
  const add = (kind, at, duration, gain = 0, midi = 60, pan = 0, extra = {}) => out.push({ kind, at, duration, gain, midi, pan, ...extra });
  for (let at = 1; at <= 600; at++) add(at === 600 ? 'midnight' : 'flap', at, at === 600 ? 1.4 : .12, at === 600 ? .16 : .035, 46, 0);
  for (let i = 0; i < 55; i++) add('chain', 10 + i * 10, .7, .018, 74, -.4, { index: i });
  guests.forEach((g, i) => {
    add('arrival', g.at, 20, 0, 60, 0, { index: i });
    for (let j = 0; j < 9; j++) add('step', g.at + j * 1.5, .22, .022, 42, -.6 + i * .2);
    add('gift', g.at + 20, .4, .04, 70 + i, -.6 + i * .2, { index: i });
  });
  for (let at = 4; at < 584; at += 8) {
    for (let j = 0; j < 3; j++) add('typing', at + j * .24, .09, .022, 80, -.8);
  }
  add('send', 585, 1.2, .065, 76, -.8);
  add('ball', 540, 60);
  for (let i = 0; i < 10; i++) add('bell', 590 + i, .88, .15, 72 + i, .35, { number: 10 - i });
  let at = 600;
  [...verse, ...chorus].forEach(([midi, beats], i) => {
    const duration = beats * 60 / 66;
    add(i % 8 === 6 ? 'kettle' : i % 4 === 3 ? 'typebell' : 'phone', at, duration * .93, .12, midi + 12, i % 2 ? -.25 : .25);
    at += duration;
  });
  for (let i = 0; i < 6; i++) add('firework', 602 + i * 8, 6, .025, 36, i % 2 ? .8 : -.8, { index: i });
  for (let at = 666; at < 752; at += 4) add('sweep', at, 2.6, .024, 45, (at % 8 ? -.45 : .45));
  return Object.freeze(out.sort((a, b) => a.at - b.at).map(Object.freeze));
}
export const events = makeEvents();
export function active(kind, t) { return events.filter(e => e.kind === kind && t >= e.at && t < e.at + e.duration); }
export function pulse(kind, t) { return active(kind, t).reduce((p, e) => Math.max(p, Math.sin(Math.PI * (t - e.at) / e.duration)), 0); }
export function guestState(g, t) {
  t = time(t);
  const walk = ease((t - g.at) / 14), settle = ease((t - g.at - 14) / 6);
  const leave = ease((t - 710 - guests.indexOf(g) * 6) / 24);
  return { x: 90 + (g.x - 90) * walk, y: 561 - 127 * settle + 127 * leave,
    alpha: ease((t - g.at) / 2) * (1 - leave), gift: t >= g.at + 20,
    bob: Math.sin((t - g.at) * Math.PI / .75) * 2 * (1 - settle) };
}
export function state(t, config = options()) {
  t = time(t);
  const remaining = Math.ceil(Math.max(0, MIDNIGHT - t));
  return { t, midnight: t >= MIDNIGHT, remaining,
    digits: t >= MIDNIGHT ? String(config.year) : String(Math.floor(remaining / 60)).padStart(2, '0') + String(remaining % 60).padStart(2, '0'),
    chain: events.filter(e => e.kind === 'chain' && e.at <= t).length,
    ball: clamp((t - 540) / 60), celebration: ease((t - 600) / 4),
    cleanup: ease((t - 664) / 92), dark: ease((t - 744) / 36),
    emailSent: t >= 585,
  };
}
