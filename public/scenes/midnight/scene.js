// The picture. Timing and sound come from timeline.js and audio.js. Original, CC0.
import { seconds, size, options, state, guests, active, pulse, ease, clamp } from './timeline.js';
export { seconds, size };
export { sound } from './audio.js';
let config = options(), room, sheets, loaded;
const paper = ['#ff5f3f', '#ffb81f', '#79d3bd', '#8fb4ff', '#ff9fb0', '#b79bff', '#ffeecb'];
const hash = n => { let x = Math.imul(n + 2317, 1597334677); x = Math.imul(x ^ x >>> 16, 2246822507); x = Math.imul(x ^ x >>> 13, 3266489909); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const box = (c, x, y, w, h, fill, r = 0) => { c.fillStyle = fill; c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); };
const disc = (c, x, y, rx, ry, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
const shape = (c, d, fill) => { c.fillStyle = fill; c.fill(new Path2D(d)); };
const stroke = (c, d, color, w) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(new Path2D(d)); };
const words = (c, s, x, y, px, color, align = 'center', weight = 700) => { c.font = `${weight} ${px}px Midnight, sans-serif`; c.textAlign = align; c.fillStyle = color; c.fillText(s, x, y); };
const glow = (c, x, y, r, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,205,122,${a})`); g.addColorStop(.45, `rgba(255,157,63,${a * .35})`); g.addColorStop(1, 'rgba(255,123,63,0)'); box(c, x - r, y - r, r * 2, r * 2, g); };
// who: [sheet, index], where they end up, and how far back they stand
const HOST = { who: ['night', 9], x: 96, y: 432 };
const CAST = [
  { who: ['day', 3], x: 250, y: 470 }, { who: ['night', 1], x: 415, y: 448 }, { who: ['day', 6], x: 580, y: 474 },
  { who: ['night', 5], x: 748, y: 446 }, { who: ['night', 10], x: 914, y: 472 }, { who: ['night', 0], x: 1078, y: 450 },
];
const BIG = 5.7, W = BIG * 32;
export const cast = [HOST, ...CAST].map(p => p.who);

function makeRoom() {
  const out = canvas(1280, 720), c = out.getContext('2d');
  const wall = c.createLinearGradient(0, 0, 0, 560); wall.addColorStop(0, '#34265c'); wall.addColorStop(1, '#8a4658'); box(c, 0, 0, 1280, 570, wall);
  for (let i = 0; i < 32; i++) box(c, i * 40, 0, 3, 570, 'rgba(255,238,203,.035)');
  // two tall windows: the city has its lights on
  for (const x of [34, 1028]) {
    box(c, x - 14, 92, 246, 316, '#2a1530', 8);
    const sky = c.createLinearGradient(0, 104, 0, 396); sky.addColorStop(0, '#0a1030'); sky.addColorStop(1, '#3b2f6b'); box(c, x, 106, 218, 288, sky);
    for (let i = 0; i < 26; i++) disc(c, x + hash(i + x) * 218, 108 + hash(i * 3 + x) * 150, 1.4, 1.4, 'rgba(255,243,214,.8)');
    for (let i = 0; i < 6; i++) {
      const h = 60 + hash(i * 7 + x) * 120, bx = x + i * 37; box(c, bx, 394 - h, 36, h, i % 2 ? '#1a1f4c' : '#141840');
      for (let k = 0; k < Math.floor((h - 12) / 22) * 2; k++) if (hash(k * 5 + i + x) > .45) box(c, bx + 6 + (k % 2) * 14, 402 - h + Math.floor(k / 2) * 22, 8, 11, '#ffcf7a');
    }
  }
  // floor
  const floor = c.createLinearGradient(0, 560, 0, 720); floor.addColorStop(0, '#5c2f34'); floor.addColorStop(1, '#2c1526'); box(c, 0, 566, 1280, 154, floor);
  box(c, 0, 556, 1280, 14, '#2a1530');
  for (let i = -8; i < 9; i++) stroke(c, `M${640 + i * 104} 570L${640 + i * 190} 720`, 'rgba(255,238,203,.06)', 2);
  // the clock: a filing cabinet somebody taught to count
  box(c, 300, 92, 680, 268, '#1a0f24', 22); box(c, 308, 84, 664, 262, '#c9472c', 20); box(c, 322, 98, 636, 234, '#7a2418', 14);
  for (const x of [326, 940]) for (const y of [102, 314]) disc(c, x + 7, y + 7, 5, 5, '#ffb81f');
  // the shelf, with the band on it
  box(c, 300, 384, 680, 12, '#2a1530', 4); box(c, 300, 380, 680, 6, '#d79a66', 3);
  box(c, 372, 346, 74, 34, '#ff5f3f', 9); for (let i = 0; i < 6; i++) disc(c, 397 + i % 3 * 12, 358 + Math.floor(i / 3) * 11, 3.4, 3.4, '#ffeecb');
  shape(c, 'M604 380q-8 -44 38 -44t38 44z', '#79d3bd'); stroke(c, 'M676 362q16 -2 20 -18', '#79d3bd', 9); stroke(c, 'M608 350q-22 2 -10 24', '#79d3bd', 6); disc(c, 642, 334, 6, 5, '#13204d');
  box(c, 832, 350, 86, 30, '#33488f', 7); box(c, 846, 322, 58, 32, '#fbf8f0', 3); for (let i = 0; i < 10; i++) disc(c, 846 + i % 5 * 14, 361 + Math.floor(i / 5) * 9, 3, 3, '#ffeecb');
  return out;
}
export async function load(input = {}) {
  const next = options(input);
  if (!loaded) loaded = (async () => {
    await Promise.all([500, 700].map(async weight => { const f = new FontFace('Midnight', `url(${new URL(`../../lights/jost-latin-${weight}-normal.woff2`, import.meta.url)})`, { weight: String(weight) }); await f.load(); document.fonts.add(f); }));
    sheets = Object.fromEntries(await Promise.all(['day', 'night'].map(async n => { const i = new Image(); i.src = new URL(`../../hello/${n}.png`, import.meta.url); await i.decode(); return [n, i]; })));
    room = makeRoom();
  })();
  await loaded; config = next;
}
function noun(c, [sheet, i], x, y, alpha = 1, lean = 0) {
  c.save(); c.globalAlpha = alpha; disc(c, x + W / 2, y + W - 1, 66, 9, 'rgba(20,8,20,.5)');
  c.translate(x + W / 2, y + W); c.rotate(lean); c.imageSmoothingEnabled = false; c.drawImage(sheets[sheet], i * 32, 0, 32, 32, -W / 2, -W, W, W); c.restore();
}
function clock(c, s) {
  const part = s.t - Math.floor(s.t), before = s.t >= 1 ? state(Math.floor(s.t) - .001, config).digits : s.digits;
  for (let i = 0; i < 4; i++) {
    const x = [338, 488, 654, 804][i];
    box(c, x + 4, 122, 138, 194, '#4a140e', 14); box(c, x, 114, 138, 194, '#fff3d6', 14); box(c, x, 211, 138, 97, '#f3dfb4', 14); box(c, x, 211, 138, 30, '#f3dfb4');
    words(c, s.digits[i], x + 69, 276, 186, '#13204d');
  }
  for (let i = 0; i < 4; i++) {
    const x = [338, 488, 654, 804][i], flip = s.t <= 600.5 && before[i] !== s.digits[i] && part < .3;
    if (flip) {
      const p = part / .3, up = p < .5, k = Math.abs(1 - p * 2); c.save(); c.translate(0, 211); c.scale(1, Math.max(.01, k)); c.translate(0, -211);
      c.beginPath(); c.rect(x, up ? 114 : 211, 138, 97); c.clip(); box(c, x, 114, 138, 194, up ? '#ffeabc' : '#fffaf0', 14); words(c, up ? before[i] : s.digits[i], x + 69, 276, 186, '#13204d'); c.restore();
    }
    box(c, x, 208, 138, 5, '#c9a878'); box(c, x - 5, 198, 9, 25, '#ffb81f', 3); box(c, x + 134, 198, 9, 25, '#ffb81f', 3);
  }
  if (!s.midnight) for (const y of [176, 246]) disc(c, 640, y, 8, 8, '#ffcf7a');
}
function chain(c, s) {
  for (let i = 0; i < s.chain; i++) {
    const u = i / 54, x = 10 + u * 1260, y = 34 + 34 * Math.sin(u * Math.PI * 3) ** 2 + Math.sin(s.t * .4 + i * .3) * 1.5, born = clamp((s.t - 10 - i * 10) / .5);
    c.save(); c.translate(x, y); c.rotate(i % 2 ? .1 : Math.PI / 2 - .1); c.scale(born, born); c.strokeStyle = paper[i % 6]; c.lineWidth = 8; c.beginPath(); c.ellipse(0, 0, 18, 11, 0, 0, Math.PI * 2); c.stroke(); c.restore();
  }
}
function ball(c, s) {
  const y = 128 + s.ball * 232, x = 1137, turn = s.t * .25;
  stroke(c, `M${x} 100V${y - 40}`, '#ffeecb', 3); if (s.midnight) glow(c, x, y, 150, .75 * (1 - s.cleanup));
  c.save(); c.translate(x, y); disc(c, 0, 0, 43, 43, '#d9c9a6'); c.beginPath(); c.arc(0, 0, 43, 0, 7); c.clip();
  for (let i = 0; i < 34; i++) { const a = hash(i) * 6.28 + turn, r = Math.sqrt(hash(i + 60)) * 40; c.save(); c.translate(Math.cos(a) * r, Math.sin(a * .8) * r); c.rotate(hash(i + 90) * 6); box(c, -14, -11, 28, 22, ['#fff6e0', '#efdfb8', '#fbecc8', s.midnight ? '#ffc861' : '#e4d2a6'][i % 4], 2); box(c, -9, -4, 16, 2, '#a79a7c'); c.restore(); }
  c.restore(); box(c, x - 9, y - 50, 18, 11, '#ffb81f', 3);
}
function gift(c, i, x, y) {
  c.save(); c.translate(x, y);
  if (i === 0) { box(c, -17, -34, 34, 34, '#fbf8f0', 5); stroke(c, 'M17 -26q16 2 0 18', '#fbf8f0', 6); }
  if (i === 1) { disc(c, 0, -19, 20, 19, '#ff8a3c'); shape(c, 'M0 -38q16 -14 24 -2q-12 8 -24 2z', '#79d3bd'); }
  if (i === 2) for (let k = 0; k < 5; k++) box(c, -22 + hash(k) * 6, -8 - k * 8, 42, 8, paper[k], 2);
  if (i === 3) { box(c, -13, -28, 26, 28, '#33488f', 4); for (let k = -1; k < 2; k++) { stroke(c, `M0 -26q${k * 10} -14 ${k * 15} -28`, '#79d3bd', 4); disc(c, k * 15, -58 + Math.abs(k) * 4, 9, 9, ['#ff9fb0', '#ffb81f', '#ff5f3f'][k + 1]); } }
  if (i === 4) { disc(c, 0, -5, 32, 7, '#fbf8f0'); for (let k = 0; k < 3; k++) disc(c, -16 + k * 16, -14 - (k === 1 ? 8 : 0), 12, 9, '#d79a4a'); }
  if (i === 5) { box(c, -22, -34, 44, 34, '#b79bff', 3); box(c, -4, -34, 8, 34, '#ffb81f'); shape(c, 'M0 -34q-26 -20 -18 0zM0 -34q26 -20 18 0z', '#ffb81f'); }
  c.restore();
}
function party(c, s) {
  for (const e of active('firework', s.t)) {
    const p = (s.t - e.at) / e.duration, x = e.index % 2 ? 1137 : 143, y = 176 + e.index % 3 * 30;
    c.save(); c.beginPath(); c.rect(x - 109, 106, 218, 288); c.clip(); c.globalAlpha = Math.sin(Math.PI * p) ** 1.5; glow(c, x, y, 110, .35);
    for (let ring = 0; ring < 2; ring++) for (let j = 0; j < 16; j++) { const a = j * Math.PI / 8 + ring * .2, r = (18 + ease(p) * 78) * (1 - ring * .4); disc(c, x + Math.cos(a) * r, y + Math.sin(a) * r + p * p * 22, 3.6 - ring, 3.6 - ring, paper[(e.index + ring * 2) % 6]); }
    c.restore();
  }
  if (s.t > 706) return;
  for (let i = 0; i < 260; i++) {
    const age = s.t - 600 - hash(i + 900) * 9; if (age < 0) continue;
    const land = 582 + hash(i + 500) * 130, y = Math.min(land, -20 + age * (62 + hash(i) * 60)), down = y >= land;
    const u = hash(i + 600) * 1300 - 10, gone = clamp((s.t - 666 - (u / 1280) * 34) / 3); if (gone >= 1) continue;
    c.save(); c.globalAlpha = 1 - gone; c.translate(u + (down ? 0 : Math.sin(age * 1.6 + i) * 22), y); c.rotate(hash(i + 50) * 6 + (down ? 0 : age * 2.2)); c.scale(1, down ? .5 : Math.cos(age * 4 + i)); box(c, -7, -5, 14, 10, paper[i % 6], 1); c.restore();
  }
}
export function draw(c, t) {
  if (!room) throw new Error('await load() before draw()');
  const s = state(t, config);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowColor = 'transparent'; c.shadowBlur = 0; c.filter = 'none'; c.setLineDash([]); c.textBaseline = 'alphabetic';
  c.drawImage(room, 0, 0);
  if (s.midnight) { c.save(); c.globalAlpha = 1 - s.dark; glow(c, 640, 210, 620, .4 * s.celebration); c.restore(); }
  clock(c, s); ball(c, s); chain(c, s);
  const phone = pulse('phone', s.t), kettle = pulse('kettle', s.t), bell = Math.max(pulse('typebell', s.t), pulse('bell', s.t));
  c.save(); c.translate(409, 344 - phone * 9); c.rotate(phone * .12); box(c, -46, -10, 92, 15, '#ff5f3f', 8); box(c, -46, -8, 22, 20, '#ff5f3f', 7); box(c, 24, -8, 22, 20, '#ff5f3f', 7); c.restore();
  if (kettle) { c.save(); c.globalAlpha = kettle * .75; for (let i = 0; i < 3; i++) stroke(c, `M${698 + i * 11} ${340 - kettle * 8}q8 -10 0 -20t0 -18`, '#ffeecb', 4); c.restore(); }
  box(c, 838 + (s.t < 600 ? (s.t * 5) % 24 : bell * 16), 318, 58, 7, '#8fb4ff', 3); if (bell) { c.save(); c.globalAlpha = bell; for (let i = 0; i < 3; i++) stroke(c, `M${928 + i * 9} ${344 - i * 10}l${9} ${-7}`, '#ffb81f', 5); c.restore(); }
  // the caption hangs off the shelf, behind everybody
  const line = s.midnight ? config.hello : config.city || (s.t < 540 ? 'the last few minutes.' : 'the last minute.');
  c.save(); c.font = '700 36px Midnight, sans-serif'; const w = Math.min(900, c.measureText(line).width + 64), px = Math.min(36, 36 * 836 / Math.max(836, c.measureText(line).width)); box(c, 640 - w / 2, 388, w, 54, s.midnight ? '#ffb81f' : '#ffeecb', 27); words(c, line, 640, 427, px, '#13204d'); c.restore();
  // everybody
  const typing = pulse('typing', s.t), jump = i => s.midnight && s.t < 664 ? Math.abs(Math.sin((s.t - 600) * Math.PI * 1.1 + i * .7)) * 16 * (1 - ease((s.t - 650) / 14)) : 0;
  const order = CAST.map((g, i) => i).sort((a, b) => CAST[a].y - CAST[b].y);
  noun(c, HOST.who, HOST.x - 80, HOST.y - jump(6), 1 - ease((s.t - 744) / 20), typing * .03);
  const seen = i => {
    const g = CAST[i], at = guests[i].at, walk = ease((s.t - at) / 14), leave = ease((s.t - 710 - (5 - i) * 6) / 16);
    if (s.t < at || leave >= 1) return null;
    const moving = walk < 1 || leave > 0, hop = moving ? Math.abs(Math.sin((s.t - at) * Math.PI / .75)) * 9 : jump(i);
    return { x: 1300 + (g.x - 1300) * walk + (1300 - g.x) * leave, y: g.y - hop, lean: moving ? Math.sin((s.t - at) * Math.PI / .75) * .045 : 0, given: s.t >= at + 20 };
  };
  const desk = () => {
    box(c, 0, 612, 262, 16, '#d79a66', 3); box(c, 0, 628, 250, 92, '#7a3f34'); box(c, 0, 628, 250, 10, '#5c2f28');
    box(c, 158, 530, 96, 68, '#13204d', 8); box(c, 166, 538, 80, 50, s.emailSent ? '#1f6a58' : '#33488f', 4); box(c, 190, 598, 32, 14, '#13204d');
    if (s.emailSent) stroke(c, 'M190 563l12 12l22 -24', '#ffeecb', 7); else for (let i = 0; i < 3; i++) box(c, 174, 547 + i * 13, i === 2 ? 14 + typing * 40 : 60 - i * 14, 5, '#cfe4ff', 2);
  };
  for (const i of order) { const p = seen(i); if (p) { noun(c, CAST[i].who, p.x, p.y, 1, p.lean); if (!p.given) gift(c, i, p.x + 22, p.y + W - 6); } }
  desk();
  // what they brought, along the front
  if (s.t < 742) { c.save(); c.globalAlpha = 1 - ease((s.t - 726) / 16); guests.forEach((g, i) => { if (s.t >= g.at + 20) { const drop = clamp((s.t - g.at - 20) / .35); gift(c, i, 318 + i * 142, 706 - (1 - drop) * 30); } }); c.restore(); }
  if (s.t >= 585 && s.t < 591) { const p = (s.t - 585) / 6, x = 206 + p * 420, y = 520 - Math.sin(p * Math.PI) * 330; c.save(); c.globalAlpha = Math.min(1, (1 - p) * 5); c.translate(x, y); c.rotate(-.25 + p * .5); box(c, -28, -19, 56, 38, '#fbf8f0', 4); stroke(c, 'M-26 -16L0 6L26 -16', '#ff5f3f', 4); c.restore(); }
  if (s.midnight) party(c, s);
  if (s.t >= 664 && s.t < 700) { const x = -40 + (s.t - 664) / 36 * 1360, k = Math.sin(s.t * 5) * 14; stroke(c, `M${x + k} 690L${x - 34} 560`, '#d79a66', 10); shape(c, `M${x + k - 30} 712l10 -34h40l10 34z`, '#ffb81f'); }
  if (s.dark) { box(c, 0, 0, 1280, 720, `rgba(10,8,28,${s.dark * .86})`); glow(c, 206, 560, 260, .5 * s.dark); c.save(); c.globalAlpha = s.dark; desk(); c.restore(); }
  words(c, '@officenoun', 1250, 700, 26, 'rgba(255,238,203,.75)', 'right');
  c.restore();
}
