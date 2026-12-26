// The picture. The ride, the bells and the notes come from timeline.js. Original, CC0.
// Every floor's light is on a sensor: it comes on when the whole room is in view.
import { seconds, floors, journeys, state, passenger, pulse, sound, ease } from './timeline.js';
export { seconds, sound };
export const size = Object.freeze({ w: 1280, h: 720 });
const N = '#13204d', D = '#0b1533', W = '#fbf8f0', Y = '#ffb81f', R = '#ff5f3f', M = '#79d3bd', B = '#33488f', S = '#8fb4ff', P = '#ff9fb0', V = '#b79bff', K = '#ffeecb', T = '#d79a66', O = '#a8683f';
const RAIN = [R, Y, M, S, P, V, K];
const RX = 596, RW = 650, RH = 310, F = 276, CX = 104, CW = 462; // the room, its floor line, the car
const hash = n => { let x = Math.imul(n + 2317, 1597334677); x = Math.imul(x ^ x >>> 16, 2246822507); x = Math.imul(x ^ x >>> 13, 3266489909); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const box = (c, x, y, w, h, f, r = 0) => { c.fillStyle = f; c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); };
const disc = (c, x, y, r, f, ry = r) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); c.fill(); };
const shape = (c, d, f) => { c.fillStyle = f; c.fill(new Path2D(d)); };
const path = (c, d, s, w) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(new Path2D(d)); };
const fade = (c, a, f) => { c.save(); c.globalAlpha *= a; f(); c.restore(); };
const at = (c, x, y, a, f) => { c.save(); c.translate(x, y); c.rotate(a); f(); c.restore(); };
const words = (c, s, x, y, px, f, align = 'left', weight = 700) => { c.font = `${weight} ${px}px Lift, sans-serif`; c.textAlign = align; c.fillStyle = f; c.fillText(s, x, y); };
const glow = (c, x, y, r, a, rgb = '255,205,122') => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); box(c, x - r, y - r, r * 2, r * 2, g); };
const vert = (c, h, a, b) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
// things more than one floor needs
const pot = (c, x, y, h, f = R, leaf = M) => { path(c, `M${x} ${y - 28}q${h * .06} ${-h * .5} 0 ${-h}`, '#3f9b7f', 5); for (let j = 0; j < h / 22; j++) { const s = j % 2 ? 1 : -1, yy = y - 40 - j * 21; at(c, x, yy, s * -.45, () => disc(c, s * 17, 0, 18, leaf, 9)); } shape(c, `M${x - 20} ${y - 32}h40l-6 32h-28z`, f); box(c, x - 23, y - 38, 46, 9, f, 3); };
const plank = (c, x, y, w) => { box(c, x, y, w, 9, T, 3); box(c, x + 14, y + 9, 7, 16, O); box(c, x + w - 21, y + 9, 7, 16, O); };
const cabinet = (c, x, y, f, open = 0) => { box(c, x, y, 78, F - y, f, 5); for (let j = 0; j * 44 < F - y - 40; j++) { const o = j === 0 ? open : 0; if (o > .02) box(c, x + 10, y + 1 - o * 12, 58, 14, W, 2); box(c, x + 6 - o * 3, y + 7 + j * 44 + o * 5, 66 + o * 6, 37, 'rgba(255,255,255,.22)', 4); box(c, x + 27, y + 18 + j * 44 + o * 5, 24, 6, N, 3); } };
const bird = (c, x, y, s, flap, f) => { c.save(); c.translate(x, y); c.scale(s, s); shape(c, `M-26 0L0 ${-20 * flap}L6 4z`, f); shape(c, `M26 -4L2 ${-24 * flap}L-4 6z`, W); shape(c, 'M-26 0L6 10L26 -4L4 2z', K); c.restore(); };
const cloud = (c, x, y, s, f = W) => { for (const [dx, dy, r] of [[-28, 4, 17], [-8, -8, 23], [18, -4, 20], [36, 6, 13]]) disc(c, x + dx * s, y + dy * s, r * s, f); box(c, x - 42 * s, y + 3 * s, 88 * s, 18 * s, f, 9 * s); };

// one line for the sign, who works there and where, the walls, what stays put, what moves (t is the clock, p is the note being played)
const ROOMS = [
  { say: "everything's arrived.", who: ['day', 2], x: 330, wall: ['#e2835a', '#b8503f'], still(c) { for (let i = 0; i < 18; i++) { const x = 28 + i % 6 * 50, y = 36 + Math.floor(i / 6) * 42; box(c, x, y, 44, 36, '#7a2f33', 3); if (hash(i) > .3) { box(c, x + 5, y + 12, 34, 20, i % 3 ? W : K, 2); box(c, x + 28, y + 15, 7, 7, RAIN[i % 5], 1); } } for (const [x, y, w, h, f] of [[500, 206, 104, 70, T], [518, 152, 74, 54, '#e8b480'], [532, 112, 46, 40, T]]) { box(c, x, y, w, h, f, 3); box(c, x + w / 2 - 6, y, 12, h, R); } }, live(c, t, p) { at(c, 420, 210 - p * 26, .2 - p * .5, () => { box(c, -20, -13, 40, 26, W, 2); path(c, 'M-18 -11L0 4L18 -11', R, 3); }); } },
  { say: 'they like the radio.', who: ['day', 4], x: 270, wall: ['#8fd6bd', '#3f8f7c'], still(c) { for (let i = 0; i < 6; i++) { box(c, 20 + i * 104, 22, 92, 120, '#cdeee0', 4); box(c, 64 + i * 104, 22, 4, 120, '#3f8f7c'); } pot(c, 190, F, 130); pot(c, 450, F, 150, Y); pot(c, 516, F, 100, S); pot(c, 590, F, 160, P); }, live(c, t, p) { box(c, 420, 40, 84, 50, R, 8); disc(c, 444, 65, 15, N); disc(c, 444, 65, 8 + p * 4, K); box(c, 468, 52, 28, 6, K, 2); box(c, 468, 64, 20, 6, K, 2); path(c, 'M430 40L418 14', K, 3); fade(c, p, () => { for (let i = 1; i < 3; i++) path(c, `M${408 - i * 13} ${50 - i * 5}q${-8 - i * 2} 15 0 ${30 + i * 8}`, K, 4); }); } },
  { say: 'nobody measures.', who: ['night', 5], x: 450, wall: ['#6d5aa8', '#43356f'], still(c) { box(c, 176, 34, 230, 74, '#7a4a3a', 6); [[190, Y], [214, R], [238, M], [262, P]].forEach(([x, f], i) => { box(c, x, 40 + i * 5, 12, F - 40 - i * 5, f, 6); }); for (let i = 0; i < 3; i++) path(c, `M${302 + i * 30} 46V${F - 6}`, [K, S, V][i], 7); disc(c, 302, 46, 14, K); box(c, 322, 38, 20, 12, S, 3); }, live(c, t, p) { path(c, `M600 70Q${600 + Math.sin(t * 1.4) * 18} 170 ${592 + Math.sin(t * 1.4) * 30} 262`, M, 13); disc(c, 600, 70, 9, N); } },
  { say: 'since tuesday.', who: ['night', 2], x: 360, wall: ['#4a6aa8', '#2b3f78'], still(c) { box(c, 0, F - 6, 650, 12, '#8fc4ff'); box(c, 186, 150, 8, F - 150, O, 3); for (let i = 0; i < 3; i++) { const x = 196 + i * 0; path(c, `M190 ${156 + i * 34}h26`, O, 6); } shape(c, 'M200 160q26 0 24 96q-34 10 -54 0q-4 -96 30 -96z', Y); }, live(c, t, p) { for (let i = 0; i < 46; i++) { const x = 20 + hash(i) * 610, y = 88 + (hash(i + 70) * 190 + t * 190) % 180; if (x > 320 && x < 540 && y > 96) continue; path(c, `M${x} ${y}l-3 13`, '#bcd9ff', 3); } cloud(c, 120, 56, 1.25); cloud(c, 560, 54, 1.35); cloud(c, 335, 50, 1.4 + p * .08, '#e4e8f7'); for (let i = 0; i < 5; i++) { const q = (t * .8 + hash(i)) % 1; fade(c, 1 - q, () => { c.strokeStyle = W; c.lineWidth = 2.5; c.beginPath(); c.ellipse(90 + i * 120, F + 2, 6 + q * 22, 2 + q * 5, 0, 0, 7); c.stroke(); }); } } },
  { say: 'refill here.', who: ['night', 0], x: 470, wall: ['#f2c67a', '#d98a4a'], still(c) { plank(c, 176, 108, 250); for (let i = 0; i < 4; i++) { const x = 200 + i * 58, f = [M, R, S, P][i]; box(c, x, 74, 32, 34, f, 5); path(c, `M${x + 30} 92l14 -16`, f, 6); path(c, `M${x + 2} 84q-14 2 -2 18`, f, 4); } box(c, 240, 170, 128, 20, W, 8); box(c, 256, 188, 96, F - 188, '#e8e2f2', 6); path(c, 'M304 170v-22h26v10', '#8a93b8', 8); pot(c, 200, F, 70); }, live(c, t, p) { const y = (t * 90) % 26; for (let i = 0; i < 2; i++) if (y + i * 13 < 22) disc(c, 330, 162 + (y + i * 13) % 26, 4, S, 5); disc(c, 278, 206, 5 + p * 3, R); disc(c, 330, 206, 5 + p * 3, S); } },
  { say: 'one two. one two.', who: ['day', 0], x: 420, wall: ['#c2465e', '#7a2446'], still(c) { for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) box(c, 20 + i * 126, 24 + j * 46, 112, 38, i + j & 1 ? '#a8364f' : '#8f2a48', 6); box(c, 176, 168, 94, F - 168, N, 8); disc(c, 223, 224, 30, '#2b3f78'); disc(c, 223, 224, 11, K); disc(c, 223, 186, 9, K); }, live(c, t, p) { path(c, `M392 ${F}V138`, K, 5); box(c, 368, F - 6, 48, 6, K, 3); at(c, 392, 138, -.3, () => box(c, -11, -30, 22, 36, '#a9b2cc', 11)); at(c, 600, 212, 0, () => { box(c, -36, 0, 72, 56, Y, 8); box(c, -40, -4, 80, 10, W, 4); at(c, -52, -40 + p * 26, .7 + p * .3, () => box(c, 0, 0, 60, 7, T, 3)); }); disc(c, 612, 112, 34, Y, 6 + p * 4); path(c, `M612 112V204`, K, 4); fade(c, p, () => { for (let i = 0; i < 3; i++) path(c, `M${356 - i * 14} ${122 - i * 6}q-8 14 0 ${28 + i * 10}`, K, 4); }); } },
  { say: 'they were memos.', who: ['day', 5], x: 250, wall: ['#9cc3ff', '#5b7fd0'], still(c) { box(c, 420, 214, 200, 12, T, 3); box(c, 436, 226, 10, F - 226, O); box(c, 594, 226, 10, F - 226, O); for (let i = 0; i < 6; i++) box(c, 440 + hash(i) * 6, 206 - i * 6, 70, 7, i % 2 ? W : K, 1); }, live(c, t, p) { for (let i = 0; i < 8; i++) { const x = (i * 88 + t * (18 + i % 3 * 5)) % 700 - 30, y = 52 + (i * 37) % 92 + Math.sin(t * 1.5 + i) * 9; bird(c, x, y, .8 + i % 3 * .16, .6 + Math.abs(Math.sin(t * 4 + i * 1.3)) * .7, RAIN[i % 6]); } bird(c, 566, 194 - p * 34, .95, .5 + p, P); } },
  { say: 'one glove, mostly.', who: ['night', 10], x: 460, wall: ['#7fb8a0', '#4a7a78'], still(c) { plank(c, 170, 76, 260); plank(c, 170, 158, 260); path(c, 'M196 76v-20q22 -26 44 0v20z', N, 6); shape(c, 'M196 76v-18q22 -26 44 0v18z', V); box(c, 262, 40, 14, 36, R, 5); box(c, 280, 34, 14, 42, R, 5); box(c, 298, 40, 14, 36, R, 5); box(c, 260, 56, 56, 20, R, 7); disc(c, 356, 60, 16, Y); box(c, 340, 60, 32, 6, Y, 3); box(c, 390, 44, 8, 32, T); shape(c, 'M370 50q24 -34 48 0z', S); for (let i = 0; i < 4; i++) { const x = 190 + i * 58; box(c, x, 128, 40, 30, [K, P, M, Y][i], 4); box(c, x + 14, 122, 12, 8, O, 3); } box(c, 184, 206, 230, F - 206, T, 5); box(c, 184, 206, 230, 11, '#e8b480', 4); words(c, 'lost', 299, 252, 30, K, 'center'); }, live(c, t, p) { at(c, 222, 200, Math.sin(p * 9) * .16 * p, () => { disc(c, 0, 4, 15, Y, 9); disc(c, 0, -6, 11, Y); disc(c, 0, -20, 4, N); }); } },
  { say: 'mind the door.', who: ['day', 7], x: 470, wall: ['#f0a04a', '#c2603a'], still(c) { box(c, 176, 28, 250, F - 28, '#7a3a34', 6); for (let i = 0; i < 2; i++) box(c, 184, 104 + i * 78, 234, 8, T); [[212, R], [262, S], [312, M]].forEach(([x, f], i) => { disc(c, x, 78, 22, f); if (i === 0) path(c, `M${x - 21} 78h42M${x} 57v42`, N, 3); if (i === 1) path(c, `M${x - 18} 64q18 14 36 0M${x - 18} 92q18 -14 36 0`, W, 3); }); for (let i = 0; i < 3; i++) { disc(c, 216 + i * 48, 146, 17, [Y, P, V][i], 21); box(c, 212 + i * 48, 160, 8, 22, K, 2); } for (let i = 0; i < 9; i++) disc(c, 200 + i * 23, 264 - i % 2 * 14, 10, '#d9f25a'); box(c, 366, 50, 10, 54, T, 3); box(c, 388, 50, 10, 54, T, 3); }, live(c, t, p) { const q = Math.abs(Math.sin(t * 3)); disc(c, 446, F - 12 - q * 60, 12, '#d9f25a'); } },
  { say: 'it hums back.', who: ['night', 9], x: 480, wall: ['#e79bb8', '#a85b9b'], still(c) { box(c, 180, 66, 280, F - 66, '#7d3f86', 34); box(c, 192, 78, 256, F - 96, '#c77fc2', 26); }, live(c, t, p) { const g = (x, y, r, a, f) => at(c, x, y, a, () => { for (let i = 0; i < 8; i++) at(c, 0, 0, i * Math.PI / 4, () => box(c, -r * .22, -r * 1.2, r * .44, r * 1.2, f, r * .2)); disc(c, 0, 0, r * .92, f); disc(c, 0, 0, r * .4, '#7d3f86'); }); g(256, 146, 44 + p * 3, t * .5, P); g(344, 128, 32 + p * 2, -t * .69 + .2, Y); g(388, 204, 40 + p * 3, t * .55, M); g(290, 226, 27, -t * .82, S); for (let i = 0; i < 3; i++) { const q = (t * .3 + i / 3) % 1; fade(c, 1 - q, () => disc(c, 226 + i * 90 + Math.sin(q * 6 + i) * 8, 62 - q * 44, 8 + q * 9, K)); } } },
  { say: 'third game. no score.', who: ['day', 12], x: 496, wall: ['#5fb9d6', '#3a78b0'], still(c) { for (let i = 0; i < 5; i++) box(c, 24 + i * 126, 30, 100, 6, 'rgba(255,255,255,.4)', 3); box(c, 0, F - 4, 650, 38, '#2f8f78'); box(c, 0, F + 8, 650, 4, W); box(c, 384, 196, 7, F - 196, W); box(c, 340, 200, 96, 48, 'rgba(255,255,255,.35)'); for (let i = 0; i < 9; i++) box(c, 340 + i * 12, 200, 1.5, 48, 'rgba(255,255,255,.7)'); box(c, 336, 196, 104, 7, W, 2); }, live(c, t, p) { const u = t * 1.5 % 2, d = u < 1 ? u : 2 - u; disc(c, 196 + d * 292, 170 - Math.sin(u % 1 * Math.PI) * 62, 11, '#e4f56a'); disc(c, 193 + d * 292, 167 - Math.sin(u % 1 * Math.PI) * 62, 2, '#7f9a2a'); at(c, 482, 200, -.3 + (d > .8 ? .4 : 0), () => { disc(c, 0, -16, 15, R, 20); box(c, -4, 2, 8, 20, K, 2); }); } },
  { say: 'soup at all hours.', who: ['night', 7], x: 470, wall: ['#3c4a8c', '#28305f'], still(c) { box(c, 200, 26, 150, 92, '#131a40', 6); for (let i = 0; i < 16; i++) disc(c, 208 + hash(i) * 134, 34 + hash(i + 9) * 76, 1.8, K); box(c, 272, 26, 5, 92, '#4d5da8'); path(c, 'M400 30h210', '#8a93b8', 5); for (let i = 0; i < 4; i++) { const x = 424 + i * 50; path(c, `M${x} 30v26`, '#8a93b8', 4); disc(c, x, 70, 16, [R, Y, M, P][i], i % 2 ? 9 : 16); } box(c, 180, 200, 262, 12, K, 3); box(c, 188, 212, 246, F - 212, R, 4); for (let i = 0; i < 3; i++) box(c, 198 + i * 80, 222, 66, F - 230, '#d9462f', 4); }, live(c, t, p) { for (let i = 0; i < 3; i++) { const x = 230 + i * 80; fade(c, .7, () => path(c, `M${x} ${132 - p * 6}q10 -10 0 -20t0 -18`, K, 4)); box(c, x - 28, 162, 56, 38, [M, Y, V][i], 6); at(c, x, 160 - Math.abs(Math.sin(t * 7 + i)) * 5 * (.3 + p), Math.sin(t * 7 + i) * .06, () => { box(c, -31, -5, 62, 8, W, 4); disc(c, 0, -8, 5, N); }); } } },
  { say: 'real clouds.', who: ['night', 6], x: 480, wall: ['#7fa0e8', '#4d62b8'], still(c) { for (let i = 0; i < 6; i++) { const x = 172 + i % 3 * 98, y = 34 + Math.floor(i / 3) * 118; box(c, x, y, 88, 108, '#33488f', 7); box(c, x + 7, y + 7, 74, 78, '#a9c4ff', 5); box(c, x + 24, y + 91, 40, 9, K, 2); } }, live(c, t, p) { for (let i = 0; i < 6; i++) cloud(c, 214 + i % 3 * 98, 82 + Math.floor(i / 3) * 118 + Math.sin(t + i * 1.4) * 5, .62 + (i === 2 ? p * .08 : 0), i === 4 ? '#c9cede' : W); const q = t / 4 % 1; cloud(c, 560, 90 - Math.sin(q * 6.28) * 10, .9); } },
  { say: 'take one home.', who: ['night', 1], x: 500, wall: ['#b8d98a', '#6fa35f'], still(c) { plank(c, 170, 96, 300); plank(c, 170, 186, 300); for (let i = 0; i < 6; i++) { const x = 194 + i * 48; box(c, x - 11, 66, 22, 30, 'rgba(255,255,255,.75)', 5); box(c, x - 9, 78, 18, 17, '#a9d9ff', 4); path(c, `M${x} 84q${i % 2 ? 8 : -8} -20 0 -36`, '#3f8f6a', 4); disc(c, x + (i % 2 ? 6 : -6), 52, 9, '#3f8f6a', 6); disc(c, x, 44, 8, i % 3 ? '#4fae82' : P, 7); } for (let i = 0; i < 4; i++) pot(c, 204 + i * 74, 186, 40, RAIN[i]); }, live(c, t, p) { for (let i = 0; i < 4; i++) { const x = 204 + i * 74; box(c, x - 19, 222, 38, F - 222, RAIN[i + 2], 4); at(c, x, 222, Math.sin(t * 1.8 + i) * .1, () => { path(c, `M0 0v${-14 - p * 8}`, '#3f8f6a', 4); disc(c, -6, -16 - p * 8, 7, '#4fae82', 4); disc(c, 6, -18 - p * 8, 7, '#4fae82', 4); }); } } },
  { say: 'every color but one.', who: ['night', 8], x: 490, wall: ['#f4d7a0', '#d9a86a'], still(c) { box(c, 172, 26, 304, F - 40, O, 6); for (let i = 0; i < 18; i++) { const x = 188 + i % 6 * 48, y = 42 + Math.floor(i / 6) * 66; box(c, x - 4, y, 40, 52, '#7a4a3a', 3); if (i === 9) continue; const f = RAIN[i * 3 % 7]; box(c, x, y + 4, 32, 6, K, 2); box(c, x + 4, y + 10, 24, 30, f, 2); for (let k = 0; k < 4; k++) box(c, x + 4, y + 14 + k * 7, 24, 2, 'rgba(19,32,77,.2)'); box(c, x, y + 40, 32, 6, K, 2); } }, live(c, t, p) { path(c, `M332 ${166}Q420 ${250 + Math.sin(t * 2) * 12} 512 196`, S, 4); at(c, 350, 262, t * 2, () => { disc(c, 0, 0, 15, S); path(c, 'M-10 -6q10 8 20 0M-10 6q10 -8 20 0', N, 2); }); } },
  { say: 'staff only.', who: ['day', 6], x: 420, dy: -44, wall: ['#ffc37a', '#ff8f7a'], still(c) { disc(c, 240, 150, 46, '#fff0c9'); glow(c, 240, 150, 150, .5, '255,240,200'); path(c, 'M80 50q10 -10 20 0q10 -10 20 0M520 66q10 -10 20 0q10 -10 20 0', N, 4); }, live(c, t, p, front) { for (let k = 0; k < 4; k++) { if ((k > 1) !== !!front) continue; let d = `M0 ${206 + k * 24}`; for (let x = 0; x <= 650; x += 26) d += `L${x} ${(206 + k * 24 + Math.sin(x / 48 + t * (1 + k * .16) + k * 1.7) * 6).toFixed(1)}`; shape(c, d + 'L650 310L0 310z', ['#5fa8d6', '#4a8ec8', '#3a74b4', '#2b5c9a'][k]); } if (!front) { const y = 232 + Math.sin(t * 1.2) * 5; shape(c, `M400 ${y}h188l-26 40h-136z`, R); box(c, 394, y - 6, 200, 9, W, 4); } } },
  { say: 'shh.', who: ['night', 3], x: 486, wall: ['#7a4a5c', '#4f2f48'], still(c) { box(c, 168, 22, 300, F - 22, '#8a5038', 5); for (let r = 0; r < 3; r++) { box(c, 178, 32 + r * 82, 280, 70, '#4a2838', 3); let x = 184; for (let i = 0; x < 440; i++) { const w = 11 + hash(i + r * 40) * 13, h = 40 + hash(i * 3 + r) * 24; box(c, x, 102 + r * 82 - h, w, h, RAIN[(i * 5 + r) % 7], 2); box(c, x + 2, 110 + r * 82 - h, w - 4, 3, 'rgba(19,32,77,.35)'); x += w + 1.5; } } path(c, 'M480 26V240M516 26V240', T, 6); for (let i = 0; i < 5; i++) path(c, `M480 ${50 + i * 40}H516`, T, 5); }, live(c, t, p) { glow(c, 592, 110, 90, .4 + p * .25); path(c, 'M592 0V88', N, 3); shape(c, 'M566 112q26 -46 52 0z', Y); } },
  { say: 'a to b.', who: ['day', 13], x: 492, wall: ['#a9b2dc', '#7079b0'], still(c) {}, live(c, t, p) { for (let i = 0; i < 4; i++) cabinet(c, 156 + i * 80, 62 + i % 2 * 26, [B, R, '#3f8f7c', '#7d5fc4'][i], i === Math.floor(t / 1.1) % 4 ? p : 0); const q = t * .9 % 1; at(c, 500 - q * 150, 60 - Math.sin(q * Math.PI) * 34, q * 5, () => box(c, -14, -10, 28, 20, W, 2)); } },
  { say: 'needs a ladder.', who: ['day', 9], x: 440, wall: ['#f2a7a0', '#c9607a'], still(c) { plank(c, 150, 66, 470); shape(c, 'M430 66q-10 -40 22 -44q32 4 22 44z', M); box(c, 500, 30, 44, 36, V, 4); box(c, 518, 30, 8, 36, Y); disc(c, 580, 50, 16, Y); path(c, 'M560 66h40', N, 5); }, live(c, t, p) { at(c, 390, 62, Math.sin(t * 2) * .04, () => { box(c, -16, -34, 32, 34, R, 4); box(c, -12, -44, 24, 11, K, 3); }); } },
  { say: 'whose sock?', who: ['day', 1], x: 490, wall: ['#a9e0ea', '#6aa9cf'], still(c) { path(c, 'M12 34Q320 62 640 34', K, 3); for (const x of [180, 292]) { box(c, x, 166, 104, F - 166, W, 8); box(c, x + 10, 174, 40, 9, '#c9c3da', 3); disc(c, x + 84, 179, 6, R); } }, live(c, t, p) { [[196, R, 0], [262, W, 1], [322, V, 0], [392, Y, 2], [452, M, 1], [560, P, 0]].forEach(([x, f, k], i) => at(c, x, 48 - Math.abs(x - 320) * .025, Math.sin(t * 1.6 + i) * .08, () => { if (k === 0) { box(c, -10, 0, 20, 40, f, 4); box(c, -10, 28, 34, 17, f, 8); } if (k === 1) { box(c, -21, 0, 42, 50, f, 3); box(c, -33, 0, 66, 17, f, 5); } if (k === 2) box(c, -24, 0, 48, 58, f, 2); box(c, -3, -7, 6, 14, T, 2); })); for (const [i, x] of [232, 344].entries()) { disc(c, x, 230, 34, N); disc(c, x, 230, 28, '#8fc4ff'); at(c, x, 230, t * (3 + i) + p, () => { disc(c, 10, 6, 11, RAIN[i * 2]); disc(c, -10, 2, 9, RAIN[i + 3]); disc(c, 0, -12, 8, W); }); } } },
  { say: 'two hands, one rabbit.', who: ['night', 4], x: 496, wall: ['#5a2f5e', '#35203f'], still(c) { box(c, 180, 26, 292, 200, '#fff0c9', 8); glow(c, 326, 126, 170, .5, '255,214,138'); for (const x of [158, 462]) for (let i = 0; i < 2; i++) box(c, x + i * 16, 12, 17, 238, i ? '#c9372c' : '#e2543f'); box(c, 150, 8, 352, 18, R, 6); }, live(c, t, p) { const w = Math.sin(t * 1.4) * 26, e = Math.sin(t * 5) * .1 + p * .16; c.save(); c.translate(322 + w, 166 - Math.abs(Math.sin(t * 2.8)) * 14); disc(c, 0, 12, 42, '#2b2148', 32); disc(c, 34, -20, 24, '#2b2148', 21); at(c, 28, -34, -.24 - e, () => disc(c, 0, -26, 8, '#2b2148', 28)); at(c, 42, -34, .14 + e, () => disc(c, 0, -26, 8, '#2b2148', 28)); disc(c, -42, 8, 10, '#2b2148'); disc(c, 42, -23, 3, '#fff0c9'); c.restore(); } },
  { say: 'lie down a minute.', who: ['day', 11], x: 480, wall: ['#e89a72', '#a8506a'], still(c) { for (const [x, y, r, k, f] of [[250, 252, 66, 24, '#6b5a78'], [246, 214, 50, 18, '#8a7794'], [252, 184, 36, 14, '#a893ae'], [248, 160, 23, 10, '#cbb7cc'], [400, 256, 44, 20, '#7d6a88'], [402, 226, 29, 13, '#b09cb8']]) { disc(c, x, y, r, f, k); disc(c, x - r * .3, y - k * .4, r * .35, 'rgba(255,255,255,.2)', k * .22); } }, live(c, t, p) { glow(c, 250, 250, 130, .25 + p * .2); for (let i = 0; i < 5; i++) { const q = (t * .22 + i / 5) % 1; fade(c, Math.sin(q * Math.PI) * .7, () => path(c, `M${212 + i * 48} ${140 - q * 80}q12 -12 0 -24t0 -22`, K, 5)); } } },
  { say: 'still looking.', who: ['day', 10], x: 440, wall: ['#1d2660', '#3a2f78'], still(c) { box(c, 0, 0, 650, 160, '#121a48'); for (let i = 0; i < 70; i++) disc(c, hash(i) * 650, hash(i + 80) * 156, 1 + hash(i + 7) * 1.7, i % 9 ? W : Y); shape(c, 'M0 0H650V160Q325 -120 0 160z', '#3a2f78'); path(c, 'M0 160Q325 -120 650 160', V, 8); }, live(c, t, p) { path(c, `M300 196L262 ${F}M300 196L338 ${F}M300 196V${F}`, K, 7); at(c, 300, 188, -.5 + Math.sin(t * .5) * .07, () => { box(c, -76, -17, 60, 34, Y, 5); box(c, -20, -21, 78, 42, R, 6); box(c, 54, -27, 38, 54, N, 6); box(c, -88, -10, 16, 20, N, 4); }); const q = t * .35 % 1; fade(c, Math.sin(q * Math.PI), () => path(c, `M${250 + q * 190} ${56 + q * 26}l-34 -6`, K, 4)); } },
  { say: 'smell the tomatoes.', who: ['night', 11], x: 480, wall: ['#ffb27a', '#e87a78'], still(c) { box(c, 0, 0, 650, 180, '#ffcf9a'); for (let i = 0; i < 9; i++) { const h = 40 + hash(i + 3) * 80; box(c, i * 74, 200 - h, 66, h, i % 2 ? '#e8906e' : '#d97a6a'); for (let k = 0; k < 4; k++) if (hash(i * 7 + k) > .5) box(c, i * 74 + 12 + k % 2 * 24, 210 - h + Math.floor(k / 2) * 20, 10, 11, '#ffe6b0'); } box(c, 0, 196, 650, 8, W, 3); for (let i = 0; i < 17; i++) box(c, i * 40, 200, 5, F - 200, W); for (let i = 0; i < 3; i++) { const x = 176 + i * 96; box(c, x, 236, 84, 40, O, 4); for (let k = 0; k < 3; k++) { path(c, `M${x + 16 + k * 26} 238v${-60 - k % 2 * 18}`, '#3f8f6a', 4); disc(c, x + 10 + k * 26, 200, 8, R); disc(c, x + 22 + k * 26, 216, 8, k % 2 ? Y : R); disc(c, x + 16 + k * 26, 180 - k % 2 * 18, 12, '#4fae82', 8); } } }, live(c, t, p) { const x = 300 + Math.sin(t * .8) * 110, y = 120 + Math.sin(t * 2.1) * 20, w = Math.abs(Math.sin(t * 12)); disc(c, x - 5, y - 8, 7, 'rgba(255,255,255,.8)', 4 + w * 6); disc(c, x + 5, y - 8, 7, 'rgba(255,255,255,.8)', 4 + w * 6); disc(c, x, y, 13, Y, 9); box(c, x - 4, y - 8, 4, 16, N); box(c, x + 4, y - 6, 3, 12, N); } },
];
// four passengers, and how far down their picture the top of the head is
const RIDERS = [{ who: ['day', 3], top: 8 }, { who: ['day', 8], top: 14 }, { who: ['night', 12], top: 6 }, { who: ['night', 13], top: 10 }];
export const cast = [...ROOMS.map(r => r.who), ...RIDERS.map(r => r.who)];

let stills = [], sheets, skyline, loaded;
export function load() {
  return loaded ||= (async () => {
    await Promise.all([500, 700].map(async weight => { const f = new FontFace('Lift', `url(${new URL(`../../lights/jost-latin-${weight}-normal.woff2`, import.meta.url)})`, { weight: String(weight) }); await f.load(); document.fonts.add(f); }));
    sheets = Object.fromEntries(await Promise.all(['day', 'night'].map(async n => { const i = new Image(); i.src = new URL(`../../hello/${n}.png`, import.meta.url); await i.decode(); return [n, i]; })));
    skyline = canvas(1280, 720); const k = skyline.getContext('2d'); box(k, 0, 0, 1280, 720, vert(k, 720, '#1a1c50', '#d9707a'));
    for (let i = 0; i < 90; i++) disc(k, hash(i) * 1280, hash(i + 200) * 340, 1 + hash(i + 50), 'rgba(255,243,214,.8)');
    for (let i = 0; i < 20; i++) { const h = 90 + hash(i + 31) * 210, x = i * 66 - 10; box(k, x, 720 - h, 62, h, i % 2 ? '#5a3a78' : '#4a3270'); for (let j = 0; j < Math.floor(h / 26) * 3; j++) if (hash(j * 3 + i * 11) > .55) box(k, x + 10 + j % 3 * 16, 732 - h + Math.floor(j / 3) * 26, 9, 12, '#ffcf7a'); }
    stills = ROOMS.map((r, i) => { const out = canvas(RW, RH), c = out.getContext('2d'); box(c, 0, 0, RW, RH, vert(c, F, ...r.wall)); box(c, 0, F - 6, RW, 6, 'rgba(19,20,60,.25)'); box(c, 0, F, RW, RH - F, vert(c, RH, '#7a4a48', '#5c3440')); for (let j = 0; j < 9; j++) box(c, j * 80 + i * 13 % 60, F, 2, RH - F, 'rgba(20,8,24,.2)'); r.still(c); return out; });
  })();
}
function noun(c, [sheet, i], x, foot, big, lean = 0, shadow = true) {
  c.save(); if (shadow) disc(c, x + big / 2, foot - 1, big * .36, 'rgba(16,6,24,.32)', big * .045);
  c.translate(x + big / 2, foot); c.rotate(lean); c.imageSmoothingEnabled = false; c.drawImage(sheets[sheet], i * 32, 0, 32, 32, -big / 2, -big, big, big); c.restore();
}
function ladder(c, h) { path(c, `M-17 0L-13 ${-h}M17 0L13 ${-h}`, Y, 7); for (let j = 1; j * 25 < h; j++) path(c, `M-15 ${-j * 25}H15`, Y, 5); }
function carried(c, name) {
  if (name === 'parcel') { box(c, -28, -42, 56, 42, T, 3); box(c, -5, -42, 10, 42, R); }
  if (name === 'ladder') { c.save(); c.translate(-58, -8); c.rotate(Math.PI / 2); ladder(c, 116); c.restore(); }
  if (name === 'can') { box(c, -20, -34, 38, 34, M, 5); path(c, 'M16 -14l20 -18', M, 7); path(c, 'M-20 -28q-16 4 0 20', M, 5); }
  if (name === 'paddle') { at(c, 0, -6, 1.35, () => { disc(c, 0, -26, 17, R, 23); box(c, -5, -6, 10, 24, K, 3); }); }
}
const BIG = 128, HOP = t => Math.abs(Math.sin(t * Math.PI * 2.2));
function rider(c, j, x, foot, hop) {
  const r = RIDERS[journeys.indexOf(j)]; noun(c, r.who, x, foot - hop * 8, BIG, hop ? Math.sin(hop * 3) * .03 : 0);
  c.save(); c.translate(x + BIG / 2, foot - hop * 8 - BIG + r.top); carried(c, j.prop); c.restore();
}
function room(c, i, t, lit) {
  c.drawImage(stills[i], 0, 0); const r = ROOMS[i], p = pulse(t, i);
  if (lit < 1) box(c, 0, 0, RW, RH, `rgba(14,12,44,${(.78 * (1 - lit)).toFixed(3)})`);
  if (lit <= 0) return;
  fade(c, lit, () => {
    r.live(c, t, p);
    noun(c, r.who, r.x, F + 8 + (r.dy || 0) + (i === 15 ? Math.sin(t * 1.2) * 5 : 0) - p * 7, 144, Math.sin(t * 1.3 + i) * .012, i !== 15);
    if (i === 15) r.live(c, t, p, true);
    for (const j of journeys) {
      if (i === j.from && t < j.from * 4.5 + .5) rider(c, j, 14, F + 12, 0);
      if (i === j.to && t > j.to * 4.5 + 2.5) {
        if (j.prop !== 'ladder') rider(c, j, 14, F + 12, 0);
        else { const up = ease((t - j.to * 4.5 - 2.6) / .7), who = RIDERS[journeys.indexOf(j)].who; at(c, 300, F + 8, 0, () => ladder(c, 206)); noun(c, who, 14 + up * 110, F + 12 - up * 84, BIG, 0, up < .1); if (up > .1) { box(c, 124, F - 72, 128, 9, T, 3); path(c, `M136 ${F - 64}V${F + 8}M240 ${F - 64}V${F + 8}`, O, 7); } }
      }
    }
  });
}
function roof(c, t, lit, zoom, drift) {
  // no walls up here. the building carries on overhead anyway.
  box(c, -420, RH - 6, 2140, 56, vert(c, 420, '#8a4d5c', '#6a3a58')); box(c, -420, RH - 14, 2140, 12, '#ffcf9a', 3);
  for (const x of [80, 1200]) { box(c, x, -50, 26, RH + 40, '#4a2f68'); box(c, x - 8, -50, 42, 16, '#ffcf9a', 3); }
  for (const [x, w] of [[-400, 480], [106, 1094], [1226, 480]]) { path(c, `M${x} 40Q${x + w / 2} 130 ${x + w} 40`, 'rgba(255,238,203,.7)', 3); const n = Math.round(w / 70); for (let i = 1; i < n; i++) { const u = i / n, bx = x + u * w, by = 40 + 4 * u * (1 - u) * 45 + 9, on = .55 + .45 * Math.sin(t * 3 + i * 1.9); glow(c, bx, by, 34, .35 * on); disc(c, bx, by, 8, RAIN[i % 7]); } }
  for (const [x, h, f] of [[-360, 150, R], [-150, 110, Y], [1130, 170, S], [1330, 120, R], [1600, 150, P]]) pot(c, x, RH - 12, h, f);
  box(c, 640, RH - 78, 170, 12, K, 5); box(c, 660, RH - 66, 10, 54, O); box(c, 780, RH - 66, 10, 54, O); for (let i = 0; i < 4; i++) { box(c, 654 + i * 38, RH - 104, 24, 26, RAIN[i], 4); }
  [[-290, ['night', 0]], [-60, ['day', 5]], [840, ['night', 3]], [985, ['day', 12]], [1400, ['night', 5]]].forEach(([x, who], i) => {
    // nobody gets cut off by the edge of the screen
    const left = 640 + drift + (x - 640) * zoom, seen = Math.min(lit, ease(Math.min(left - 6, 1274 - left - 144 * zoom) / 60)); if (seen <= 0) return;
    fade(c, seen, () => noun(c, who, x, RH - 12 - Math.abs(Math.sin(t * 2.4 + i)) * 10, 144, Math.sin(t * 2.4 + i) * .04));
  });
}
function car(c, t, level) {
  const y = 0, floor = Math.round(level) % 25;
  path(c, `M${CX + 200} -900V-26M${CX + 262} -900V-26`, '#c9c3da', 5);
  box(c, CX - 10, -30, CW + 20, RH + 48, '#7a2f33', 16); box(c, CX - 4, -24, CW + 8, RH + 36, R, 12); box(c, CX + 12, y - 4, CW - 24, F + 8, vert(c, F, '#fff0c9', '#ffd08a'), 6);
  for (let i = 1; i < 6; i++) box(c, CX + 12 + i * 73, y - 4, 2, F + 8, 'rgba(168,104,63,.25)'); box(c, CX + 12, F, CW - 24, 24, '#7a4a48', 4); box(c, CX + 12, 186, CW - 24, 7, T, 3);
  // which floor, and a button for each one we've passed
  box(c, CX + 28, 14, 112, 74, N, 10); words(c, floor === 24 ? '↑' : String(floor + 1).padStart(2, '0'), CX + 84, 71, 54, Y, 'center');
  for (let i = 0; i < 24; i++) disc(c, CX + 176 + i % 8 * 32, 26 + Math.floor(i / 8) * 25, 9, i <= level + .02 && level < 24.5 ? (i === floor ? R : Y) : '#e0b98a');
  const age = t - (level >= 24 ? 108 : Math.floor(level) * 4.5); if (age >= 0 && age < 1.1) fade(c, 1 - age / 1.1, () => { c.strokeStyle = R; c.lineWidth = 5; c.beginPath(); c.arc(CX + 84, 51, 62 + age * 26, 0, 7); c.stroke(); });
}
// the floor we're nearest to, for the page to say in bigger letters on a phone
export function sign(time) { const f = Math.round(state(time).level) % 25; return f === 24 ? ['the roof', 'and then it starts again.'] : [`${f + 1}. ${floors[f]}`, ROOMS[f].say]; }
export function draw(c, time) {
  if (!stills.length) throw new Error('await load() before draw()');
  const { t, level, zoom, drift } = state(time);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowColor = 'transparent'; c.shadowBlur = 0; c.filter = 'none'; c.setLineDash([]); c.textBaseline = 'alphabetic';
  c.drawImage(skyline, 0, 0);
  c.translate(640 + drift, 360); c.scale(zoom, zoom); c.translate(-640, -360 + level * 360);
  for (let k = Math.floor(level) - 3; k <= Math.ceil(level) + 3; k++) {
    const i = (k % 25 + 25) % 25, y = 190 - k * 360, top = 360 + (y - 360 + level * 360) * zoom, bottom = top + RH * zoom;
    const lit = ease(Math.min(top, 720 - bottom) / 90), clock = k >= 25 ? t - 120 : t;
    c.save(); c.translate(0, y);
    if (i === 24) roof(c, t, lit, zoom, drift);
    else {
      box(c, 58, -50, 1212, 410, '#3a2560'); box(c, 58, RH, 1212, 14, '#8a5a90'); for (let j = 0; j < 30; j++) box(c, 64 + (j * 82 + (j % 2) * 40) % 1190, RH + 20 + j % 2 * 14, 34, 9, 'rgba(255,255,255,.05)', 2);
      box(c, CX - 18, -50, CW + 34, 410, '#20163f'); for (let j = 0; j < 5; j++) box(c, CX - 18, -30 + j * 80, CW + 34, 3, 'rgba(255,255,255,.05)');
      box(c, RX - 10, -10, RW + 20, RH + 20, lit > .02 ? '#ffcf9a' : '#5a3f78', 5); c.save(); c.translate(RX, 0); room(c, i, clock, lit); c.restore();
    }
    c.restore();
  }
  c.save(); c.translate(0, 190 - level * 360); car(c, t, level);
  for (const j of journeys) {
    const p = passenger(j, t); if (!p) continue; const start = j.from * 4.5 + .5, end = j.to * 4.5 + .5, on = ease((t - start) / 2), off = ease((t - end) / 2), home = CX + 18 + j.slot * 148;
    if (t > end + 2) continue; const moving = t < start + 2 || t > end; rider(c, j, home + (RX + 14 - home) * (1 - on + off), F + 12, moving ? HOP(t) : 0);
  }
  c.restore(); c.setTransform(1, 0, 0, 1, 0, 0);
  // the sign
  const f = Math.round(level) % 25, near = 1 - ease((Math.abs(level - Math.round(level)) - .2) / .25);
  c.globalAlpha = near; const name = f === 24 ? 'the roof' : floors[f], say = f === 24 ? 'and then it starts again.' : ROOMS[f].say;
  c.font = '700 34px Lift, sans-serif'; const a = c.measureText(name).width; c.font = '500 34px Lift, sans-serif'; const b = c.measureText(say).width;
  box(c, 36, 634, a + b + 74, 62, K, 31); words(c, name, 64, 676, 34, N); words(c, say, 78 + a, 676, 34, '#a8503f', 'left', 500); c.globalAlpha = 1;
  words(c, '@officenoun', 1246, 686, 26, K, 'right');
  c.restore();
}
