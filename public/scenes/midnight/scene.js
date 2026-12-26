import '../../office-traits.js';
import '../../office-noun.js';
import { seconds, size, options, state, guests, guestState, active, pulse, ease, clamp } from './timeline.js';
export { seconds, size };
export { sound } from './audio.js';

const C = { navy: '#13204d', deep: '#0b1533', cream: '#ffeecb', sun: '#ffb81f', coral: '#ff5f3f', mint: '#79d3bd', blue: '#33488f', pink: '#ff9fb0', violet: '#b79bff' };
const colors = [C.mint, C.pink, C.sun, C.violet, C.coral];
const cardX = [322, 472, 650, 800];
let config = options(), room, nouns, loaded;
const hash = n => {
  let x = Math.imul(n + 2317, 1597334677); x = Math.imul(x ^ x >>> 16, 2246822507);
  x = Math.imul(x ^ x >>> 13, 3266489909); return ((x ^ x >>> 16) >>> 0) / 4294967296;
};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function rect(c, x, y, w, h, fill, radius = 0) {
  c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, radius); c.fill();
}
function line(c, x, y, xx, yy, color, width = 2) {
  c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(x, y); c.lineTo(xx, yy); c.stroke();
}
function ellipse(c, x, y, rx, ry, fill) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
}
function text(c, value, x, y, px = 34, color = C.cream, align = 'left', weight = 500) {
  c.font = `${weight} ${px}px Midnight, sans-serif`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(value, x, y);
}
// Wrap at a fixed, readable 34px; long unbroken labels are split by character.
function lines(c, value, x, y, width) {
  c.font = '500 34px Midnight, sans-serif';
  const rows = []; let row = '';
  for (const char of value) {
    if (c.measureText(row + char).width > width && row) { rows.push(row.trim()); row = ''; }
    row += char;
  }
  if (row) rows.push(row.trim());
  rows.slice(0, 2).forEach((r, i) => text(c, r, x, y + i * 38, 34, C.cream, 'center'));
}
function lamp(c, x, y, strength = 1) {
  c.save(); c.globalAlpha = strength;
  const glow = c.createRadialGradient(x, y + 20, 4, x, y + 20, 110);
  glow.addColorStop(0, '#ffb81f30'); glow.addColorStop(1, '#ffb81f00');
  rect(c, x - 110, y - 90, 220, 220, glow);
  line(c, x, y + 4, x, y + 52, C.sun, 5);
  rect(c, x - 24, y + 50, 48, 6, C.sun, 3);
  c.fillStyle = C.sun; c.beginPath(); c.moveTo(x - 27, y + 4); c.lineTo(x - 15, y - 17); c.lineTo(x + 15, y - 17); c.lineTo(x + 27, y + 4); c.fill();
  c.restore();
}
function makeRoom() {
  const out = canvas(1280, 720), c = out.getContext('2d');
  rect(c, 0, 0, 1280, 720, C.deep);
  rect(c, 40, 36, 1200, 565, C.navy, 12);
  rect(c, 40, 552, 1200, 132, '#192442');
  line(c, 40, 552, 1240, 552, C.blue, 2);
  for (let i = 0; i < 9; i++) line(c, 40 + i * 150, 552, i * 190 - 100, 684, '#263051');
  for (let y = 590; y < 684; y += 38) line(c, 40, y, 1240, y, '#263051');
  for (const x of [80, 998]) {
    rect(c, x, 144, 202, 238, '#233365', 6);
    rect(c, x + 9, 153, 184, 218, C.deep, 2);
    for (let i = 0; i < 8; i++) {
      const h = 35 + hash(i + x) * 70;
      rect(c, x + 10 + i * 23, 370 - h, 21, h, '#192442');
      for (let j = 0; j < 3; j++) if (hash(i * 13 + j + x) > .5) rect(c, x + 16 + i * 23, 377 - h + j * 20, 5, 7, '#62605b');
    }
    line(c, x + 100, 153, x + 100, 371, '#233365', 7);
    line(c, x + 9, 256, x + 193, 256, '#233365', 7);
    rect(c, x - 8, 379, 218, 10, C.blue, 2);
  }
  // The clock is a broad filing cabinet, with a rail, tabbed cards, and hinges.
  rect(c, 297, 151, 667, 228, '#080f26', 12);
  rect(c, 303, 151, 655, 215, C.blue, 8);
  rect(c, 311, 160, 639, 198, '#17213c', 4);
  for (const x of cardX) {
    rect(c, x + 11, 168, 67, 18, '#d4c6aa', 4);
    for (let j = 5; j >= 1; j--) rect(c, x + j, 183 + j * 2, 136, 164, '#b5ae9b', 5);
  }
  for (const x of [307, 951]) for (const y of [159, 357]) ellipse(c, x, y, 3, 3, C.cream);
  // Email lives beside the worker, leaving every pixel of the Noun visible.
  rect(c, 204, 515, 106, 9, '#64708e', 3);
  line(c, 216, 524, 216, 570, C.blue, 5); line(c, 298, 524, 298, 570, C.blue, 5);
  rect(c, 217, 457, 80, 53, C.blue, 4);
  rect(c, 222, 462, 70, 42, '#506b7d', 2);
  rect(c, 211, 509, 93, 5, C.cream, 2);
  // Telephone, kettle and typewriter on a shelf below the clock.
  rect(c, 357, 416, 558, 8, '#64708e', 2);
  rect(c, 389, 391, 49, 23, C.coral, 4);
  rect(c, 382, 384, 63, 10, C.coral, 5);
  for (let i = 0; i < 6; i++) rect(c, 400 + i % 3 * 9, 399 + Math.floor(i / 3) * 7, 4, 3, C.deep);
  ellipse(c, 633, 399, 23, 17, C.mint); rect(c, 617, 378, 30, 6, C.mint, 3);
  line(c, 654, 397, 669, 385, C.mint, 7);
  c.strokeStyle = C.mint; c.lineWidth = 5; c.beginPath(); c.arc(608, 396, 13, Math.PI / 2, Math.PI * 1.5); c.stroke();
  rect(c, 813, 394, 62, 20, C.violet, 3); rect(c, 822, 376, 43, 20, C.cream, 2);
  for (let i = 0; i < 10; i++) rect(c, 819 + i % 5 * 10, 399 + Math.floor(i / 5) * 6, 6, 3, C.deep);
  // Ball mast and a small lamp that will be the last thing awake.
  line(c, 1140, 117, 1140, 458, '#64708e', 5);
  rect(c, 1111, 454, 58, 9, C.blue, 3);
  rect(c, 1098, 544, 102, 11, C.blue, 3);
  line(c, 1110, 555, 1110, 602, C.blue, 5); line(c, 1188, 555, 1188, 602, C.blue, 5);
  lamp(c, 1149, 487);
  for (let i = 0; i < 4200; i++) { c.globalAlpha = .025; rect(c, hash(i * 2) * 1280, hash(i * 2 + 1) * 720, 1, 1, C.cream); }
  c.globalAlpha = 1;
  return out;
}
export async function load(input = {}) {
  const next = options(input);
  if (!loaded) loaded = (async () => {
    const fonts = await Promise.all([500, 700].map(async weight => {
      const font = new FontFace('Midnight', `url(${new URL(`../../lights/jost-latin-${weight}-normal.woff2`, import.meta.url)})`, { weight: String(weight) });
      await font.load(); document.fonts.add(font); return font;
    }));
    void fonts;
    nouns = new Map([87, ...guests.map(g => g.day)].map(day => {
      const n = canvas(32, 32), c = n.getContext('2d');
      globalThis.OfficeNoun.forDay(day).grid.forEach((row, y) => row.forEach((color, x) => { if (color) rect(c, x, y, 1, 1, color); }));
      return [day, n];
    }));
    room = makeRoom();
  })();
  await loaded; config = next;
}
function drawClock(c, s) {
  const elapsed = s.t - Math.floor(s.t);
  for (let i = 0; i < 4; i++) {
    const x = cardX[i], changed = s.t >= 1 && (s.t >= 600 && s.t < 600.28 || s.t < 600 && state(Math.floor(s.t) - .001, config).digits[i] !== s.digits[i]);
    rect(c, x, 183, 136, 164, C.cream, 5);
    rect(c, x, 266, 136, 81, '#ebdbb8', 5);
    // The readable face is the current second from its very first frame. The
    // moving lip is below the numeral, so a flip never delays the time display.
    text(c, s.digits[i], x + 68, 324, 150, C.navy, 'center', 700);
    line(c, x, 266, x + 136, 266, '#a8a18d', 2);
    for (const xx of [x + 5, x + 126]) rect(c, xx, 258, 5, 17, '#64708e', 2);
    if (changed && elapsed < .28) {
      const h = Math.sin(elapsed / .28 * Math.PI) * 12;
      rect(c, x + 8, 347 - h, 120, h, '#b8ab8c', 2);
    }
  }
  if (!s.midnight) for (const y of [239, 290]) ellipse(c, 635, y, 5, 5, C.cream);
}
function chain(c, s) {
  for (let i = 0; i < s.chain; i++) {
    const x = 90 + i * 20.35, y = 126 + Math.sin(i / 54 * Math.PI) * 10 + Math.sin(s.t * .34 + i * .15) * 1.6;
    c.save(); c.translate(x, y); c.rotate(Math.sin(i * 2) * .24);
    c.strokeStyle = colors[i % colors.length]; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, i % 2 ? 8 : 14, i % 2 ? 15 : 7, 0, 0, Math.PI * 2); c.stroke(); c.restore();
  }
}
function ball(c, s) {
  const y = 165 + s.ball * 249;
  c.save(); c.translate(1140, y);
  ellipse(c, 0, 0, 34, 34, '#d5c8ad');
  for (let i = 0; i < 30; i++) {
    const a = hash(i * 3) * Math.PI * 2, r = Math.sqrt(hash(i * 3 + 1)) * 34;
    c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(hash(i * 3 + 2) * 6);
    rect(c, -13, -10, 27, 22, i % 3 ? '#d5c8ad' : C.cream, 4);
    line(c, -10, -7, 7, 6, '#9e998e'); line(c, 7, 6, -3, 9, '#9e998e'); c.restore();
  }
  c.restore();
}
function gift(c, kind, x, y) {
  if (kind === 'cup') { rect(c, x, y - 21, 19, 22, C.cream, 3); c.strokeStyle = C.cream; c.lineWidth = 4; c.strokeRect(x + 19, y - 17, 8, 12); }
  if (kind === 'orange') { ellipse(c, x + 12, y - 10, 13, 13, C.coral); line(c, x + 13, y - 22, x + 20, y - 27, C.mint, 4); }
  if (kind === 'paper') for (let i = 0; i < 4; i++) rect(c, x + i * 2, y - 5 - i * 4, 27, 5, colors[i]);
  if (kind === 'flower') { line(c, x + 10, y, x + 10, y - 26, C.mint, 4); for (let i = 0; i < 5; i++) ellipse(c, x + 10 + Math.cos(i * 1.257) * 8, y - 29 + Math.sin(i * 1.257) * 8, 6, 6, C.pink); ellipse(c, x + 10, y - 29, 4, 4, C.sun); }
  if (kind === 'biscuit') { ellipse(c, x + 12, y - 5, 20, 5, C.cream); for (let i = 0; i < 3; i++) { ellipse(c, x + i * 9 + 3, y - 10, 6, 5, C.sun); ellipse(c, x + i * 9 + 3, y - 10, 1, 1, C.deep); } }
  if (kind === 'ribbon') { c.strokeStyle = C.pink; c.lineWidth = 5; c.beginPath(); c.ellipse(x + 12, y - 12, 14, 9, -.6, 0, Math.PI * 2); c.stroke(); line(c, x + 22, y - 6, x + 30, y + 2, C.pink, 5); }
}
function noun(c, day, x, y, alpha = 1, bob = 0) {
  c.save(); c.globalAlpha = alpha;
  ellipse(c, x + 48, y + 104, 33, 5, '#080f2670');
  c.imageSmoothingEnabled = false; c.drawImage(nouns.get(day), x, Math.round(y + bob), 96, 96); c.restore();
}
function celebrate(c, s) {
  for (const e of active('firework', s.t)) {
    const p = (s.t - e.at) / e.duration, x = e.index % 2 ? 1088 : 180, y = 201 + e.index % 3 * 26;
    c.save(); c.globalAlpha = .27 * Math.sin(Math.PI * p) ** 2;
    for (let j = 0; j < 12; j++) {
      const a = j * Math.PI / 6, r = 10 + p * 57;
      line(c, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * (r + 7), y + Math.sin(a) * (r + 7), colors[e.index % 5], 3);
    }
    c.restore();
  }
  // Paper stays inside the windows and then settles on the office floor.
  for (let i = 0; i < 90; i++) {
    const start = 600 + hash(i + 900) * 10, age = s.t - start;
    if (age < 0) continue;
    const side = i % 2 ? 998 : 80, u = hash(i + 600), fall = clamp(age / (14 + hash(i) * 22));
    const floor = age > 44, x = floor ? 325 + u * 740 : side + 17 + u * 166;
    const y = floor ? 570 + hash(i + 500) * 65 : 159 + fall * 205;
    c.save(); c.globalAlpha = ease(age / 3) * (floor ? ease((age - 44) / 4) * (1 - s.cleanup) : 1 - ease((age - 35) / 9)) * .65;
    c.translate(x + Math.sin(age * .4 + i) * (floor ? 0 : 5), y); c.rotate(hash(i + 50) * 6 + (floor ? 0 : age * .12));
    rect(c, -5, -3, 10, 6, colors[i % 5]); c.restore();
  }
}
export function draw(c, t) {
  if (!room) throw new Error('await load() before draw()');
  const s = state(t, config);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.filter = 'none';
  c.setLineDash([]); c.lineCap = 'butt'; c.lineJoin = 'miter';
  c.drawImage(room, 0, 0); chain(c, s); ball(c, s); drawClock(c, s);
  lines(c, s.midnight ? config.hello : config.city || 'the last few minutes.', 640, 62, 1110);
  if (s.midnight) celebrate(c, s);
  // Mechanical sound sources respond only to the shared event list.
  const phone = pulse('phone', s.t), kettle = pulse('kettle', s.t), typebell = Math.max(pulse('typebell', s.t), pulse('bell', s.t));
  if (phone) { line(c, 378, 384 - phone * 8, 390, 381 - phone * 8, C.coral, 4); line(c, 437, 381 - phone * 8, 449, 384 - phone * 8, C.coral, 4); }
  if (kettle) { c.save(); c.globalAlpha = kettle * .5; for (let i = 0; i < 3; i++) line(c, 624 + i * 9, 372, 628 + i * 9, 359 - kettle * 8, C.cream, 2); c.restore(); }
  if (typebell) line(c, 876, 388, 884 + typebell * 5, 381, C.violet, 3);
  const typing = pulse('typing', s.t);
  for (let i = 0; i < 3; i++) rect(c, 229, 471 + i * 9, s.emailSent ? 0 : 26 + (i === 2 ? typing * 24 : i * 8), 3, C.cream);
  if (s.emailSent) { line(c, 244, 482, 253, 490, C.mint, 4); line(c, 253, 490, 271, 474, C.mint, 4); }
  const workerLeave = ease((s.t - 744) / 20);
  noun(c, 87, 96, 434, 1 - workerLeave, typing * 1.5);
  for (const g of guests) {
    const p = guestState(g, s.t);
    if (p.alpha > 0) {
      const sweeping = s.t >= 664 && s.t < 710 + guests.indexOf(g) * 6;
      const sway = sweeping ? Math.sin((s.t - 666) * Math.PI / 2) * 3 : 0;
      noun(c, g.day, p.x, p.y, p.alpha, sway);
      c.save(); c.globalAlpha = p.alpha;
      if (sweeping && guests.indexOf(g) % 2 === 0) {
        const x = p.x + 108; line(c, x, p.y + 50, x + sway * 3, p.y + 119, '#b6a98b', 4);
        rect(c, x - 12 + sway * 3, p.y + 115, 25, 9, C.sun, 2);
      } else if (!p.gift) gift(c, g.gift, p.x + 96, p.y + 83);
      c.restore();
    }
    if (p.gift && s.t < 720) { c.save(); c.globalAlpha = 1 - ease((s.t - 690) / 30); gift(c, g.gift, g.x + 97, 533); c.restore(); }
  }
  // A brief envelope beside the worker, without covering the whole Noun.
  if (s.t >= 585 && s.t < 591) {
    const p = (s.t - 585) / 6; c.save(); c.globalAlpha = Math.sin(p * Math.PI);
    rect(c, 244 + p * 30, 440 - p * 30, 29, 19, C.cream, 2);
    line(c, 244 + p * 30, 440 - p * 30, 259 + p * 30, 450 - p * 30, C.blue); c.restore();
  }
  c.save(); c.globalAlpha = s.dark * .94; rect(c, 0, 0, 1280, 720, C.deep); c.restore();
  if (s.dark) lamp(c, 1149, 487, s.dark);
  text(c, '@officenoun', 1197, 671, 34, '#9aa6c5', 'right');
  c.restore();
}
