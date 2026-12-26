// A window seat. The evening happens while you sit: p runs from 0 (late afternoon) to 1 (night). Original, CC0.
export const cast = [['day', 0], ['night', 2]]; // [sheet, number] of whole Nouns from the front door's staff
const hash = n => { let x = Math.imul(n + 2317, 1597334677); x = Math.imul(x ^ x >>> 16, 2246822507); x = Math.imul(x ^ x >>> 13, 3266489909); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
const clamp = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const STOPS = [0, .35, .65, 1];
const TONES = { high: ['#7fb2f0', '#6f7fd0', '#3a2f78', '#0d1238'], mid: ['#cfe0f2', '#f4a98a', '#a2507e', '#25235c'], low: ['#ffe3b0', '#ffb35a', '#ee6f5a', '#4a3570'], far: ['#8fb0c8', '#a8708c', '#5b3f78', '#1d1f4c'], near: ['#5f9088', '#6f5478', '#3d2f60', '#12163a'], sea: ['#9fcbe0', '#f0a080', '#8a4a7c', '#1f2454'], wall: ['#f0b48c', '#d98872', '#7a4668', '#2c2248'], wood: ['#8f4d48', '#7f4248', '#56304f', '#241938'], seat: ['#ff7a5c', '#ec6250', '#a04058', '#4c2850'] };
const mix = (a, b, k) => { const n = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = n(a), B = n(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k))})`; };
export const tone = (name, p) => { p = clamp(p); let i = 0; while (i < 2 && p > STOPS[i + 1]) i++; return mix(TONES[name][i], TONES[name][i + 1], ease((p - STOPS[i]) / (STOPS[i + 1] - STOPS[i]))); };
const box = (c, x, y, w, h, f, r = 0) => { c.fillStyle = f; c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); };
const disc = (c, x, y, rx, f, ry = rx) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
const line = (c, pts, s, w) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const glow = (c, x, y, r, a, rgb = '255,205,122') => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); box(c, x - r, y - r, r * 2, r * 2, g); };
const hills = (c, x, y, w, base, amp, seed, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x, base); for (let u = 0; u <= w; u += 16) c.lineTo(x + u, y - Math.sin(u / 118 + seed) * amp - Math.sin(u / 47 + seed * 3) * amp * .3); c.lineTo(x + w, base); c.fill(); };
// drawn 800 tall; as wide as the screen is
export function draw(c, w, p, t, sheets) {
  const narrow = w < 620, seat = narrow ? 512 : 572, ww = narrow ? w - 44 : Math.min(860, w - 240), x = (w - ww) / 2, y = narrow ? 92 : 78, wh = seat - y - 6, cx = w / 2, night = ease((p - .45) / .4);
  c.save(); box(c, 0, 0, w, 800, tone('wall', p)); for (let i = 0; i < w / 64; i++) box(c, i * 64, 0, 2, 800, 'rgba(255,255,255,.045)');
  box(c, x - 18, y - 18, ww + 36, wh + 24, mix('#fff3d9', '#6a5688', ease((p - .2) / .7)), 14);
  c.save(); c.beginPath(); c.roundRect(x, y, ww, wh, 6); c.clip();
  const sky = c.createLinearGradient(0, y, 0, y + wh); sky.addColorStop(0, tone('high', p)); sky.addColorStop(.55, tone('mid', p)); sky.addColorStop(.82, tone('low', p)); box(c, x, y, ww, wh, sky);
  const sea = y + wh * .7, sunY = y + wh * .2 + ease(p / .68) * wh * .62, sunX = x + ww * .64;
  for (let i = 0; i < 80; i++) { const a = ease((p - .55 - hash(i) * .32) / .1) * (.65 + .35 * Math.sin(t * 1.3 + i)); if (a > 0) { c.save(); c.globalAlpha = a; disc(c, x + hash(i + 90) * ww, y + hash(i + 200) * wh * .56, 1.2 + hash(i + 7) * 1.3, '#fff6dc'); c.restore(); } }
  glow(c, sunX, sunY, 190, .55 * (1 - night), '255,236,180'); disc(c, sunX, sunY, 40, mix('#fff3c4', '#ff8a4c', ease(p / .55)));
  for (let i = 0; i < 4; i++) { const u = (hash(i + 3) * ww * 1.4 + t * (3 + i)) % (ww + 260) - 130, v = y + 46 + i * wh * .1, f = mix('#ffffff', '#c85f78', ease(p / .6)); c.save(); c.globalAlpha = .75 * (1 - night * .85); for (const [dx, r] of [[-38, 13], [-12, 21], [18, 17], [42, 11]]) disc(c, x + u + dx, v, r, f, r * .72); box(c, x + u - 52, v, 106, 12, f, 6); c.restore(); }
  box(c, x, sea, ww, wh, tone('sea', p)); for (let i = 0; i < 16; i++) { const a = .5 * (1 - night) + .12; c.save(); c.globalAlpha = a; const q = i / 16; box(c, sunX - 34 + Math.sin(i * 2.4 + t * .8) * (14 + q * 34), sea + 6 + q * wh * .2, 44 + hash(i) * 34, 2.5, tone('low', p), 2); c.restore(); }
  c.save(); c.beginPath(); c.rect(x, y, ww, sea + 3 - y); c.clip(); disc(c, x + ww * .08, sea + 8, ww * .4, tone('far', p), 58); disc(c, x + ww * .3, sea + 8, ww * .24, tone('far', p), 30); c.restore();
  // the town, one lamp at a time
  hills(c, x, sea + wh * .2, ww, y + wh, 14, 4.1, tone('near', p));
  for (let i = 0; i < Math.ceil(ww / 58); i++) { const bx = x + i * 58 + hash(i) * 18, bw = 30 + hash(i + 4) * 20, bh = 28 + hash(i + 8) * 50, by = y + wh * .945 - bh; box(c, bx, by, bw, bh + 40, mix(i % 2 ? '#e8b08c' : '#d99a86', i % 2 ? '#1c1c48' : '#231f50', ease((p - .15) / .6))); c.fillStyle = mix('#c2604c', '#161538', ease((p - .15) / .6)); c.beginPath(); c.moveTo(bx - 5, by); c.lineTo(bx + bw / 2, by - 15); c.lineTo(bx + bw + 5, by); c.fill();
    for (let j = 0; j < Math.floor(bh / 21) * 2; j++) { const on = ease((p - .4 - hash(i * 9 + j) * .5) / .03) * (hash(i * 5 + j + 40) > .25 ? 1 : 0); box(c, bx + 6 + j % 2 * (bw / 2 - 1), by + 8 + Math.floor(j / 2) * 20, 8, 10, on > 0 ? mix('#4a3a68', '#ffcf7a', on) : 'rgba(40,24,70,.28)', 1); } }
  // a train goes by, twice, in no hurry
  for (const at of [.24, .74]) { const u = (p - at) / .12; if (u > 0 && u < 1) for (let i = 0; i < 4; i++) { const tx = x - 260 + u * (ww + 300) + i * 62, ty = y + wh * .945; box(c, tx, ty, 58, 20, '#ff5f3f', 5); for (let k = 0; k < 3; k++) box(c, tx + 7 + k * 17, ty + 5, 11, 8, '#ffe6b0', 2); } }
  c.restore(); for (const u of narrow ? [.5] : [1 / 3, 2 / 3]) box(c, x + ww * u - 5, y, 10, wh, mix('#fff3d9', '#6a5688', ease((p - .2) / .7)));
  // the seat, and everything under it
  box(c, 0, seat + 26, w, 800, tone('wood', p)); box(c, x - 56, seat, ww + 112, 34, tone('seat', p), 14); box(c, x - 56, seat + 32, ww + 112, 13, mix('#fff3d9', '#5a4678', ease((p - .2) / .7)), 4); for (let i = 0; i < 5; i++) box(c, x - 30 + i * (ww + 60) / 5, seat + 60, (ww + 60) / 5 - 16, 190, 'rgba(255,240,210,.07)', 8);
  if (!narrow) { const lx = x - 88; line(c, [[lx, 0], [lx, 176]], '#2a1c40', 5); if (night > 0) { glow(c, lx, 232, 260, .5 * night); } c.fillStyle = mix('#ffeecb', '#ffcf7a', night); c.beginPath(); c.moveTo(lx - 30, 170); c.lineTo(lx + 30, 170); c.lineTo(lx + 52, 236); c.lineTo(lx - 52, 236); c.fill();
    const px = x + ww - 34; for (let i = 0; i < 8; i++) { const a = -1.05 + i * .3 + Math.sin(t * .5 + i) * .02; c.save(); c.translate(px, seat - 40); c.rotate(a); disc(c, 0, -58, 10, i % 2 ? mix('#79d3bd', '#2f5a78', night) : mix('#4fae82', '#27486a', night), 56); c.restore(); } box(c, px - 25, seat - 42, 50, 43, mix('#33488f', '#1c2554', night), 8); box(c, px - 30, seat - 47, 60, 12, mix('#4a63b8', '#2a3670', night), 5); }
  // tea, still warm
  const tx = narrow ? cx + 8 : cx + 34, came = ease((p - .5) / .06); box(c, tx - 13, seat - 25, 28, 26, '#fbf8f0', 5); c.strokeStyle = '#fbf8f0'; c.lineWidth = 5; c.beginPath(); c.arc(tx + 17, seat - 13, 7, -1.4, 1.4); c.stroke(); c.save(); c.globalAlpha = .55 * (1 - p); for (let i = 0; i < 2; i++) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); for (let k = 0; k < 9; k++) c.lineTo(tx - 5 + i * 11 + Math.sin(k * .8 + t * 1.6 + i) * 4, seat - 33 - k * 5); c.stroke(); } c.restore();
  const big = narrow ? 144 : 192, who = ([sheet, n], left, a, sway) => { if (a <= 0) return; c.save(); c.globalAlpha = a; disc(c, left + big / 2, seat + 1, big * .34, 'rgba(40,10,30,.35)', 6); c.translate(left + big / 2, seat); c.rotate(Math.sin(t * .7 + sway) * .012); c.imageSmoothingEnabled = false; c.drawImage(sheets[sheet], n * 32, 0, 32, 32, -big / 2, -big, big, big); c.restore(); };
  who(cast[0], cx - big - (narrow ? 14 : 20), 1, 0); who(cast[1], cx + (narrow ? 30 : 66), came, 2);
  if (night > 0 && narrow) glow(c, w - 10, 60, 230, .22 * night); c.restore();
}
export async function load() { return Object.fromEntries(await Promise.all(['day', 'night'].map(async n => { const i = new Image(); i.src = new URL(`../hello/${n}.png`, import.meta.url); await i.decode(); return [n, i]; }))); }
