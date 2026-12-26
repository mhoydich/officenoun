import {staff, manners, timeOfDay, shiftFor, classify, next, coin} from './logic.mjs';
const $ = id => document.getElementById(id), body = document.body, stage = $('stage');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ask = new URLSearchParams(location.search).get('hour');
const hour = () => (ask !== null && +ask >= 0 && +ask < 24 ? +ask : new Date().getHours());

// ---- the street ----
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const bits = [];
const R = (x, y, w, h, f, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${more}/>`;
const face = (shift, i, x, y, w, cls = '') => `<svg class="${cls}" x="${x}" y="${y}" width="${w}" height="${w}" viewBox="${i * 32} 0 32 32"><image href="${shift}.png" width="448" height="32" style="image-rendering:pixelated"/></svg>`;
function lantern(x, y, s, ch, pale) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><circle cy="60" r="170" fill="url(#glow)" style="opacity:var(--lamp)"/><g class="hat"><path d="M0 -70V8" stroke="#1a1020" stroke-width="5"/><rect x="-16" y="4" width="32" height="10" fill="#1a1020"/><rect x="-16" y="112" width="32" height="10" fill="#1a1020"/><path d="M-20 14Q-46 38 -46 63T-20 112H20Q46 88 46 63T20 14Z" fill="url(#${pale ? 'pale' : 'lan'})"/><g stroke="#7a2412" stroke-opacity=".35" stroke-width="2.5" fill="none"><path d="M-37 34q37 9 74 0M-44 52q44 9 88 0M-44 72q44 9 88 0M-37 92q37 9 74 0"/></g><text y="80" font-size="44" font-weight="700" text-anchor="middle" fill="${pale ? '#5a2010' : '#fff3cf'}" font-family="Hiragino Sans, Noto Sans CJK JP, sans-serif">${ch}</text></g></g>`;
}
bits.push(`<defs><radialGradient id="glow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".9"/><stop offset=".4" stop-color="#ff9d3f" stop-opacity=".35"/><stop offset="1" stop-color="#ff7b3f" stop-opacity="0"/></radialGradient><linearGradient id="lan"><stop offset="0" stop-color="#d9481f"/><stop offset=".5" stop-color="#ffb14a"/><stop offset="1" stop-color="#d9481f"/></linearGradient><linearGradient id="pale"><stop offset="0" stop-color="#e2b877"/><stop offset=".5" stop-color="#fff3cf"/><stop offset="1" stop-color="#e2b877"/></linearGradient><linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd27a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></linearGradient><linearGradient id="hall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd98a"/><stop offset="1" stop-color="#ffbf62"/></linearGradient></defs>`);
let sky = ''; for (let i = 0; i < 90; i++) sky += `<circle ${i % 4 ? '' : `class="tw" style="animation-delay:-${(rnd() * 4).toFixed(1)}s"`} cx="${(-400 + rnd() * 2400).toFixed()}" cy="${(rnd() * rnd() * 330).toFixed()}" r="${[1.6, 2.2, 3][i % 3]}" fill="#fff3d6" opacity="${(.4 + rnd() * .6).toFixed(2)}"/>`;
bits.push(`<g style="opacity:var(--star)">${sky}</g><circle cx="1420" cy="150" r="58" fill="#fff6d8" style="opacity:var(--sun)"/>`);
// the neighbors
for (const [x, y, w] of [[-400, 330, 210], [-210, 250, 190], [-60, 380, 160], [1520, 300, 180], [1690, 380, 150], [1820, 230, 200]]) {
  bits.push(R(x, y, w, 520, 'var(--far)'));
  for (let i = 0; i < 9; i++) if (rnd() < .4) bits.push(R(x + 24 + (i % 3) * (w - 60) / 2.6, y + 40 + Math.floor(i / 3) * 90, 26, 38, '#ffcf7a', 'style="opacity:calc(var(--lamp)*.7)"'));
}
// our wall, brick by brick
bits.push(R(60, 236, 1480, 566, 'var(--b1)'));
for (let r = 0; r < 18; r++) for (let c = -1; c < 19; c++) {
  if (rnd() < .5) continue;
  const x = Math.max(60, 60 + c * 82 + (r % 2) * 41), e = Math.min(1540, 60 + c * 82 + (r % 2) * 41 + 78);
  if (e > x) bits.push(R(x, 240 + r * 31, e - x, 27, rnd() < .5 ? 'var(--b2)' : 'var(--b3)', 'rx="2"'));
}
bits.push(R(36, 206, 1528, 34, 'var(--dark)'), R(60, 190, 1480, 18, 'var(--b3)'));
const WIN = [[120, 0], [340, 0], [612, 1], [830, 1], [1092, 0], [1312, 0]];
WIN.forEach(([x], i) => bits.push(`<g class="win" id="w${i}">${R(x - 12, 262, 152, 166, 'var(--dark)')}${R(x, 274, 128, 142, 'var(--pane)')}<path d="M${x} 340L${x + 66} 274H${x + 100}L${x} 376Z" fill="#fff" opacity=".1"/><g class="lit">${R(x, 274, 128, 142, 'url(#hall)')}<g class="peek"></g></g>${R(x + 61, 274, 6, 142, 'var(--dark)', 'opacity=".9" class="bar"')}${R(x - 22, 420, 172, 16, 'var(--dark)')}</g>`));
// shop windows on both sides
for (const [x, w] of [[120, 390], [1118, 340]]) {
  bits.push(R(x - 14, 500, w + 28, 258, 'var(--dark)'), R(x, 514, w, 230, 'var(--pane)'), `<g style="opacity:var(--lamp)">${R(x, 514, w, 230, 'url(#hall)')}</g>`);
  const awn = []; for (let i = 0; i < 8; i++) awn.push(`<path d="M${x - 24 + i * (w + 48) / 8} 482h${(w + 48) / 8}v44a${(w + 48) / 16} 20 0 0 1 -${(w + 48) / 8} 0z" fill="${i % 2 ? '#ffeecb' : '#ff5f3f'}"/>`);
  bits.push(`<path d="M${x} 744h${w}v-30h-${w}z" fill="#5c3420"/>`);
  bits.push(x < 500 ? `<g><path d="M170 714v-60h70v60z" fill="#ff5f3f"/><path d="M205 654q-60 -60 -40 -90q34 20 40 60q2 -60 34 -80q26 50 -34 110" fill="#3f8f6a"/><rect x="290" y="646" width="86" height="68" rx="6" fill="#33488f"/><rect x="302" y="658" width="62" height="34" fill="#cfe4ff"/><path d="M410 714v-34h62v34zM416 680v-22h50v22z" fill="#fff6e4" stroke="#13204d" stroke-width="4"/></g>` : `<g><path d="M1160 714v-16h96v16zM1168 698v-14h84v14zM1156 684v-14h92v14z" fill="#79d3bd" stroke="#13204d" stroke-width="3"/><circle cx="1330" cy="676" r="38" fill="#fff6e4" stroke="#13204d" stroke-width="5"/><path id="hands" stroke="#13204d" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M1396 714l8 -50h34l8 50z" fill="#ff9fb0"/></g>`);
  bits.push(awn.join(''));
}
// pavement
bits.push(R(-400, 800, 2400, 200, 'var(--pave)'), R(-400, 800, 2400, 12, 'var(--pave2)'));
for (let i = 0; i < 12; i++) bits.push(`<path d="M${800 + (i - 5.5) * 170} 812L${800 + (i - 5.5) * 260} 1000" stroke="var(--pave2)" stroke-width="3"/>`);
bits.push(`<path class="beam" d="M618 800H872L1010 1000H480Z" fill="url(#beam)"/>`);
// the door
bits.push(`<g id="door">${R(590, 446, 310, 354, 'var(--dark)')}${R(618, 474, 254, 326, 'url(#hall)')}<path d="M650 800V600h60v200M790 560h54v50h-54z" fill="#f0a94e" opacity=".5"/><g id="leaf">${R(618, 474, 254, 326, '#1f3a6e')}${R(640, 498, 210, 96, '#ffcf7a', 'rx="4"')}${R(640, 498, 210, 96, 'var(--pane)', 'rx="4" style="opacity:calc(1 - var(--lamp))"')}<text x="745" y="559" font-size="38" font-weight="700" text-anchor="middle" fill="#7a2412" letter-spacing="-1" class="shiftday">office</text>${R(640, 616, 210, 160, '#2a4a86', 'rx="4"')}<circle cx="846" cy="664" r="11" fill="#ffb81f"/>${R(690, 690, 110, 14, '#ffb81f', 'rx="7"')}${R(706, 695, 78, 4, '#13204d')}</g>${R(566, 796, 358, 18, 'var(--b3)')}</g>`);
bits.push(R(614, 440, 262, 34, 'var(--dark)'));
// a curtain over the door for the night shift
bits.push(`<g id="noren">${['よ', 'る'].map((c, i) => `<path d="M${622 + i * 126} 474h120l-3 66q-57 9 -114 0z" fill="#33488f"/><text x="${682 + i * 126}" y="524" font-size="42" text-anchor="middle" fill="#ffeecb" font-family="Hiragino Mincho ProN, Noto Serif CJK JP, serif">${c}</text>`).join('')}</g>`);
bits.push(`<g id="who"></g><g class="wide shiftnight">${lantern(545, 500, .8, '夜', 1)}</g>`, lantern(968, 392, .72, '御', 0));
// the bell
bits.push(`<g id="bell" role="button" tabindex="0" aria-label="ring the bell"><circle class="halo" cx="968" cy="612" r="72" fill="#ff8a5a"/><rect class="plate" x="902" y="528" width="132" height="184" rx="16" fill="#d9a441" stroke="#8a6420" stroke-width="4"/><rect x="912" y="538" width="112" height="164" rx="10" fill="#c08d30"/><circle cx="968" cy="612" r="50" fill="#3a2118"/><g class="btn"><circle cx="968" cy="612" r="42" fill="#ff5f3f"/><circle cx="955" cy="598" r="11" fill="#fff" opacity=".45"/></g><text x="968" y="688" font-size="22" font-weight="700" text-anchor="middle" fill="#3a2118">please ring</text><g pointer-events="none"><circle class="ring" cx="968" cy="612" r="80"/><circle class="ring r2" cx="968" cy="612" r="80"/><circle class="ring r3" cx="968" cy="612" r="80"/></g></g>`);
stage.innerHTML = bits.join('');

// ---- the time ----
function clock() {
  const h = hour(), m = ask === null ? new Date().getMinutes() : 0; body.dataset.time = timeOfDay(h);
  body.dataset.shift = shiftFor(h);
  const a = (h % 12 + m / 60) * Math.PI / 6, b = m * Math.PI / 30;
  $('hands').setAttribute('d', `M1330 676l${(18 * Math.sin(a)).toFixed(1)} ${(-18 * Math.cos(a)).toFixed(1)}M1330 676l${(28 * Math.sin(b)).toFixed(1)} ${(-28 * Math.cos(b)).toFixed(1)}`);
}
clock(); setInterval(clock, 30000);

// ---- sound: nothing plays until somebody touches something ----
let ac, out;
function sound() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); return ac; }
function tone(f, at, len, vol, type = 'sine') { if (!sound()) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); }
const chime = (f, at) => { tone(f, at, 1.5, .3); tone(f * 2.76, at, .5, .07); tone(f * 5.4, at, .18, .03); };
const thud = (at, f = 95, v = .35) => { tone(f, at, .11, v, 'triangle'); tone(f * 2.3, at, .04, v * .4, 'square'); };

// ---- coming down ----
const wait = ms => new Promise(r => setTimeout(r, still ? Math.min(ms, 60) : ms));
let bags = {day: [], night: []}, last = {day: null, night: null}, met = {day: [], night: []}, busy = false, again = false, rings = [], from = null, timer;
try { const m = JSON.parse(localStorage.getItem('hello-met')); if (m && Array.isArray(m.day) && Array.isArray(m.night)) met = m; } catch {}
const win = i => $('w' + i);
async function answer(kind) {
  busy = true; body.classList.add('busy');
  const shift = shiftFor(hour()), got = next(shift, bags[shift], last[shift]), p = got.person;
  bags[shift] = got.bag; last[shift] = p.i;
  $('go').hidden = true; $('met').textContent = '';
  if (body.classList.contains('open')) { body.classList.remove('open'); thud(.3, 80); await wait(520); }
  const narrow = stage.clientWidth / stage.clientHeight < 1.1, tops = narrow ? [2, 3] : [0, 1, 4, 5], at = tops[Math.floor(Math.random() * tops.length)];
  win(at).querySelector('.peek').innerHTML = face(shift, p.i, WIN[at][0] + 2, 292, 124);
  $('line').textContent = kind === 'hold' ? 'all right, all right.' : 'coming.';
  await wait(250); win(at).classList.add('on'); thud(0, 150, .12); await wait(850); win(at).classList.remove('on');
  // the stairs: a light in each window on the way to the door
  const path = narrow ? [5 - at] : at < 2 ? (at ? [2] : [1, 2]) : (at === 5 ? [4, 3] : [3]);
  let step = 0; const foot = () => thud(0, step++ % 2 ? 105 : 120, .2);
  for (const i of path) { win(i).querySelector('.peek').innerHTML = face(shift, p.i, WIN[i][0] + 2, 306, 124); win(i).classList.add('on'); foot(); await wait(170); foot(); await wait(170); win(i).classList.remove('on'); }
  for (let i = 0; i < 4; i++) { foot(); await wait(130); }
  $('who').innerHTML = `<ellipse cx="745" cy="797" rx="96" ry="12" fill="#5a2a10" opacity=".35"/>` + face(shift, p.i, 591, 490, 310);
  body.classList.add('open'); tone(620, 0, .08, .05, 'square'); tone(780, .09, .1, .04, 'square'); await wait(330);
  if (!met[shift].includes(p.i)) met[shift].push(p.i);
  try { localStorage.setItem('hello-met', JSON.stringify(met)); } catch {}
  $('line').textContent = manners[kind] && Math.random() < .8 ? manners[kind] : p.line;
  $('go').textContent = p.label + '  →'; $('go').href = p.href; $('go').hidden = false;
  const n = met[shift].length;
  $('met').textContent = n === 14 ? `that’s the whole ${shift} shift. come back ${shift === 'day' ? 'after dark' : 'in the morning'}.` : `${p.who}. you’ve met ${n} of the 14 on ${shift}s.`;
  $('bell').setAttribute('aria-label', 'ring again');
  busy = false; body.classList.remove('busy');
  if (again) { again = false; await wait(1500); if (!busy) answer('single'); }
}
function press() {
  if (from !== null) return; from = performance.now(); body.classList.add('down');
  chime(784, 0); body.classList.remove('ringing'); void stage.getBoundingClientRect(); body.classList.add('ringing'); clearTimeout(timer);
}
function lift() {
  if (from === null) return; rings.push({start: from, end: performance.now()}); rings = rings.slice(-6); from = null; body.classList.remove('down'); chime(622, 0);
  if (busy) { again = false; rings = []; $('line').textContent = 'i said i’m coming.'; return; }
  timer = setTimeout(() => { const k = classify(rings); rings = []; answer(k); }, rings.length > 1 ? 420 : 300);
}
const bell = $('bell');
bell.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); bell.setPointerCapture?.(e.pointerId); press(); });
bell.addEventListener('pointerup', lift); bell.addEventListener('pointercancel', lift);
bell.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } });
bell.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); lift(); } });
bell.addEventListener('blur', lift);
bell.addEventListener('click', e => { if (e.detail === 0 && from === null && !busy) { press(); lift(); } });
$('door').addEventListener('click', () => {
  if (body.classList.contains('open')) { location.href = $('go').href; return; }
  if (busy) return; thud(0); thud(.16); body.classList.remove('knock'); void stage.getBoundingClientRect(); body.classList.add('knock'); $('line').textContent = 'there’s a bell.';
});
$('copy').addEventListener('click', async e => {
  const b = e.currentTarget, was = b.textContent;
  try { await navigator.clipboard.writeText(coin); b.textContent = 'copied.'; } catch { b.textContent = 'hold it down to copy.'; }
  setTimeout(() => { b.textContent = was; }, 1400);
});
