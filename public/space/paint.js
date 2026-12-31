// Everything here is drawn in squares, on a small canvas where one square is one pixel. The page makes them bigger.
import { floorName, left, LEFT, PER, THINGS, WALLS } from './suite.js';

export const WIDE = 200, FLOOR = 60, ROOF = 78, LOBBY = 66, STREET = 34, BOX = [44, 42], STEP = 48, EDGE = 6;
export const tall = (floors) => ROOF + floors * FLOOR + LOBBY + STREET;
/** Where a suite's window goes, from the top left of the building. `row` counts from the top. */
export const spot = (floors, i) => [EDGE + (i % PER) * STEP, ROOF + (floors - 1 - Math.floor(i / PER)) * FLOOR + 2];

export const LIGHT = {
  dawn: { sky: ['#33457c', '#5d5f9b', '#93749f', '#d28d95', '#f5b48c', '#ffd9a0'], wall: '#efcfb4', pier: '#d9b096', shade: '#c0937f', panel: '#58ab99', deep: '#3f8a7c', glass: '#46588c', g1: '#6f83b5', g2: '#9db0d8', road: '#5d6180', walk: '#cbb6ae', far: '#a5809c', ink: 'light' },
  day: { sky: ['#4d99e6', '#69abec', '#86bdf0', '#a5cff4', '#c5e2f7', '#e6f4f3'], wall: '#fdeacb', pier: '#ecd0a8', shade: '#d5b286', panel: '#54baa4', deep: '#3a9484', glass: '#5d86b8', g1: '#86aad3', g2: '#bcd5ee', road: '#7b8296', walk: '#e4dccb', far: '#a9c9dd', ink: 'light' },
  golden: { sky: ['#3f64ac', '#7480c0', '#b58fbc', '#ef9c88', '#ffb968', '#ffdc90'], wall: '#ffdcae', pier: '#efb983', shade: '#d59560', panel: '#48a895', deep: '#2f8274', glass: '#5b5f93', g1: '#8a8abb', g2: '#c3b8dd', road: '#6d6a83', walk: '#e6c7a4', far: '#c48a92', ink: 'light' },
  dusk: { sky: ['#152254', '#2c3271', '#594188', '#965282', '#dc6b61', '#ffa257'], wall: '#b28c98', pier: '#8f6d82', shade: '#74566f', panel: '#357680', deep: '#255863', glass: '#1c2856', g1: '#3b4984', g2: '#6373b3', road: '#3d3c5c', walk: '#8f7788', far: '#5e3f6d', ink: 'light' },
  night: { sky: ['#070d25', '#0b1333', '#101b45', '#162557', '#1e2f69', '#2a3c7a'], wall: '#5b6190', pier: '#464b77', shade: '#363a62', panel: '#2a5c6e', deep: '#1d4454', glass: '#121b40', g1: '#2d3a73', g2: '#5263a3', road: '#1d2145', walk: '#474c74', far: '#16204c', ink: 'light' },
};
export const phase = (h) => (h < 5.5 || h >= 20 ? 'night' : h < 7.5 ? 'dawn' : h < 16 ? 'day' : h < 18 ? 'golden' : 'dusk');

const R = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
/** A little picture in letters: each letter is a color, a dot is nothing. */
const pic = (c, x, y, rows, key) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i += 1) { const k = key[r[i]]; if (k) { c.fillStyle = k; c.fillRect(x + i, y + j, 1, 1); } } });
const rand = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

// ---- one thing on the desk -------------------------------------------------------------------------------------------
const KEY = { g: '#3fae6d', G: '#247a4b', o: '#e8734f', O: '#b94f33', r: '#e8493a', w: '#fffdf4', k: '#20284f', y: '#ffc53a', Y: '#c98a14', b: '#7a4b2c', c: '#c9e9f5', a: '#6fb7dd', s: '#b9b3a3', p: '#ff9fb0', n: '#2f3140', e: '#ffe27a' };
const DESK = {
  plant: ['....g.....', '.g..gg.g..', '.gg.gGgg..', '..ggGgg.g.', '.g.gGgGgg.', '..ggGGgg..', '....Gg....', '...oooo...', '...oOOo...', '....OO....'],
  lamp: ['...rrrr...', '..rrrrrr..', '.rrrrrrrr.', '..eeeeee..', '....kk....', '....kk....', '....kk....', '....kk....', '...kkkk...', '..kkkkkk..'],
  fish: ['..cccccc..', '.c......c.', 'caaaaaaaac', 'caaaaaaaac', 'caaooaaoac', 'caoookooac', 'caaooaaoac', 'caaaaagaac', '.cyyyygyc.', '..cccccc..'],
  mug: ['...w..w...', '..w..w....', '...w..w...', '..........', '.rrrrrr...', '.rrrrrrrr.', '.rrwwrr.r.', '.rrwwrrrr.', '.rrrrrr...', '.rrrrrr...'],
  radio: ['........k.', '.......k..', '......k...', '.bbbbbbbb.', '.bwwwwwrb.', '.bkbkbwwb.', '.bbkbkwwb.', '.bkbkbwrb.', '.bbbbbbbb.', '..k....k..'],
  trophy: ['.yyyyyyyy.', 'y.yywyyy.y', 'y.yywyyy.y', '.yyyyyyyy.', '...yyyY...', '....yY....', '....yY....', '...yyyY...', '..kkkkkk..', '..kkkkkk..'],
  cake: ['....y.....', '....r.....', '....w.....', '.pppppppp.', '.pwppwppp.', '.bbbbbbbb.', '.wwwwwwww.', '.bbbbbbbb.', '.bbbbbbbb.', 'ssssssssss'],
  cat: ['.n....n...', '.nn..nn...', '.nnnnnn...', '.nynnyn...', '.nnpnnn..n', '..nnnn...n', '.nnnnnn.nn', '.nnwwnn.n.', '.nnnnnnnn.', '.nn.nn.n..'],
  papers: ['..........', '.wwwwwww..', '.wssssww..', '.wwwwwww..', 'wwwwwwwww.', 'wsssssswww', 'wwwwwwwwww', '.wwwwwwwww', '.wssssssww', '.wwwwwwwww'],
  phone: ['..........', '.kkkkkkkk.', 'kkkkkkkkkk', 'kk......kk', '..kkkkkk..', '.kkwwwwkk.', '.kkwkkwkk.', '.kkwkkwkk.', 'kkkwwwwkkk', 'kkkkkkkkkk'],
};
export const thing = (c, n, x, y) => pic(c, x, y, DESK[THINGS[n]], KEY);

// ---- what the last people left ---------------------------------------------------------------------------------------
const LEFTOVER = {
  chair: [14, 21, ['....aaaaaa....', '....abbbba....', '....abbbba....', '....abbbba....', '....abbbba....', '....abbbba....', '....aaaaaa....', '......aa......', '..a...aa...a..', '..aaaaaaaaaa..', '..abbbbbbbba..', '..aaaaaaaaaa..', '......bb......', '......bb......', '...aaaaaaaa...', '..aa..aa..aa..', '..b...bb...b..']],
  box: [8, 23, ['.....aaaaaaaaaaaaa.', '....abbbbbbbbbbbba.', '...aaaaaaaaaaaaaaaa', '....abbbbbyybbbbba.', '....abbbbbyybbbbba.', '....abbbbbbbbbbbba.', '....abaaabbbbbbbba.', '....abbbbbbbbbbbba.', '....abaaaaabbbbbba.', '....abbbbbbbbbbbba.', '....abbbbbbbbbbbba.', '....aaaaaaaaaaaaaa.']],
  cat: [22, 23, ['.n......n...', '.nn....nn...', '.nnnnnnnn...', '.nnynnynn...', '.nnnnnnnn...', '.nnnnpnnn...', '..nnnnnn....', '..nnnnnn..n.', '.nnnnnnnn.nn', '.nnnnnnnn..n', '.nnnnnnnnnnn', '.nnnnnnnnnn.', '.nn.nn.nn...']],
  plant: [12, 19, ['...bb..........', '..b..b....bb...', '.b...b...b..b..', '.b...b..b....b.', 'b.....bb.....b.', 'b.....bb......b', '......b........', '......b........', '......b........', '....aaaaaaa....', '....ayaayaa....', '....aaaaaaa....', '.....aaaaa.....', '.....aaaaa.....', '.....aaaaa.....']],
  ladder: [18, 5, ['.......aa.......', '......abba......', '......a..a......', '......aaaa......', '.....a....a.....', '.....a....a.....', '.....aaaaaa.....', '....ab....ba....', '....a......a....', '....aaaaaaaa....', '....a......a....', '...ab......ba...', '...aaaaaaaaaa...', '...a........a...', '...a........a...', '..ab........ba..', '..aaaaaaaaaaaa..', '..a..........a..', '..a..........a..', '.ab..........ba.', '.aaaaaaaaaaaaaa.', '.a............a.', '.a............a.', '.a............a.', 'ab............ba', 'a..............a', 'a..............a', 'a..............a', 'a..............a', 'a..............a', 'a..............a']],
  phone: [12, 28, ['....aaaaaaaa....', '...aaa....aaa...', '.....bbbbbb.....', '....bbyyyybb..y.', '....bbybbybb.y..', '...bbbyyyybbby..', '...bbbbbbbbbb.yy', '................']],
  mop: [16, 6, ['............bb', '............bb', '...........bb.', '...........bb.', '..........bb..', '..........bb..', '.........bb...', '.........bb...', '........bb....', '........bb....', '.......bb.....', '.......bb.....', '......bb......', '......bb......', '.....bb.......', '.....bb.......', '....bb........', '....bb........', '..aaaaaaaa....', '..a.yy...a....', '.aaaaaaaaaa...', '..abbbbbba....', '..abbbbbba....', '..abbbbbba....', '..abbbbbba....', '...abbbba.....', '...abbbba.....', '...aaaaaa.....']],
};
const SMALL = { F: ['111', '100', '110', '100', '100'], R: ['110', '101', '110', '101', '101'], E: ['111', '100', '110', '100', '111'] };
function paper(c, x, y) { R(c, x + 1, y + 1, 19, 9, '#00000030'); R(c, x, y, 19, 9, '#fff6dc'); R(c, x + 8, y - 1, 3, 2, '#ffb81f'); [...'FREE'].forEach((l, i) => SMALL[l].forEach((r, j) => { for (let k = 0; k < 3; k += 1) if (r[k] === '1') R(c, x + 2 + i * 4 + k, y + 2 + j, 1, 1, '#e8493a'); })); }

/** The frame round every window. The picture inside is 40 by 37, from (2, 2). */
function frame(c, x, y, L) { R(c, x, y, 44, 42, L.shade); R(c, x, y + 39, 44, 3, L.wall); R(c, x, y + 41, 44, 1, L.pier); R(c, x + 1, y + 1, 42, 38, mix(L.shade, '#101633', 0.45)); }

export function empty(c, x, y, suite, L) {
  const [kind] = left(suite), key = { a: L.g1, b: L.g2, y: '#ffc53a', n: mix(L.glass, '#05081a', 0.55), p: '#ff9fb0' }; frame(c, x, y, L); R(c, x + 2, y + 2, 40, 37, L.glass); R(c, x + 2, y + 34, 40, 5, mix(L.glass, L.g1, 0.35));
  if (kind === 'blind') { for (let k = 0; k < 9; k += 1) for (let i = 0; i < 40; i += 1) R(c, x + 2 + i, y + 3 + k * 2 + Math.floor((i * k) / 60), 1, 1, k % 2 ? L.g1 : L.g2); R(c, x + 37, y + 3, 1, 26, L.g2); R(c, x + 36, y + 28, 3, 3, '#ffc53a'); } else { const [px, py, rows] = LEFTOVER[kind]; pic(c, x + 2 + px - 1, y + 2 + py - (py + rows.length > 37 ? py + rows.length - 37 : 0), rows, key); }
  if (suite % 7 === 2 || suite % 11 === 3) paper(c, x + (kind === 'ladder' || kind === 'mop' ? 4 : 5), y + 7);
  shine(c, x, y, 0.1);
}
function shine(c, x, y, a) { c.fillStyle = `rgba(255,255,255,${a})`; for (let j = 0; j < 37; j += 1) { const s = 34 - Math.floor(j * 0.7); for (const [o, w] of [[0, 5], [8, 2]]) { const from = Math.max(0, s + o), to = Math.min(40, s + o + w); if (to > from) c.fillRect(x + 2 + from, y + 2 + j, to - from, 1); } } }

/** Somebody at work. They're always whole: nothing's ever drawn over them, the shine on the glass included. */
export function office(c, x, y, o, parts, L, { hop = 0, dim = 0 } = {}) {
  const wall = WALLS[o.wall][1], lit = dim ? mix(wall, L.glass, dim) : wall; frame(c, x, y, L); R(c, x + 2, y + 2, 40, 37, lit); R(c, x + 2, y + 2, 40, 5, mix(lit, '#ffffff', 0.35)); R(c, x + 12, y + 2, 20, 1, '#ffffff');
  R(c, x + 2, y + 30, 40, 6, mix(lit, '#20284f', 0.1)); // the bottom of the wall
  R(c, x + 4, y + 8, 7, 9, mix(lit, '#20284f', 0.55)); R(c, x + 5, y + 9, 5, 7, '#fffdf4'); R(c, x + 5, y + 9, 5, 2, '#e8493a'); for (const [i, j] of [[0, 3], [2, 3], [4, 3], [0, 5], [2, 5]]) R(c, x + 5 + i, y + 9 + j, 1, 1, '#8d93ad'); // a calendar
  shine(c, x, y, 0.16);
  R(c, x + 2, y + 36, 40, 3, '#8a5632'); R(c, x + 2, y + 36, 40, 1, '#c08a55');
  thing(c, o.thing, x + 31, y + 26); parts.paint(c, o.picks, 1, { x: x + 5, y: y + 4 - hop });
  return c;
}
/** The light a window throws on the wall round it once it's dark. */
export function glow(c, x, y, o, L) { if (L !== LIGHT.night && L !== LIGHT.dusk) return; const [r, g, b] = [1, 3, 5].map((i) => parseInt(WALLS[o.wall][1].slice(i, i + 2), 16)); [[4, 0.1], [2, 0.16]].forEach(([n, a]) => { c.fillStyle = `rgba(${r},${g},${b},${a})`; c.fillRect(x - n, y - n, 44 + n * 2, 42 + n * 2); }); }

// ---- letters ---------------------------------------------------------------------------------------------------------
const row = (a) => a.split('/');
const BIG = {
  S: row('.######./########/##....##/##....../#######./.#######/......##/......##/##....##/########/.######.'), P: row('#######./########/##....##/##....##/##....##/########/#######./##....../##....../##....../##......'),
  A: row('.######./########/##....##/##....##/##....##/########/########/##....##/##....##/##....##/##....##'), C: row('.######./########/##....##/##....../##....../##....../##....../##....../##....##/########/.######.'),
  E: row('########/########/##....../##....../######../######../##....../##....../##....../########/########'), V: row('##....##/##....##/##....##/##....##/##....##/##....##/###..###/.######./.######./..####../...##...'),
  I: row('######/######/..##../..##../..##../..##../..##../..##../..##../######/######'), L: row('##....../##....../##....../##....../##....../##....../##....../##....../##....../########/########'),
  B: row('#######./########/##....##/##....##/#######./#######./##....##/##....##/##....##/########/#######.'), O: row('.######./########/##....##/##....##/##....##/##....##/##....##/##....##/##....##/########/.######.'),
  F: row('########/########/##....../##....../######../######../##....../##....../##....../##....../##......'), N: row('##....##/###...##/####..##/####..##/##.##.##/##.##.##/##..####/##..####/##...###/##....##/##....##'),
  U: row('##....##/##....##/##....##/##....##/##....##/##....##/##....##/##....##/##....##/########/.######.'),
};
export const wide = (t) => [...t].reduce((w, l) => w + (l === ' ' ? 5 : BIG[l][0].length + 1), -1);
export function letters(c, t, x, y, color, bend = () => 0) { let at = x; for (const l of t) { if (l !== ' ') { BIG[l].forEach((r, j) => { for (let i = 0; i < r.length; i += 1) if (r[i] === '#') R(c, at + i, y + j + bend(at + i), 1, 1, color); }); at += BIG[l][0].length + 1; } else at += 5; } }

// ---- the outside -----------------------------------------------------------------------------------------------------
export function sky(c, W, H, L, line) {
  const n = L.sky.length, step = line / n; L.sky.forEach((f, i) => R(c, 0, Math.floor(i * step), W, Math.ceil(step) + 1, f));
  for (let i = 1; i < n; i += 1) { const y = Math.floor(i * step); for (const [dy, m] of [[-3, 4], [-1, 2], [1, 2]]) for (let x = (dy === 1 ? 1 : 0); x < W; x += m) R(c, x, y + dy, 1, 1, dy < 0 ? L.sky[i] : L.sky[i - 1]); }
}
export function stars(c, W, H, L, line) { if (L !== LIGHT.night && L !== LIGHT.dusk) return; const r = rand(77), many = Math.round((W * line) / (L === LIGHT.night ? 900 : 2600)); for (let i = 0; i < many; i += 1) { const x = Math.floor(r() * W), y = Math.floor(r() ** 1.4 * line * 0.8), b = r(); R(c, x, y, 1, 1, b > 0.8 ? '#ffffff' : b > 0.4 ? '#a9b9f2' : '#5f72b8'); if (b > 0.95) { R(c, x - 1, y, 3, 1, '#cdd8ff'); R(c, x, y - 1, 1, 3, '#cdd8ff'); } } }
const disc = (c, x, y, r, f) => { for (let j = -r; j <= r; j += 1) { const w = Math.floor(Math.sqrt(r * r + r * 0.8 - j * j)); R(c, x - w, y + j, w * 2 + 1, 1, f); } };
export function lights(c, x, y, L) {
  if (L === LIGHT.night || L === LIGHT.dusk) { disc(c, x, y, 9, '#fff3cf'); disc(c, x - 3, y - 3, 2, '#ecd9a4'); disc(c, x + 3, y + 2, 1, '#ecd9a4'); disc(c, x - 1, y + 5, 1, '#ecd9a4'); } else { disc(c, x, y, 12, L === LIGHT.day ? '#fff0b0' : '#ffd28a'); disc(c, x, y, 9, '#ffe27a'); }
}
export function cloud(c, x, y, L) { const a = L === LIGHT.day ? '#ffffff' : mix(L.sky[3], '#ffffff', 0.35), b = L === LIGHT.day ? '#dcebf7' : L.sky[3]; R(c, x + 6, y, 12, 4, a); R(c, x + 2, y + 3, 24, 4, a); R(c, x, y + 6, 32, 3, a); R(c, x + 3, y + 9, 26, 1, b); }
export function palm(c, x, y, h, lean, L) {
  const bark = mix('#8a5a3c', L.shade, 0.35), light = mix(bark, '#ffffff', 0.18), leaf = mix('#2f9a63', L.glass, L === LIGHT.day ? 0.05 : 0.4), top = mix(leaf, '#ffffff', 0.2); let tx = x;
  for (let i = 0; i <= h; i += 1) { tx = Math.round(x + lean * (i / h) ** 1.7); R(c, tx, y - i, 3, 1, i % 4 ? bark : light); }
  const cx = tx + 1, cy = y - h; for (const [ax, ay, n] of [[-1, -0.5, 17], [1, -0.5, 17], [-1, 0.1, 15], [1, 0.1, 15], [-0.6, -1, 13], [0.6, -1, 13], [0.05, -1.1, 9]]) for (let i = 0; i < n; i += 1) { const t = i / n, px = Math.round(cx + ax * i), py = Math.round(cy + ay * i + t * t * 15); R(c, px, py, 1, 2, i < n * 0.35 ? top : leaf); if (i > 2) R(c, px, py + 2, 1, Math.round((1 - t) * 3) + 1, leaf); }
  R(c, cx - 2, cy, 5, 3, bark);
}

/** The whole block, without the people in it. (X, Y) is its top left, and it's WIDE by tall(floors). */
export function building(c, X, Y, floors, L, parts, desk) {
  const dark = L === LIGHT.night || L === LIGHT.dusk, base = Y + ROOF, foot = base + floors * FLOOR;
  // what's on the roof
  R(c, X + 40, base - 46, 42, 20, L.pier); R(c, X + 40, base - 46, 42, 2, L.wall); R(c, X + 46, base - 38, 8, 12, L.deep); R(c, X + 60, base - 41, 16, 8, L.shade); for (let i = 0; i < 4; i += 1) R(c, X + 61, base - 40 + i * 2, 14, 1, L.pier);
  R(c, X + 132, base - 60, 1, 34, L.shade); for (const [k, w] of [[0, 5], [6, 9], [12, 7]]) R(c, X + 132 - (w - 1) / 2, base - 55 + k, w, 1, L.shade); R(c, X + 126, base - 30, 13, 4, L.pier);
  R(c, X + 156, base - 36, 24, 10, L.pier); R(c, X + 156, base - 36, 24, 2, L.wall); for (let i = 0; i < 5; i += 1) R(c, X + 159 + i * 4, base - 32, 2, 4, L.shade);
  pic(c, X + 98, base - 42, ['..aaaaa......', '.abbbbbaa....', 'abbbbbbbba...', 'abbbbbbbcba..', '.abbbbbcbba..', '.abbbbcbbbba.', '..aabbbbbbba.', '....aabbbba..', '......aaaa...', '.....d.d.....', '....d...d....', '....d...d....', '...ddddddd...', '...d.....d...', '..d.......d..', '..d.......d..'], { a: L.shade, b: L.wall, c: '#e8493a', d: L.shade });
  // the wall
  R(c, X, base - 26, WIDE, foot - base + 26 + LOBBY, L.wall); R(c, X, base - 26, WIDE, 4, mix(L.wall, '#ffffff', 0.35)); R(c, X, base - 22, WIDE, 1, L.shade); R(c, X, base - 26, 3, foot - base + 26 + LOBBY, mix(L.wall, '#ffffff', 0.22)); R(c, X + WIDE - 4, base - 22, 4, foot - base + 22 + LOBBY, L.pier);
  for (let f = 0; f < floors; f += 1) {
    const y = base + f * FLOOR, n = floorName(floors - 1 - f); R(c, X, y + FLOOR - 1, WIDE, 1, L.pier);
    for (let i = 0; i < PER; i += 1) { const x = X + EDGE + i * STEP; R(c, x, y + 45, 44, 13, L.panel); R(c, x, y + 45, 44, 1, mix(L.panel, '#ffffff', 0.25)); R(c, x, y + 57, 44, 1, L.deep); for (const k of [10, 21, 32]) R(c, x + k, y + 46, 1, 11, L.deep); if (i < PER - 1) { R(c, x + 44, y, 4, FLOOR - 1, L.pier); R(c, x + 44, y, 1, FLOOR - 1, mix(L.pier, '#ffffff', 0.3)); } }
    void n;
  }
  // the banner, tied on at the corners
  const W = 164, bx = X + 18, by = base - 19, sag = (x) => Math.round(2.4 * Math.sin((Math.PI * (x - bx)) / W)), cloth = '#ff5f3f';
  for (const [x, s] of [[bx - 4, 1], [bx + W + 3, -1]]) for (let k = 0; k < 5; k += 1) R(c, x + k * s, by - 4 + k, 1, 1, mix(L.shade, '#101633', 0.3));
  for (let x = bx; x < bx + W; x += 1) { const s = sag(x); R(c, x, by + s + 17, 1, 2, '#00000026'); R(c, x, by + s, 1, 17, cloth); R(c, x, by + s, 1, 1, '#ff8468'); R(c, x, by + s + 16, 1, 1, '#cf4128'); }
  for (const x of [bx + 2, bx + W - 4]) for (const y of [2, 13]) R(c, x, by + y + sag(x), 2, 2, '#ffeecb'); letters(c, 'SPACE AVAILABLE', bx + Math.round((W - wide('SPACE AVAILABLE')) / 2), by + 3, '#fff6e2', sag);
  // the first floor
  R(c, X, foot, WIDE, 3, L.shade); R(c, X, foot + 3, WIDE, LOBBY - 3, mix(L.wall, L.pier, 0.35)); for (let i = 0; i < 9; i += 1) R(c, X, foot + 9 + i * 7, WIDE, 1, mix(L.wall, L.pier, 0.7)); R(c, X, foot + LOBBY - 5, WIDE, 5, L.shade);
  letters(c, 'OFFICE NOUN', X + Math.round((WIDE - wide('OFFICE NOUN')) / 2), foot + 7, dark ? '#ffd98a' : '#13204d');
  const dx = X + 78; R(c, dx - 2, foot + 24, 48, LOBBY - 24, L.shade); R(c, dx, foot + 26, 44, LOBBY - 26, '#ffd98a'); R(c, dx, foot + 26, 44, 4, '#fff1c9'); R(c, dx + 21, foot + 26, 2, LOBBY - 26, L.shade); for (const k of [2, 23]) { R(c, dx + k, foot + 30, 19, LOBBY - 34, '#ffe6ab'); R(c, dx + k, foot + 30, 19, 1, L.shade); R(c, dx + k, foot + LOBBY - 5, 19, 1, L.shade); } R(c, dx + 18, foot + 42, 1, 9, '#e8493a'); R(c, dx + 25, foot + 42, 1, 9, '#e8493a');
  for (let i = 0; i < 60; i += 1) { const col = Math.floor(i / 6) % 2 ? '#fff6e2' : '#ff5f3f'; R(c, dx - 8 + i, foot + 20, 1, 7 + (i % 6 === 0 || i % 6 === 5 ? 0 : 1), col); } R(c, dx - 8, foot + 20, 60, 1, '#cf4128');
  // the front desk, on the left, and the mail on the right
  R(c, X + 11, foot + 22, 58, 40, L.shade); R(c, X + 13, foot + 24, 54, 36, '#ffe6ab'); R(c, X + 13, foot + 24, 54, 3, '#fff6dc'); if (parts && desk) parts.paint(c, desk, 1, { x: X + 18, y: foot + 26 }); R(c, X + 13, foot + 58, 54, 3, '#8a5632'); R(c, X + 13, foot + 58, 54, 1, '#c08a55'); thing(c, 0, X + 54, foot + 48);
  R(c, X + 131, foot + 22, 58, 40, L.shade); R(c, X + 133, foot + 24, 54, 38, '#ffe6ab'); for (let j = 0; j < 5; j += 1) for (let i = 0; i < 8; i += 1) { R(c, X + 136 + i * 6, foot + 27 + j * 6, 5, 5, '#c08a55'); R(c, X + 137 + i * 6, foot + 28 + j * 6, 3, 1, (i * 3 + j * 5) % 7 === 0 ? '#fffdf4' : '#8a5632'); }
}
export function street(c, W, y, L, X) {
  R(c, 0, y, W, 9, L.walk); R(c, 0, y, W, 1, mix(L.walk, '#ffffff', 0.3)); for (let x = 7; x < W; x += 26) R(c, x, y + 1, 1, 7, mix(L.walk, L.road, 0.35)); R(c, 0, y + 8, W, 2, mix(L.walk, L.road, 0.6)); R(c, 0, y + 10, W, STREET - 10, L.road); for (let x = 4; x < W; x += 24) R(c, x, y + 21, 13, 2, mix(L.road, '#ffe27a', 0.65));
  pic(c, X + 64, y - 9, ['..rr...', '.rrrr..', '.rwrr..', 'rrrrrr.', '.rrrr..', '.rwrr..', '.rrrr..', '.rrrr..', 'rrrrrr.', 'rrrrrr.', 'kkkkkk.'], { r: '#e8493a', w: '#fffdf4', k: '#7c1d14' });
  pic(c, X + 140, y - 6, ['bbbbbbbbbbbbbbbbbbbbbbbb', '........................', 'bbbbbbbbbbbbbbbbbbbbbbbb', '........................', 'bbbbbbbbbbbbbbbbbbbbbbbb', '..k..................k..', '..k..................k..', '..k..................k..'], { b: '#a56b3e', k: L.shade });
}
/** The low roofs a long way behind. */
export function far(c, W, y, L) { const r = rand(9); let x = 0; while (x < W) { const w = 12 + Math.floor(r() * 26), h = 8 + Math.floor(r() * r() * 46); R(c, x, y - h, w, h, L.far); if (L === LIGHT.night || L === LIGHT.dusk) for (let k = 0; k < w / 5; k += 1) if (r() > 0.45) R(c, x + 2 + k * 5, y - h + 3 + Math.floor(r() * Math.max(1, h - 6)), 2, 2, '#ffcf7a'); x += w + (r() > 0.7 ? 6 : 0); } }
void LEFT;
