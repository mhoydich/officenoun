// No peeking: whose go it is, what's on the paper, and when the towel comes off.
import { ORDER, Parts } from './noun.js';
import { TITLE, WHO, clean, read, write } from './link.js';
import { Sound } from './sound.js';

const $ = (id) => document.getElementById(id), el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const sheet = $('sheet'), say = $('say'), sub = $('sub'), body = $('body'), stage = $('stage'), cue = $('cue'), told = $('told');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, sound = new Sound();
const JOB = { body: 'the body', accessory: 'the front', head: 'the head', glasses: 'the glasses' };
const ASK = { body: 'Pick a body.', accessory: 'Pick something for the front.', head: 'Pick a head.', glasses: 'Pick the glasses.' };
const STAFF = ['Coffee', 'Calendar', 'Calculator'], NAMES = ['Remix from Filing', 'Pip from the Suggestion Box', 'Doris from Upstairs', 'Keith, Nights', 'Bev from Returns', 'Marge from Payroll', 'Glen, Acting Manager', 'Tina from Parking'];

const G = { picks: {}, who: [], title: '', mode: '', mine: null, order: [] };
let parts, scene = null, hold = null, frame = 0, last = 0;
const skew = location.hostname === 'localhost' ? Number(new URLSearchParams(location.search).get('skew')) || 0 : 0; // to try midnight without waiting for it

const turn = () => ORDER.filter((k) => G.picks[k]).length;
const name = (i) => G.who[i] || 'Somebody';
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const link = () => `${location.origin}${location.pathname}#${write(G)}`;
const keep = () => history.replaceState(null, '', turn() ? `#${write(G)}` : location.pathname);
const tell = (t) => { told.textContent = t; told.classList.add('on'); clearTimeout(tell.t); tell.t = setTimeout(() => told.classList.remove('on'), 2600); };
const button = (text, act, kind = 'go') => el('button', { type: 'button', className: kind, textContent: text, onclick: () => { sound.wake(); act(); } });

function write_(title, line, ...kids) { const had = body.contains(document.activeElement); say.textContent = title; sub.textContent = line || ''; body.replaceChildren(...kids); sheet.scrollTop = 0; if (had) say.focus({ preventScroll: true }); fit(); }
function fit() {
  if (!scene) return; const w = innerWidth, h = innerHeight, r = sheet.getBoundingClientRect(), side = r.width < w * 0.8;
  scene.size(w, h, devicePixelRatio, side ? { right: w - r.left } : { bottom: h - r.top - 8 }); go();
}
const go = () => { if (!frame && scene) { last = performance.now(); frame = requestAnimationFrame(run); } };
function run(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; scene.tick(dt); scene.draw(); placeCue(); watch(dt);
  frame = document.hidden ? 0 : requestAnimationFrame(run);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });

/* ---- one person's go ---- */
function pick() {
  const k = ORDER[turn()]; G.mode = 'pick'; cue.hidden = true; scene?.look('beside');
  G.order = shuffle(parts.list[k]); G.mine = G.order[0];
  const strip = el('div', { id: 'strip' }); strip.setAttribute('role', 'radiogroup'); strip.setAttribute('aria-label', ASK[k]);
  const who = el('input', { id: 'who', placeholder: 'Your name', maxLength: WHO, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done' }); who.setAttribute('aria-label', 'Your name');
  who.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); who.blur(); } };
  const first = turn() === 0, lastOne = turn() === 3;
  write_(first ? 'You’re first. Pick a body.' : `${lastOne ? 'Last one. ' : ''}${ASK[k]}`, first ? 'Four of you make one coworker, a part each. Nobody sees who it is till the end.' : 'It goes on whoever’s under the towel.',
    strip, el('div', { className: 'row' }, who, button('Cover it up', () => cover(who.value))));
  G.order.forEach((n, i) => { const c = el('canvas', { width: 64, height: 64 }), b = el('button', { type: 'button', onclick: () => choose(i, true) }, c); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', n.replace(/^office-/, '').replace(/-/g, ' ')); b.setAttribute('aria-checked', String(!i)); b.tabIndex = i ? -1 : 0; strip.append(b); });
  strip.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); choose((G.order.indexOf(G.mine) + d + G.order.length) % G.order.length, false, true); } };
  paintSome(strip, k, 0, G.order); scene?.tryOn(parts, { [k]: G.mine }); go();
}
function paintSome(strip, k, from, order) { // a few at a time, so the first ones are there at once
  const kids = strip.children; for (let i = from; i < Math.min(from + 26, order.length); i += 1) parts.paint(kids[i].firstChild.getContext('2d'), { [k]: order[i] }, 2, { paper: true });
  if (from + 26 < order.length) setTimeout(() => { if (strip.isConnected) paintSome(strip, k, from + 26, order); }, 30);
}
function choose(i, tapped, focus) {
  const strip = $('strip'); if (!strip) return; G.mine = G.order[i];
  for (const b of strip.querySelectorAll('[aria-checked=true]')) { b.setAttribute('aria-checked', 'false'); b.tabIndex = -1; }
  const b = strip.children[i]; b.setAttribute('aria-checked', 'true'); b.tabIndex = 0; if (focus) b.focus({ preventScroll: true });
  if (!tapped) { const d = b.offsetLeft - strip.clientWidth / 2 + b.offsetWidth / 2; strip.scrollTo({ left: d, behavior: still ? 'auto' : 'smooth' }); }
  sound.tick(i); scene?.tryOn(parts, { [ORDER[turn()]]: G.mine }); go();
}
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/* ---- under it goes ---- */
function cover(typed) { document.activeElement?.blur?.(); add(G.mine, clean(typed, WHO)); G.mode = 'cover'; write_('Nobody saw that.', ''); drop(pass); }
function add(what, by) { const k = ORDER[turn()]; G.picks[k] = what; G.who.push(by); keep(); }
function drop(then) {
  if (!scene) { then(); return; } scene.look('here'); const first = !scene.sheet.visible;
  if (first) { setTimeout(() => { scene.stand(parts, G.picks); }, 0); setTimeout(() => { sound.land(); scene.cover(then); go(); }, still ? 0 : 620); }
  else setTimeout(() => { sound.under(); scene.under(() => scene.stand(parts, G.picks), then); go(); }, still ? 0 : 480);
  go();
}

/* ---- and on it goes ---- */
function pass() {
  if (turn() === 4) { ready(); return; } G.mode = 'pass'; const next = JOB[ORDER[turn()]], left = 4 - turn();
  write_(turn() === 1 ? 'Nobody saw that.' : 'Good. Say nothing.', `Now somebody else does ${next}. ${left === 1 ? 'They’re the last one.' : `${left === 3 ? 'Three' : 'Two'} to go.`}`,
    el('div', { className: 'stack' }, button('Send it to a friend', send), el('div', { className: 'pair' }, button('Pass the phone', hand, 'no'), button('Ask the office', office, 'no'))));
}
function hand() { G.mode = 'hand'; write_('Hand it over.', `Whoever has the phone now does ${JOB[ORDER[turn()]]}. No peeking under the towel.`, el('div', { className: 'stack' }, button('It’s me now', pick))); }
function arrive() {
  G.mode = 'arrive'; const n = turn(), k = ORDER[n];
  write_(`${n === 1 ? `${name(0)}’s been.` : `${list(G.who.map((_, i) => name(i)))} have been.`} You’re ${n === 3 ? 'last' : 'next'}.`, `There’s ${n === 1 ? 'a body' : n === 2 ? 'a body with something on it' : 'somebody'} under the towel, and all it needs from you is ${JOB[k]}. No peeking.`,
    el('div', { className: 'stack' }, button('My turn', pick), button('Start a new one', fresh, 'no')));
}
async function send() {
  const n = turn(), text = ['', 'I put something under a tea towel. Your turn, and no peeking.', 'Two of us have been. You’re next, and no peeking.', 'You’re the last one. Put the glasses on and pull the towel off.', G.title ? `This is ${G.title}. Pull the towel off.` : 'It’s done. Pull the towel off.'][n];
  if (navigator.share) { try { await navigator.share({ text, url: link() }); if (n < 4) write_('It’s out of your hands.', 'When everybody’s been, the last one can send it back for you to unwrap.', el('div', { className: 'stack' }, button('Send it again', send, 'no'), button('Start another', fresh, 'no'))); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text} ${link()}`); tell('Copied. Paste it to somebody.'); }
  catch { const i = el('input', { value: link(), readOnly: true }); body.append(el('div', { className: 'row' }, i)); i.focus(); i.select(); fit(); }
}
function office() { // three of the regulars, if there's nobody else around
  const staff = shuffle(STAFF); G.mode = 'office';
  const one = () => {
    if (turn() === 4) { ready(); return; } const k = ORDER[turn()], by = staff[turn() - 1] || 'Somebody'; add(shuffle(parts.list[k])[0], by);
    write_(`${by} did ${JOB[k]}.`, turn() === 4 ? '' : 'Very quietly.'); drop(() => setTimeout(one, still ? 900 : 260));
  }; one();
}

/* ---- off it comes ---- */
function ready(opened = false) {
  G.mode = 'ready'; G.hid = false; G.bare = 0; if (scene) { scene.look('here'); scene.shown = false; } const left = midnight();
  write_(opened ? (G.title ? `It’s done, and it’s called ${G.title}.` : 'It’s done.') : 'That’s all four.', opened ? `${credits()} Pull the towel off.` : left ? 'Pull the towel off, or leave it on till midnight.' : 'Pull the towel off.',
    el('div', { className: left ? 'pair more' : 'stack' }, button(scene && !still ? 'Pull it for me' : 'Take it off', whisk, 'no'), ...(left ? [button('Wait for midnight', wait)] : [])));
  cue.hidden = !scene || still; stage.classList.add('warm'); go();
}
/* On the last night of the year you can leave it there, and it comes off by itself. */
const now = () => new Date(Date.now() + skew), midnight = (d = now()) => (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() >= 15 ? new Date(d.getFullYear() + 1, 0, 1) - d : 0);
function wait() {
  G.mode = 'wait'; cue.hidden = true; const big = el('p', { id: 'left' }); big.setAttribute('role', 'timer'); navigator.wakeLock?.request('screen').catch(() => {});
  write_('It comes off at midnight.', 'Leave this open and stand the phone where everybody can see it.', big, el('div', { className: 'stack' }, button('We can’t wait', () => { clearInterval(wait.t); ready(); whisk(); }, 'no')));
  const tick = () => { if (G.mode !== 'wait') { clearInterval(wait.t); return; } const ms = midnight(); if (!ms) { clearInterval(wait.t); G.newYear = true; G.mode = 'ready'; G.hid = true; whisk(); return; } const s = Math.ceil(ms / 1000); big.textContent = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':'); if (s <= 10 && s !== wait.s) sound.tick(s); wait.s = s; };
  tick(); clearInterval(wait.t); wait.t = setInterval(tick, 200);
}
const credits = () => ORDER.map((k, i) => `${name(i)} did ${JOB[k]}.`).join(' ');
function whisk() { if (!scene) { reveal(); return; } sound.off_(); cue.hidden = true; if (still) { scene.sheet.visible = false; reveal(); go(); } else scene.whisk(); go(); }
function watch(dt) { // has enough of them come out?
  if (G.mode !== 'ready' || !scene) return; const c = scene.cloth, much = scene.sheet.visible ? c.covering(c.solid) : 0; if (much > 0.45 && c.time > 0.6) G.hid = true; // it has to have been covered first
  G.bare = G.hid && much < 0.16 ? (G.bare || 0) + dt : 0; if (G.bare > 0.22) reveal();
}
function reveal() {
  if (G.mode === 'reveal') return; G.mode = 'reveal'; G.bare = 0; cue.hidden = true; stage.classList.remove('warm'); if (scene) { scene.shown = true; scene.leap(); } sound.ta(4); (G.title ? done : naming)(); go();
}
function naming() {
  const what = el('input', { placeholder: shuffle(NAMES)[0], maxLength: TITLE, autocomplete: 'off', enterKeyHint: 'done' }); what.setAttribute('aria-label', 'Their name');
  const ok = () => { G.title = clean(what.value || what.placeholder, TITLE); what.blur(); keep(); done(); }; what.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
  write_(G.newYear ? 'Happy new year. Who’s this?' : 'Well, who’s this?', credits(), el('div', { className: 'row' }, what, button('That’s them', ok)));
}
function done() {
  G.mode = 'done'; keep();
  write_(`${G.newYear ? 'Happy new year. ' : ''}This is ${G.title}.`, credits(), el('div', { className: 'stack' }, button('Show the others', send), el('div', { className: 'pair' }, button('Save the picture', save, 'no'), button('Start another', fresh, 'no'))));
}
function fresh() { G.newYear = false; G.picks = {}; G.who = []; G.title = ''; keep(); if (scene) { scene.sheet.visible = false; scene.shown = false; scene.stand(parts, {}); } stage.classList.remove('warm'); pick(); }

async function save() {
  await document.fonts?.ready; const S = 1080, c = el('canvas', { width: S, height: 1350 }), g = c.getContext('2d');
  if (scene) g.drawImage(scene.photo(S), 0, 0); else { g.fillStyle = '#33585f'; g.fillRect(0, 0, S, S); g.fillStyle = '#86552f'; g.fillRect(0, 860, S, 220); parts.paint(g, G.picks, 24, { x: 156, y: 92 }); }
  g.fillStyle = '#f8f2e4'; g.fillRect(0, S, S, 270); g.fillStyle = '#c8402f'; g.fillRect(0, S + 10, S, 9); g.fillStyle = '#26407c'; g.fillRect(0, S + 24, S, 4);
  g.fillStyle = '#22201c'; let z = 76; do { g.font = `700 ${z}px Jost,sans-serif`; z -= 2; } while (g.measureText(G.title).width > 984 && z > 30); g.fillText(G.title, 48, S + 118);
  g.fillStyle = '#6b6152'; const lines = [`${name(0)} did the body, ${name(1)} did the front,`, `${name(2)} did the head, ${name(3)} did the glasses.`]; let y = 33; do { g.font = `500 ${y}px Jost,sans-serif`; y -= 1; } while (lines.some((l) => g.measureText(l).width > 984) && y > 18); lines.forEach((l, i) => g.fillText(l, 48, S + 168 + i * 40));
  g.font = '700 26px Jost,sans-serif'; g.fillStyle = '#c8402f'; g.textAlign = 'right'; g.fillText('officenoun.xyz/no-peeking', S - 44, S + 250);
  c.toBlob(async (b) => { const f = new File([b], `${G.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'no-peeking'}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = el('a', { href: URL.createObjectURL(b), download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); tell('Saved.'); }, 'image/png');
}

/* ---- fingers ---- */
function placeCue() { if (cue.hidden || !scene) return; if (!scene.key) { cue.style.left = '50%'; cue.style.top = '136px'; return; } const c = scene.cloth, i = Math.floor(c.count / 2), v = scene.key.position.clone().set(c.p[i * 3], (c.solid?.top || 30) + 3, 0).project(scene.camera); cue.style.left = `${((v.x + 1) / 2) * innerWidth}px`; cue.style.top = `${Math.max(136, ((1 - v.y) / 2) * innerHeight - 24)}px`; }
stage.addEventListener('pointerdown', (e) => {
  sound.wake(); if (!scene) return; stage.setPointerCapture(e.pointerId);
  if (G.mode === 'ready' && scene.hold(e.clientX, e.clientY)) { hold = { id: e.pointerId, cloth: true }; stage.classList.add('held'); cue.hidden = true; sound.tug(); go(); } else if (G.mode === 'pick') hold = { id: e.pointerId, x: e.clientX };
  else if (['pass', 'arrive', 'hand', 'wait'].includes(G.mode)) { sound.tug(); scene.twitch(); tell('No peeking.'); go(); }
});
stage.addEventListener('pointermove', (e) => {
  if (!hold || e.pointerId !== hold.id) return; if (hold.cloth) { if (scene.move(e.clientX, e.clientY)) { sound.off_(); hold = null; stage.classList.remove('held'); } go(); return; }
  const d = e.clientX - hold.x; if (Math.abs(d) > 42) { hold.x = e.clientX; const n = G.order.length; choose((G.order.indexOf(G.mine) + (d < 0 ? 1 : n - 1)) % n); }
});
const up = (e) => { if (!hold || e.pointerId !== hold.id) return; if (hold.cloth) { scene.letGo(); if (G.mode === 'ready') setTimeout(() => { if (G.mode === 'ready') cue.hidden = false; }, 1200); } hold = null; stage.classList.remove('held'); go(); };
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
$('mute').onclick = () => { sound.off = !sound.off; $('mute').setAttribute('aria-pressed', String(sound.off)); if (sound.off) sound.c?.suspend(); else sound.tick(3); };
addEventListener('resize', fit); addEventListener('hashchange', () => { const g = read(location.hash, parts); if (g && write(g) !== write(G)) open(g); });

/* ---- opening up ---- */
function open(g) {
  if (!g) { if (location.hash.length > 1) { pick(); write_.call(null, 'That link got cut short.', 'Ask them to send it again, or start one of your own.', el('div', { className: 'stack' }, button('Start one', fresh))); } else pick(); return; }
  Object.assign(G, { picks: g.picks, who: g.who, title: g.title });
  if (scene) { scene.shown = false; scene.look('here', true); scene.stand(parts, G.picks); scene.cover(null); }
  if (turn() === 4) ready(true); else arrive();
}
async function start() {
  const three = import('./scene.js').catch(() => null); parts = new Parts(await (await fetch('/bots/build/traits.json')).json());
  const g = read(location.hash, parts); open(g);
  const lib = await three; try { if (lib && !new URLSearchParams(location.search).has('flat')) scene = new lib.Scene(stage, { still }); } catch { scene = null; }
  if (!scene) { const { Flat } = await import('./flat.js'); scene = new Flat(stage); } window.__np = { G, scene, parts };
  if (g) { scene.look('here', true); scene.stand(parts, G.picks); scene.cover(null); if (turn() === 4 && G.mode === 'ready') ready(true); }
  else if (G.mode === 'pick') { scene.look('beside', true); scene.tryOn(parts, { [ORDER[turn()]]: G.mine }); }
  new ResizeObserver(fit).observe(sheet); fit(); go();
}
start().catch(() => { say.textContent = 'This didn’t open.'; sub.textContent = 'Try again in a minute.'; });
