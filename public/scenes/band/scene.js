// The picture. Every sound and its timing comes from score.js. Original, CC0.
// Every note anybody plays is a sticky note: it flies up and sticks to the wall
// where it belongs, left to right by time and up and down by pitch.
import { players, activity, wrap, events } from './score.js';
export { seconds, sound } from './score.js';
export const size = Object.freeze({ w: 1280, h: 720 });
const INK = '#13204d', CREAM = '#ffeecb', SUN = '#ffb81f', CORAL = '#ff5f3f', MINT = '#79d3bd', SKY = '#8fb4ff', PINK = '#ff9fb0', VIOLET = '#b79bff', WHITE = '#fbf8f0', BLUE = '#33488f';
// who plays what: [sheet, number on the sheet], which color their notes are, where they stand
const SEATS = {
  stapler: { who: ['day', 8], note: CORAL, row: 1, col: 0 }, typewriter: { who: ['day', 5], note: MINT, row: 1, col: 1 },
  band: { who: ['night', 10], note: SUN, row: 1, col: 2 }, water: { who: ['day', 6], note: SKY, row: 1, col: 3 },
  drawer: { who: ['night', 3], note: '#d79a66', row: 0, col: 0 }, phones: { who: ['day', 7], note: PINK, row: 0, col: 1 },
  copier: { who: ['night', 9], note: WHITE, row: 0, col: 2 }, kettle: { who: ['day', 3], note: VIOLET, row: 0, col: 3 },
};
export const cast = players.map(p => SEATS[p].who);
const CAPTIONS = ['the stapler starts.', 'the typing joins in.', 'four phones. nobody picks up.', 'the kettle takes the high part.', 'and everybody lands it.'];
const FLOOR = [372, 652], BIG = 160, MOVE = 19.2;
const WALL = { x: 74, y: 40, w: 1132, h: 128 };
const first = Object.fromEntries(players.map(p => [p, events.find(e => e.player === p).time]));
const clamp = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const hash = n => { let x = Math.imul(n + 2317, 1597334677); x = Math.imul(x ^ x >>> 16, 2246822507); x = Math.imul(x ^ x >>> 13, 3266489909); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

let light = 1; // 1 is a lit player, 0 is somebody waiting in the dark
const DARK = [22, 16, 48], mixed = new Map();
const tone = hex => {
  if (light >= 1 || hex[0] !== '#') return hex;
  const k = Math.round(light * 20), key = hex + k; if (mixed.has(key)) return mixed.get(key);
  const a = .3 + .7 * k / 20, n = parseInt(hex.slice(1), 16), rgb = [n >> 16, n >> 8 & 255, n & 255].map((v, i) => Math.round(v * a + DARK[i] * (1 - a)));
  const out = `rgb(${rgb})`; mixed.set(key, out); return out;
};
const box = (c, x, y, w, h, fill, r = 0) => { c.fillStyle = typeof fill === 'string' ? tone(fill) : fill; c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); };
const disc = (c, x, y, rx, ry, fill) => { c.fillStyle = typeof fill === 'string' ? tone(fill) : fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
const line = (c, pts, color, w) => { c.strokeStyle = tone(color); c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const words = (c, s, x, y, px, color, align = 'center', weight = 700) => { c.font = `${weight} ${px}px Band, sans-serif`; c.textAlign = align; c.fillStyle = color; c.fillText(s, x, y); };

const place = p => { const s = SEATS[p]; return { x: 34 + s.col * 308 + (s.row ? 0 : 14), y: FLOOR[s.row] }; };
const lit = (p, t) => p === 'stapler' ? 1 : ease((t - first[p] + .35) / .5) * (1 - ease((t - 90.6) / .6));

let room, sheets, loaded;
function makeRoom() {
  const out = canvas(1280, 720), c = out.getContext('2d'); light = 1;
  const wall = c.createLinearGradient(0, 0, 0, 380); wall.addColorStop(0, '#2b2058'); wall.addColorStop(1, '#6d3a5c'); box(c, 0, 0, 1280, 380, wall);
  for (let i = 0; i < 33; i++) box(c, i * 40, 0, 2, 372, 'rgba(255,238,203,.035)');
  // the board: a cork wall with five string lines on it
  box(c, WALL.x - 22, WALL.y - 24, WALL.w + 44, WALL.h + 48, '#1a0f2c', 14); box(c, WALL.x - 14, WALL.y - 16, WALL.w + 28, WALL.h + 32, '#a8683f', 8);
  for (let i = 0; i < 900; i++) box(c, WALL.x - 12 + hash(i) * (WALL.w + 22), WALL.y - 14 + hash(i + 2000) * (WALL.h + 26), 3, 2, i % 2 ? 'rgba(60,25,20,.22)' : 'rgba(255,220,160,.18)');
  for (let i = 0; i < 5; i++) box(c, WALL.x - 14, WALL.y + 12 + i * 26, WALL.w + 28, 1.5, 'rgba(255,238,203,.38)');
  // curtains
  for (const side of [0, 1]) for (let i = 0; i < 3; i++) { const x = side ? 1280 - (i + 1) * 17 : i * 17; const g = c.createLinearGradient(x, 0, x + 17, 0); g.addColorStop(0, '#c9372c'); g.addColorStop(.5, '#e2543f'); g.addColorStop(1, '#8d2224'); box(c, x, 0, 17, 372, g); }
  // the riser the back row stands on, then the stage
  box(c, 0, 366, 1280, 10, '#e0a36c'); const riser = c.createLinearGradient(0, 376, 0, 432); riser.addColorStop(0, '#8a4d3c'); riser.addColorStop(1, '#5c2f34'); box(c, 0, 376, 1280, 56, riser);
  for (let i = 0; i < 40; i++) disc(c, 16 + i * 32, 404, 5, 5, '#ffcf7a');
  const floor = c.createLinearGradient(0, 432, 0, 720); floor.addColorStop(0, '#4a2638'); floor.addColorStop(1, '#24122c'); box(c, 0, 432, 1280, 288, floor);
  for (let i = -9; i < 10; i++) { c.strokeStyle = 'rgba(255,238,203,.06)'; c.lineWidth = 2; c.beginPath(); c.moveTo(640 + i * 92, 432); c.lineTo(640 + i * 190, 720); c.stroke(); }
  return out;
}
// each staff picture twice: as they are, and waiting in the dark
function pair(img) {
  const dark = canvas(img.width, img.height), c = dark.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(img, 0, 0);
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(22,16,48,.7)'; c.fillRect(0, 0, img.width, img.height); return { lit: img, dark };
}
export function load() {
  return loaded ||= (async () => {
    await Promise.all([500, 700].map(async weight => { const f = new FontFace('Band', `url(${new URL(`../../lights/jost-latin-${weight}-normal.woff2`, import.meta.url)})`, { weight: String(weight) }); await f.load(); document.fonts.add(f); }));
    sheets = Object.fromEntries(await Promise.all(['day', 'night'].map(async n => { const i = new Image(); i.src = new URL(`../../hello/${n}.png`, import.meta.url); await i.decode(); return [n, pair(i)]; })));
    room = makeRoom();
  })();
}
const table = c => { box(c, -62, -52, 124, 12, '#e0a36c', 3); box(c, -52, -40, 9, 40, '#a8683f'); box(c, 43, -40, 9, 40, '#a8683f'); };
// drawn from the floor up: 0,0 is the middle of the instrument's feet
const INSTRUMENTS = {
  stapler(c, s) {
    table(c); box(c, -58, -64, 116, 12, INK, 4); box(c, -52, -76, 98, 9, SKY, 3); box(c, 34, -70, 16, 5, SUN);
    c.save(); c.translate(-50, -78); c.rotate(-.3 + .27 * s); box(c, -4, -21, 108, 22, CORAL, 9); box(c, 6, -17, 60, 5, '#ff9c80', 2); c.restore(); disc(c, -48, -78, 7, 7, SUN);
  },
  typewriter(c, s, p, t) {
    table(c); const slide = (t % 4.8) / 4.8 * 26 - 13;
    box(c, -38 + slide, -146, 76, 52, WHITE, 3); for (let i = 0; i < 4; i++) box(c, -29 + slide, -138 + i * 9, [56, 48, 58, 26][i], 3, '#9aa3bf', 1);
    box(c, -58 + slide, -106, 116, 13, INK, 6); disc(c, -60 + slide, -100, 7, 7, SUN); box(c, -50, -100, 100, 48, MINT, 9);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) disc(c, -36 + i * 12, -84 + j * 12 + (i === Math.floor(t / .3 + j * 3) % 7 ? s * 4 : 0), 4.4, 4.4, i === 3 && j === 1 ? CORAL : WHITE);
  },
  kettle(c, s, p, t) {
    table(c); c.strokeStyle = tone(MINT); c.lineWidth = 9; c.beginPath(); c.arc(0, -106, 30, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    const w = Math.sin(t * 60) * s * 1.6; line(c, [[-34 + w, -74], [-54 + w, -92], [-58 + w, -104]], VIOLET, 12); box(c, -40 + w, -110, 80, 58, VIOLET, 24); box(c, -22 + w, -114, 44, 8, INK, 4); disc(c, w, -118, 6, 6, SUN); box(c, -28 + w, -96, 8, 26, '#d9caff', 4);
    if (s > .02) { c.save(); c.globalAlpha = Math.min(1, s * 1.4); for (let i = 0; i < 3; i++) disc(c, -62 - p * 18 + Math.sin(i * 2 + p * 6) * 6, -112 - i * 15 - p * 22, 9 + i * 4, 8 + i * 3, WHITE); c.restore(); }
  },
  phones(c, s, p, t) {
    for (let v = 0; v < 4; v++) {
      const q = activity('phones', t, v).strength, x = v % 2 ? 34 : -34, y = v < 2 ? -78 : 0, col = [CORAL, SUN, MINT, SKY][v];
      if (v < 2) box(c, x - 33, -62, 66, 8, '#e0a36c', 3); if (v < 2) box(c, x - 4, -56, 8, 14, '#a8683f');
      const by = v < 2 ? -62 : 0; box(c, x - 28, by - 36, 56, 36, col, 9); disc(c, x, by - 17, 11, 11, WHITE); disc(c, x, by - 17, 4, 4, INK);
      c.save(); c.translate(x + Math.sin(t * 70 + v) * q * 2, by - 38 - q * 13); c.rotate(Math.sin(t * 60) * q * .16); box(c, -30, -8, 60, 11, INK, 6); box(c, -31, -8, 16, 16, INK, 5); box(c, 15, -8, 16, 16, INK, 5); c.restore();
    }
  },
  drawer(c, s) {
    box(c, -50, -156, 100, 156, '#5a74c4', 6); for (let i = 0; i < 3; i++) { const open = i === 1 ? s * 20 : 0, y = -148 + i * 49; if (open > .5) { box(c, -42, y - 9, 84, 14, WHITE, 2); box(c, -30, y - 14, 22, 10, SUN, 2); box(c, 8, y - 13, 22, 10, CORAL, 2); } box(c, -43 - open * .22, y + open * .3, 86 + open * .44, 42, i === 1 ? SKY : '#8094d8', 4); box(c, -14, y + 10 + open * .3, 28, 7, INK, 3); box(c, -12, y + 23 + open * .3, 24, 10, WHITE, 2); }
  },
  copier(c, s, p) {
    box(c, -60, -92, 120, 92, '#d9d4e6', 7); box(c, -60, -92, 120, 12, WHITE, 5); box(c, -48, -58, 96, 10, INK, 3); box(c, -48, -30, 96, 5, '#a9a3bf', 2);
    if (s > .02) { box(c, -34, -54, 68, 4 + p * 40, WHITE, 2); for (let i = 0; i < 3; i++) if (p * 40 > 10 + i * 9) box(c, -26, -46 + i * 9, [44, 52, 30][i], 3, '#9aa3bf', 1); }
    c.save(); c.translate(-58, -94); c.rotate(-.13 - s * .05); box(c, 0, -13, 116, 14, '#8094d8', 5); c.restore(); if (s > .02) { c.save(); c.globalAlpha = Math.min(1, s * 1.6); box(c, -52 + p * 92, -99, 14, 7, '#a9ffe4', 3); c.restore(); }
    disc(c, 44, -72, 5, 5, MINT); disc(c, 30, -72, 5, 5, CORAL);
  },
  band(c, s, p, t) {
    box(c, -54, -14, 108, 14, '#a8683f', 5); box(c, -52, -132, 13, 124, '#e0a36c', 6); box(c, 39, -132, 13, 124, '#e0a36c', 6);
    for (let k = 0; k < 3; k++) { const y = -114 + k * 34, w = Math.sin(t * 95 + k * 2) * s * (17 - k * 4); c.strokeStyle = tone([SUN, CORAL, PINK][k]); c.lineWidth = 7 - k; c.lineCap = 'round'; c.beginPath(); c.moveTo(-46, y); c.quadraticCurveTo(0, y + w * 2, 46, y); c.stroke(); disc(c, -46, y, 6, 6, INK); disc(c, 46, y, 6, 6, INK); }
  },
  water(c, s, p) {
    box(c, -34, -74, 68, 74, WHITE, 6); box(c, -20, -58, 40, 26, '#c9c3da', 4); box(c, -13, -62, 9, 9, CORAL, 2); box(c, 4, -62, 9, 9, SKY, 2); box(c, 2, -46, 13, 13, SUN, 2); box(c, -15, -84, 30, 12, BLUE, 3); box(c, -32, -156, 64, 76, SKY, 18); box(c, -26, -138, 52, 52, '#bcd6ff', 12);
    if (s > .02) { c.save(); c.globalAlpha = Math.min(1, s * 1.6); for (let i = 0; i < 3; i++) disc(c, -12 + i * 12, -94 - p * (30 + i * 5), 4 + i * 1.6, 4 + i * 1.6, WHITE); c.restore(); }
  },
};
// where a note belongs on the wall
const spot = e => {
  const u = (e.time % MOVE) / MOVE, v = e.player === 'stapler' ? 1 : e.player === 'typewriter' ? .87 : 1 - clamp((e.pitch - 38) / 42) * .92 - .1 * (e.player === 'band');
  return { x: WALL.x + 6 + u * (WALL.w - 12), y: WALL.y + clamp(v) * WALL.h };
};
function wallNotes(c, t) {
  const page = Math.floor(t / MOVE), start = page * MOVE;
  for (const e of events) {
    const own = Math.floor(e.time / MOVE), age = t - e.time; if (age < 0) break;
    const off = own === page ? 0 : own === page - 1 ? t - start - hash(e.id) * .5 : 9; if (off > 1.1) continue;
    const small = e.player === 'stapler' || e.player === 'typewriter', to = spot(e), from = place(e.player), k = ease(age / .42);
    let x = from.x + 222 + (to.x - from.x - 222) * k, y = from.y - 120 + (to.y - from.y + 120) * k - Math.sin(k * Math.PI) * 26, turn = (hash(e.id + 9) - .5) * .24 + (1 - k) * 2.2 * (hash(e.id + 5) - .5);
    let a = Math.min(1, age / .08); if (off > 0) { y += off * off * 260; turn += off * 1.6 * (hash(e.id + 5) - .5); a = 1 - clamp((off - .4) / .6); }
    const wide = small ? 14 : Math.max(22, Math.min(42, e.duration * 30)), high = small ? 11 : 21, pop = 1 + .35 * Math.max(0, 1 - Math.abs(age - .45) / .13);
    c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(turn); c.scale(pop, pop); box(c, -wide / 2 + 1.5, -high / 2 + 2.5, wide, high, 'rgba(20,8,24,.38)', 1); box(c, -wide / 2, -high / 2, wide, high, SEATS[e.player].note, 1); if (!small) box(c, -wide / 2, -high / 2, wide, 4, 'rgba(19,32,77,.16)'); c.restore();
  }
}
export const sign = time => CAPTIONS[Math.floor(wrap(time) / MOVE)];
export function draw(c, time) {
  const t = wrap(time); if (!room) throw new Error('await load() before draw()');
  light = 1; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowColor = 'transparent'; c.shadowBlur = 0; c.filter = 'none'; c.setLineDash([]); c.textBaseline = 'alphabetic';
  c.drawImage(room, 0, 0);
  // the foot lights blink along with the stapler
  const tap = activity('stapler', t).strength; for (let i = 0; i < 40; i++) if ((i + Math.floor(t / 1.2)) % 2 === 0) { c.save(); c.globalAlpha = .35 + .65 * tap; disc(c, 16 + i * 32, 404, 6, 6, '#fff3d6'); c.restore(); }
  const order = [...players].sort((a, b) => SEATS[a].row - SEATS[b].row || SEATS[a].col - SEATS[b].col);
  // spotlights, on the wall and on the floor, before anybody stands in them
  for (const p of order) {
    const { x, y } = place(p), on = lit(p, t), a = activity(p, t).strength; if (on <= 0) continue; const cx = x + 150;
    c.save(); c.globalAlpha = on;
    if (!SEATS[p].row) { const g = c.createLinearGradient(0, 180, 0, y); g.addColorStop(0, `rgba(255,214,138,${.04 + a * .05})`); g.addColorStop(1, `rgba(255,214,138,${.24 + a * .14})`); c.fillStyle = g; c.beginPath(); c.moveTo(cx - 52, 184); c.lineTo(cx + 52, 184); c.lineTo(cx + 150, y - 2); c.lineTo(cx - 150, y - 2); c.closePath(); c.fill(); }
    else { const g = c.createRadialGradient(cx, 0, 0, cx, 0, 152); g.addColorStop(0, `rgba(255,205,122,${.5 + a * .2})`); g.addColorStop(.7, 'rgba(255,170,90,.24)'); g.addColorStop(1, 'rgba(255,150,70,0)'); c.save(); c.translate(0, y - 6); c.scale(1, .24); disc(c, cx, 0, 152, 152, g); c.restore(); }
    c.restore();
  }
  for (const p of order) {
    const { x, y } = place(p), a = activity(p, t), on = lit(p, t), [sheet, i] = SEATS[p].who, s = a.strength;
    disc(c, x + 80, y - 1, 58, 8, 'rgba(16,6,24,.5)'); disc(c, x + 222, y - 1, 62, 7, 'rgba(16,6,24,.45)');
    light = on; c.save(); c.translate(x + 222, y); INSTRUMENTS[p](c, s, a.progress, t); c.restore(); light = 1;
    c.save(); c.translate(x + 80, y - s * 11); c.rotate(s * .05); c.imageSmoothingEnabled = false;
    c.drawImage(sheets[sheet].dark, i * 32, 0, 32, 32, -80, -BIG, BIG, BIG); if (on > 0) { c.globalAlpha = on; c.drawImage(sheets[sheet].lit, i * 32, 0, 32, 32, -80, -BIG, BIG, BIG); } c.restore();
  }
  wallNotes(c, t);
  // the program, along the front of the stage
  const n = Math.floor(t / MOVE), into = t - n * MOVE, seen = Math.min(ease(into / .5), ease((MOVE - into) / .4)); c.save(); c.globalAlpha = seen; words(c, CAPTIONS[n], 34, 700, 34, CREAM, 'left'); c.restore();
  words(c, '@officenoun', 1246, 700, 26, 'rgba(255,238,203,.8)', 'right');
  c.restore();
}
